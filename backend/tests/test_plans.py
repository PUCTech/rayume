"""Plus and Pro: prices, checkout, Stripe's webhook and the monthly limit, with made-up keys and signed payloads."""

import hashlib
import hmac
import json
import re
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import parse_qs
from uuid import uuid4

import httpx
import pytest
from fastapi import HTTPException
from sqlalchemy import delete, select, update
from sqlalchemy.orm import Session

from backend import ai_calls, billing, cleanup
from backend.config import Settings, settings
from backend.db import engine
from backend.models import AiCall, Log, Payment, Resume, User
from test_renders import auth, client, db, make_user  # noqa: F401 (fixtures)
from test_resumes import create, generate, make_resume, world  # noqa: F401 (fixtures)

SECRET = "whsec_made_up"
PLANS_TS = Path(__file__).parents[2] / "frontend/app/[lang]/pricing/plans.ts"


@pytest.fixture(autouse=True)
def no_minute_limit(monkeypatch):
    # a test writes a month of calls in one second
    monkeypatch.setattr(settings, "rate_limits_enabled", False)


@pytest.fixture
def on_sale(monkeypatch):
    monkeypatch.setattr(settings, "stripe_secret_key", "rk_test_made_up")
    monkeypatch.setattr(settings, "stripe_webhook_secret", SECRET)


@pytest.fixture
def stripe(on_sale, monkeypatch):
    """Stripe's API: keeps what it was sent, and answers with a page."""
    sent = []

    def post(url, *, data, headers, timeout):
        sent.append({"url": url, "headers": headers, **{k: str(v) for k, v in data.items()}})
        return httpx.Response(200, json={"id": "cs_test_1", "url": "https://checkout.stripe.com/c/pay/cs_test_1"}, request=httpx.Request("POST", url))
    monkeypatch.setattr(billing.httpx, "post", post)
    return sent


def sign(body: bytes, secret=SECRET, at=None):
    at = int(at or time.time())
    return f"t={at},v1={hmac.new(secret.encode(), f'{at}.'.encode() + body, hashlib.sha256).hexdigest()}"


def hook(client, kind, data, **signing):
    body = json.dumps({"id": f"evt_{uuid4().hex}", "type": kind, "data": {"object": data}}).encode()
    return client.post("/stripe/webhook", content=body, headers={"Stripe-Signature": sign(body, **signing)})


def session(payment, **over):
    return {"id": "cs_test_1", "metadata": {"payment": payment.public_id}, "amount_total": payment.amount, "currency": payment.currency,
            "payment_status": "paid", "payment_intent": f"pi_{payment.public_id}", **over}


def buy(client, db, user, plan="plus", months=1, currency="brl"):
    """Checkout, as the site does it. The payment waits for the webhook."""
    res = client.post("/checkouts", json={"plan": plan, "months": months, "currency": currency}, headers=auth(user))
    assert res.status_code == 201, res.text
    return db.scalar(select(Payment).where(Payment.user_id == user.id, Payment.status == "pending"))


def pay(client, db, user, plan="plus", months=1, currency="brl"):
    payment = buy(client, db, user, plan, months, currency)
    assert hook(client, "checkout.session.completed", session(payment)).status_code == 204
    db.refresh(payment)
    return payment


def plan(client, user):
    res = client.get("/me/plan", headers=auth(user))
    assert res.status_code == 200, res.text
    return res.json()


def wrote(db, user, n, **over):
    now = datetime.now(timezone.utc)
    db.add_all([AiCall(**{"user_id": user.id, "purpose": "tailor", "model": "zz", "status": "ok", "entity_id": uuid4(), "started_at": now, **over})
                for _ in range(n)])
    db.commit()


# --- the numbers -------------------------------------------------------------------

def test_the_site_shows_the_prices_the_server_charges():
    source = PLANS_TS.read_text()
    shown = {name: billing.Plan(*map(int, numbers)) for name, *numbers in re.findall(r"(\w+): \{ resumes: (\d+), chat: (\d+) \}", source)}
    assert shown == billing.PLANS
    prices = {name: {currency: billing.Price(*map(int, numbers)) for currency, *numbers in re.findall(r"(\w+): \{ base: (\d+), less: (\d+) \}", line)}
              for name, line in re.findall(r"(\w+): \{ (brl: .*)", source)}
    assert prices == {"free": dict.fromkeys(("brl", "eur", "usd"), billing.Price(0, 0)), **billing.PRICES}
    assert int(re.search(r"LEAST = (\d+)", source)[1]) == billing.LEAST
    assert json.loads(re.search(r"MONTHS = (\[.*?\])", source)[1]) == list(range(1, billing.MONTHS + 1))


@pytest.mark.parametrize("plan, months, cents", [("plus", 1, 2490), ("plus", 3, 3 * 2290), ("plus", 6, 6 * 1990), ("pro", 1, 4990), ("pro", 6, 6 * 3990)])
def test_each_month_more_is_cheaper(plan, months, cents):
    assert billing.price(plan, months) == cents


@pytest.mark.parametrize("had, months, cents", [(1, 1, 2290), (1, 5, 11940 - 2490), (5, 1, 1490), (6, 1, 1990), (12, 6, 11940)])
def test_added_months_cost_what_they_would_bought_together(had, months, cents):
    assert billing.price("plus", months, had) == cents


def test_the_month_is_sao_paulos():
    start, end = billing.month(datetime(2027, 1, 1, 2, 59, tzinfo=timezone.utc))  # still New Year's Eve there
    assert (start.isoformat(), end.isoformat()) == ("2026-12-01T00:00:00-03:00", "2027-01-01T00:00:00-03:00")


# --- without the keys --------------------------------------------------------------

def test_without_keys_nothing_is_sold_or_limited(client, db, world, generate):
    alice = world["alice"]
    wrote(db, alice, 50)
    assert client.get("/plans").json() == {"on_sale": False}
    body = plan(client, alice)
    assert (body["on_sale"], body["plan"], body["limit"], body["left"], body["payments"]) == (False, "free", None, None, [])
    assert create(client, world).status_code == 201
    for res in (client.post("/checkouts", json={"plan": "plus", "months": 1}, headers=auth(alice)), hook(client, "checkout.session.completed", {})):
        assert (res.status_code, res.json()) == (503, {"detail": "plans_not_on_sale"})


def test_one_key_alone_stops_the_api_at_start():
    with pytest.raises(ValueError, match="go together"):
        Settings(stripe_secret_key="rk_test_x", stripe_webhook_secret="")


# --- checkout ----------------------------------------------------------------------

def test_checkout_sends_our_price_and_gives_nothing_yet(client, db, stripe):
    user = make_user(db)
    user.language = "pt-BR"
    payment = buy(client, db, user, "pro", 3)
    [sent] = stripe
    assert sent["line_items[0][price_data][unit_amount]"] == str(3 * 4590) == str(payment.amount)
    assert sent["line_items[0][price_data][product_data][name]"] == "Rayume Pro, 3 meses" and sent["locale"] == "pt-BR"
    assert sent["line_items[0][price_data][product_data][description]"].startswith("300 currículos adaptados e 1.000 mensagens no chat por mês. ")
    assert sent["line_items[0][price_data][product_data][images][0]"].endswith("/pricing/play.webp")
    assert sent["metadata[payment]"] == sent["payment_intent_data[metadata][payment]"] == payment.public_id
    assert not any(k.startswith("payment_method_types") for k in sent)
    assert payment.public_id in parse_qs(sent["success_url"].partition("?")[2])["id"]
    assert sent["cancel_url"].endswith(f"/pricing?months={payment.months}&left=1")
    assert int(sent["expires_at"]) - time.time() > 4 * 3600  # longer than Stripe's Pix code
    assert plan(client, user)["plan"] == "free" and plan(client, user)["payments"] == []
    assert client.get(f"/payments/{payment.public_id}", headers=auth(user)).json()["status"] == "pending"
    assert client.get(f"/payments/{payment.public_id}", headers=auth(make_user(db))).status_code == 404


@pytest.mark.parametrize("body", [{"plan": "free", "months": 1}, {"plan": "plus", "months": 0}, {"plan": "plus", "months": 7}, {"plan": "plus", "months": 1, "amount": 1}, {"plan": "plus", "months": 1, "currency": "ars"}])
def test_the_browser_only_picks_a_plan_and_months(client, db, stripe, body):
    assert client.post("/checkouts", json=body, headers=auth(make_user(db))).status_code == 422
    assert stripe == []


def test_checkout_describes_the_plan_in_english_too(client, db, stripe):
    user = make_user(db)
    user.language = "en"
    buy(client, db, user, "plus")
    [sent] = stripe
    assert sent["line_items[0][price_data][product_data][name]"] == "Rayume Plus, 1 month"
    assert sent["line_items[0][price_data][product_data][description]"].startswith("100 tailored resumes and 400 chat messages a month. ")
    assert sent["line_items[0][price_data][product_data][images][0]"].endswith("/pricing/play.webp")


@pytest.mark.parametrize("currency, one, six", [("brl", 2490, 6 * 1990), ("eur", 999, 6 * 799), ("usd", 999, 6 * 799)])
def test_each_region_pays_its_own_price(client, db, stripe, currency, one, six):
    for months, cents in ((1, one), (6, six)):
        user = make_user(db)
        payment = pay(client, db, user, "plus", months, currency)
        assert (stripe[-1]["line_items[0][price_data][currency]"], stripe[-1]["line_items[0][price_data][unit_amount]"]) == (currency, str(cents))
        body = plan(client, user)
        assert (body["plan"], body["currency"], body["payments"][0]["currency"], body["payments"][0]["amount"]) == ("plus", currency, currency, cents)
        assert payment.status == "paid"


def test_a_page_from_before_the_currencies_still_buys_in_reais(client, db, stripe):
    assert client.post("/checkouts", json={"plan": "plus", "months": 1}, headers=auth(make_user(db))).status_code == 201
    assert (stripe[0]["line_items[0][price_data][currency]"], stripe[0]["line_items[0][price_data][unit_amount]"]) == ("brl", "2490")


def test_a_running_plan_keeps_its_currency_abroad(client, db, stripe):
    user = make_user(db)
    first = pay(client, db, user)
    more = buy(client, db, user, "plus", 1, "usd")
    assert (more.currency, more.amount) == ("brl", 2290)
    db.execute(delete(Payment).where(Payment.id == more.id))
    db.commit()
    pro = buy(client, db, user, "pro", 1, "eur")
    assert (pro.currency, pro.amount + pro.credit) == ("brl", 4990) and pro.credit > 2000
    db.execute(delete(Payment).where(Payment.id == pro.id))
    first.paid_at -= timedelta(days=32)  # it ran out: the next one is paid where they are now
    db.commit()
    assert plan(client, user)["currency"] is None
    again = buy(client, db, user, "plus", 1, "usd")
    assert (again.currency, again.amount) == ("usd", 999)


def test_no_connection_is_held_while_stripe_answers(client, db, on_sale, monkeypatch):
    user = make_user(db)

    def post(*a, **kw):
        assert not db.in_transaction()
        raise httpx.ConnectError("secret")
    monkeypatch.setattr(billing.httpx, "post", post)
    res = client.post("/checkouts", json={"plan": "plus", "months": 1}, headers=auth(user))
    assert (res.status_code, res.json()) == (502, {"detail": "stripe_failed"})


# --- the webhook -------------------------------------------------------------------

def test_a_bad_signature_changes_nothing(client, db, stripe):
    user = make_user(db)
    payment = buy(client, db, user)
    for signing in ({"secret": "whsec_other"}, {"at": time.time() - 310}, {"at": time.time() + 310}):
        res = hook(client, "checkout.session.completed", session(payment), **signing)
        assert (res.status_code, res.json()) == (400, {"detail": "invalid_signature"})
    for header in ("", "t=,v1=", "t=x,v1=y", "v1=abc", "t=²,v1=é".encode()):
        assert client.post("/stripe/webhook", content=b"{}", headers={"Stripe-Signature": header}).status_code == 400
    assert plan(client, user)["plan"] == "free"


def test_one_good_signature_of_several_is_enough(on_sale):
    # Stripe signs with the old secret too while one is being replaced
    at, _, v1 = sign(b"{}").partition(",")
    assert billing.signed(b"{}", f"{at},v1=old,{v1},v0=zz")
    assert not billing.signed(b"{} ", f"{at},{v1}")


def test_the_same_webhook_twice_gives_one_month(client, db, stripe):
    user = make_user(db)
    payment = pay(client, db, user)
    first = plan(client, user)["periods"]
    assert hook(client, "checkout.session.completed", session(payment)).status_code == 204
    assert hook(client, "checkout.session.async_payment_succeeded", session(payment)).status_code == 204
    assert [p["plan"] for p in first] == ["plus"]
    db.refresh(payment)
    ends = datetime.fromisoformat(plan(client, user)["periods"][0]["until"])
    assert abs(ends - payment.paid_at - billing.MONTH) < timedelta(seconds=1)


@pytest.mark.parametrize("over", [{"amount_total": 1}, {"currency": "usd"}, {"currency": "eur"}])
def test_a_wrong_amount_gives_nothing_and_is_logged(client, db, stripe, over):
    user = make_user(db)
    payment = buy(client, db, user)
    assert hook(client, "checkout.session.completed", session(payment, **over)).status_code == 204
    assert plan(client, user)["plan"] == "free"
    assert db.scalar(select(Log).where(Log.event == "payment.mismatch")).entity_id == payment.id


def test_a_slow_payment_gives_the_plan_when_it_lands(client, db, stripe):
    user = make_user(db)
    payment = buy(client, db, user)
    hook(client, "checkout.session.completed", session(payment, payment_status="unpaid"))
    assert plan(client, user)["plan"] == "free" and plan(client, user)["payments"][0]["status"] == "processing"
    hook(client, "checkout.session.async_payment_succeeded", session(payment))
    assert plan(client, user)["plan"] == "plus"
    # a late copy of the first event takes nothing back
    hook(client, "checkout.session.completed", session(payment, payment_status="unpaid"))
    hook(client, "checkout.session.expired", session(payment, payment_status="unpaid"))
    hook(client, "checkout.session.async_payment_failed", session(payment, payment_status="unpaid"))
    assert plan(client, user)["plan"] == "plus"


@pytest.mark.parametrize("kind, status", [("checkout.session.expired", "expired"), ("checkout.session.async_payment_failed", "failed")])
def test_a_payment_that_never_happened(client, db, stripe, kind, status):
    user = make_user(db)
    payment = buy(client, db, user)
    hook(client, kind, session(payment, payment_status="unpaid"))
    assert client.get(f"/payments/{payment.public_id}", headers=auth(user)).json()["status"] == status
    assert plan(client, user)["payments"] == []


def test_refunds(client, db, stripe):
    user = make_user(db)
    payment = pay(client, db, user)
    charge = {"id": "ch_1", "metadata": {"payment": payment.public_id}, "payment_intent": payment.stripe_payment_intent}
    hook(client, "charge.refunded", {**charge, "refunded": False, "amount_refunded": 100})
    assert plan(client, user)["plan"] == "plus"
    hook(client, "charge.refunded", {**charge, "refunded": True})
    assert plan(client, user)["plan"] == "free" and plan(client, user)["payments"][0]["status"] == "refunded"


def test_a_refund_that_arrives_before_the_payment_wins(client, db, stripe):
    user = make_user(db)
    payment = buy(client, db, user)
    hook(client, "charge.refunded", {"id": "ch_1", "metadata": {"payment": payment.public_id}, "payment_intent": "pi_1", "refunded": True})
    hook(client, "checkout.session.completed", session(payment))
    assert plan(client, user)["plan"] == "free"


def test_a_dispute_stops_the_plan_until_it_is_won(client, db, stripe):
    user = make_user(db)
    payment = buy(client, db, user)
    dispute = {"id": "du_1", "payment_intent": f"pi_{payment.public_id}", "metadata": {}}
    # before the payment is known, Stripe is asked to try again
    assert hook(client, "charge.dispute.funds_withdrawn", dispute).status_code == 409
    hook(client, "checkout.session.completed", session(payment))
    assert hook(client, "charge.dispute.funds_withdrawn", dispute).status_code == 204
    assert plan(client, user)["plan"] == "free" and plan(client, user)["payments"][0]["status"] == "disputed"
    hook(client, "charge.dispute.funds_reinstated", dispute)
    assert plan(client, user)["plan"] == "plus"
    hook(client, "charge.dispute.funds_withdrawn", dispute)  # a late copy
    assert plan(client, user)["plan"] == "plus"


def test_other_events_are_a_204(client, on_sale):
    assert hook(client, "customer.created", {"id": "cus_1"}).status_code == 204
    assert hook(client, "charge.refunded", {"id": "ch_1", "payment_intent": "pi_not_ours", "refunded": True}).status_code == 204


# --- time --------------------------------------------------------------------------

def paid(plan, months, days_ago, credit=0, now=datetime(2027, 3, 1, tzinfo=timezone.utc)):
    return Payment(plan=plan, months=months, amount=billing.price(plan, months) - credit, credit=credit, paid_at=now - timedelta(days=days_ago), status="paid")


@pytest.mark.parametrize("payments, plus, pro", [
    ([], 0, 0),
    ([("plus", 1, 10)], 21, 0),
    ([("plus", 1, 31)], 0, 0),
    ([("plus", 1, 10), ("plus", 2, 5)], 21 + 62, 0),  # more time adds to what's left
    ([("plus", 1, 100), ("plus", 1, 10)], 21, 0),  # a gap isn't paid for
    ([("plus", 1, 10), ("pro", 1, 4)], 25, 27),  # Pro from the day it's bought, and Plus waits
    ([("plus", 1, 50), ("pro", 1, 40)], 12, 0),  # Pro ended 9 days ago, and Plus went on
    ([("pro", 1, 10), ("plus", 1, 5)], 31, 21),  # Plus bought during Pro waits too
    ([("plus", 1, 10), ("pro", 1, 0, 1600)], 0, 31),  # 20 of 21 days came off the price, and the part day goes
    ([("plus", 6, 0), ("pro", 1, 0, 4890)], 186 * (1 - 4890 / 11940), 31),  # worth more than the Pro: the rest waits
])
def test_time_left(payments, plus, pro):
    left = billing.time_left([paid(*p) for p in payments], datetime(2027, 3, 1, tzinfo=timezone.utc))
    assert {name: pytest.approx(time / timedelta(days=1)) for name, time in left[0].items()} == {"pro": pro, "plus": plus}


def test_what_is_left_of_plus_comes_off_pro(client, db, stripe):
    user = make_user(db)
    assert plan(client, user)["credit"] == 0
    plus = pay(client, db, user)
    plus.paid_at -= timedelta(days=10)
    db.commit()
    off = plan(client, user)["credit"]
    assert off == int(2490 * 20 / 31)
    assert buy(client, db, user, "plus").amount == 2290  # only a Pro: a second month of Plus is priced as one of two
    db.execute(delete(Payment).where(Payment.status == "pending"))
    db.commit()

    pro = pay(client, db, user, "pro")
    assert (pro.amount, pro.credit) == (4990 - off, off)
    assert stripe[-1]["line_items[0][price_data][unit_amount]"] == str(4990 - off)
    body = plan(client, user)
    assert ([p["plan"] for p in body["periods"]], body["credit"]) == (["pro"], 0)

    # the Pro given back gives the Plus back
    assert hook(client, "charge.refunded", {"metadata": {"payment": pro.public_id}, "refunded": True}).status_code == 204
    body = plan(client, user)
    assert ([p["plan"] for p in body["periods"]], body["credit"]) == (["plus"], off)


def test_added_months_are_priced_with_the_running_ones_only(client, db, stripe):
    user = make_user(db)
    first = pay(client, db, user)
    assert pay(client, db, user).amount == 2290
    assert plan(client, user)["periods"][0]["months"] == 2
    db.execute(update(Payment).where(Payment.id == first.id).values(paid_at=first.paid_at - timedelta(days=40)))
    db.commit()
    assert plan(client, user)["periods"][0]["months"] == 1  # the first one ran out before the second was bought


def days(client, user):
    [now] = plan(client, user)["periods"]
    return (datetime.fromisoformat(now["until"]) - datetime.now(timezone.utc)) / timedelta(days=1)


def test_the_same_plus_days_are_never_taken_off_twice(client, db, stripe):
    user = make_user(db)
    pay(client, db, user)
    first = buy(client, db, user, "pro")
    off = first.credit
    assert hook(client, "checkout.session.expired", session(first)).status_code == 204  # so buy() finds the second one
    second = buy(client, db, user, "pro")
    assert second.credit == off
    for payment in (first, second):  # both pages were open, and both get paid
        assert hook(client, "checkout.session.completed", session(payment)).status_code == 204
    assert days(client, user) == pytest.approx(31 + 31 * second.amount / 4990, abs=0.01)


def test_a_refunded_plus_takes_back_its_part_of_the_pro(client, db, stripe):
    user = make_user(db)
    plus = pay(client, db, user)
    pro = pay(client, db, user, "pro")
    assert days(client, user) == pytest.approx(31, abs=0.01)
    assert hook(client, "charge.refunded", {"metadata": {"payment": plus.public_id}, "refunded": True}).status_code == 204
    assert days(client, user) == pytest.approx(31 * pro.amount / 4990, abs=0.01)


def test_plus_worth_more_than_the_pro_leaves_one_real_to_pay(client, db, stripe):
    user = make_user(db)
    pay(client, db, user, "plus", 6)
    pro = pay(client, db, user, "pro")
    assert (pro.amount, pro.credit) == (billing.LEAST, 4990 - billing.LEAST)
    assert [p["plan"] for p in plan(client, user)["periods"]] == ["pro", "plus"]


# --- the limit ---------------------------------------------------------------------

def test_free_to_plus_to_the_limit_and_back_with_nothing_lost(client, db, world, generate, stripe):
    alice = world["alice"]
    wrote(db, alice, 9)
    assert create(client, world).status_code == 201
    assert (plan(client, alice)["used"], plan(client, alice)["left"]) == (10, 0)
    generate.reset_mock()
    res = create(client, world)
    assert (res.status_code, res.json()) == (429, {"detail": "plan_limit"})
    resets = datetime.fromisoformat(plan(client, alice)["resets_at"])
    assert abs(datetime.now(timezone.utc) + timedelta(seconds=int(res.headers["Retry-After"])) - resets) < timedelta(seconds=5)
    generate.assert_not_called()

    payment = pay(client, db, alice)
    assert (plan(client, alice)["limit"], plan(client, alice)["left"]) == (100, 90)
    assert create(client, world).status_code == 201
    wrote(db, alice, 89)
    assert create(client, world).json() == {"detail": "plan_limit"}

    payment.paid_at -= timedelta(days=32)
    db.commit()
    body = plan(client, alice)
    assert (body["plan"], body["periods"], body["limit"], body["left"]) == ("free", [], 10, 0)
    assert body["payments"][0]["status"] == "paid"
    assert len(client.get("/resumes", headers=auth(alice)).json()) == 2


def test_what_counts(client, db, world, generate, on_sale):
    alice = world["alice"]
    used = lambda: plan(client, alice)["used"]  # noqa: E731
    generate.side_effect = httpx.ReadTimeout("x")
    assert create(client, world).status_code == 502
    assert used() == 0
    generate.side_effect = None
    resume = create(client, world).json()
    path = f"/resumes/{resume['public_id']}"
    assert used() == 1
    assert client.post(f"{path}/regenerate", headers=auth(alice)).status_code == 201
    assert used() == 2
    # another person's, last month's, a chat change's, and one whose result was never saved
    before = billing.month(datetime.now(timezone.utc))[0] - timedelta(seconds=1)
    wrote(db, world["bob"], 1)
    wrote(db, alice, 1, started_at=before)
    wrote(db, alice, 1, purpose="change")
    start = datetime.now(timezone.utc) - timedelta(minutes=3)
    wrote(db, alice, 1, entity_id=None, started_at=start)
    client.post(f"{path}/duplicate", headers=auth(alice))
    assert client.delete(path, headers=auth(alice)).status_code == 204
    assert used() == 2


def test_the_chat_has_its_own_month(client, db, world, fake_ai, stripe):
    alice = world["alice"]
    left = lambda: plan(client, alice)["chat"]  # noqa: E731
    send = lambda: client.post("/chat", json={"message": "hi"}, headers=auth(alice))  # noqa: E731
    before = billing.month(datetime.now(timezone.utc))[0] - timedelta(seconds=1)
    wrote(db, alice, 48, purpose="chat", entity_id=None)
    wrote(db, alice, 1, purpose="chat", started_at=before)
    for other in ("chat_search", "search", "page", "change", "tailor"):
        wrote(db, alice, 1, purpose=other)
    fake_ai.side_effect = httpx.ReadTimeout("x")
    assert send().status_code == 502
    assert left() == {"limit": 50, "used": 48, "left": 2}
    fake_ai.side_effect = None
    fake_ai.return_value.text = json.dumps({"posting": False, "language": "English", "reply": "Let me look.", "search": "junior salary"})
    assert send().json()["search"] == "junior salary" and left()["left"] == 2
    fake_ai.return_value.text = json.dumps({"posting": False, "language": "English", "reply": "Hi."})
    assert [send().status_code for _ in range(3)] == [201, 201, 429]
    res = send()
    assert res.json() == {"detail": "chat_limit"} and int(res.headers["Retry-After"]) > 0
    assert left() == {"limit": 50, "used": 50, "left": 0} and plan(client, alice)["left"] == 9
    pay(client, db, alice)
    assert left()["left"] == 350 and send().status_code == 201


def test_the_smoke_account_has_no_monthly_limit(client, db, world, generate, on_sale):
    alice = world["alice"]
    wrote(db, alice, 10)
    assert create(client, world).status_code == 429
    alice.email = ai_calls.SMOKE_ACCOUNT
    db.commit()
    assert create(client, world).status_code == 201


def test_the_chat_is_not_limited_before_the_plans_are_on_sale(client, db, world, fake_ai):
    alice = world["alice"]
    wrote(db, alice, 60, purpose="chat")
    fake_ai.return_value.text = json.dumps({"posting": False, "language": "English", "reply": "Hi."})
    assert client.post("/chat", json={"message": "hi"}, headers=auth(alice)).status_code == 201
    assert plan(client, alice)["chat"] == {"limit": None, "used": 61, "left": None}


def test_two_requests_cannot_both_take_the_last_one(on_sale):
    """Real transactions, so two connections really race for the user's row."""
    with Session(engine) as db:
        user = make_user(db)
        db.commit()
        id = user.id
        wrote(db, user, 9)
    results = []

    def one(_):
        with Session(engine) as db:
            try:
                with ai_calls.ai_call(db, db.get(User, id), "tailor", None) as call:
                    call.entity_id = uuid4()
                results.append("ok")
            except HTTPException as e:
                results.append(e.detail)
    try:
        with ThreadPoolExecutor(2) as pool:
            list(pool.map(one, range(2)))
        assert sorted(results) in (["ok", "plan_limit"], ["ok", "rate_limited"])
        one(0)
        assert results[-1] == "plan_limit"
    finally:
        with Session(engine) as db:
            db.execute(delete(AiCall).where(AiCall.user_id == id))
            db.execute(delete(User).where(User.id == id))
            db.commit()


# --- keeping -----------------------------------------------------------------------

def test_cleanup_keeps_what_was_paid_and_an_erased_account_leaves_no_name(client, db, stripe):
    user = make_user(db)
    kept, unpaid = pay(client, db, user), buy(client, db, user)
    unpaid.created_at = datetime.now(timezone.utc) - timedelta(days=31)
    old = Payment(user_id=user.id, plan="pro", months=1, amount=4990, status="paid", paid_at=datetime.now(timezone.utc),
                  created_at=datetime.now(timezone.utc) - timedelta(days=5 * 365 + 3))
    db.add(old)
    user.disabled_at, user.erase_after = datetime.now(timezone.utc), datetime.now(timezone.utc) - timedelta(days=1)
    db.commit()
    ids = kept.id, unpaid.id, old.id
    cleanup.clean(db)
    db.expunge_all()
    kept, *gone = [db.get(Payment, id) for id in ids]
    assert kept.user_id is None and kept.amount == 2490 and gone == [None, None]


def test_the_faq_knows_when_plans_are_sold():
    """The sentence faq.py swaps is still in the file: a reworded one would leave it saying nothing is paid."""
    from backend.routers import faq

    assert f"Rayume is in beta and currently free. {faq.FREE}" in faq.KNOWLEDGE  # keys are empty in tests
