"""Plus and Pro (docs/backend/api.md, Plans): what they cost, what a person has paid for, and Stripe.

Nothing here runs without the Stripe settings: no plan is on sale and no limit applies. A plan isn't stored anywhere.
It is worked out from the payments each time, so a refund or a dispute only changes a payment's status."""

import hashlib
import hmac
import time
from collections.abc import Iterable
from datetime import datetime, timedelta, timezone
from typing import Literal, NamedTuple
from zoneinfo import ZoneInfo

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from .config import settings
from .models import Payment, User

Paid = Literal["plus", "pro"]
Currency = Literal["brl", "eur", "usd"]


class Plan(NamedTuple):
    tailored: int  # resumes a calendar month
    chat: int


class Price(NamedTuple):
    monthly: int  # one month alone, in cents
    less: int  # off every month, for each month after the first


# frontend/app/[lang]/pricing/plans.ts shows the same numbers; test_plans.py fails when they differ
PLANS = {"free": Plan(10, 50), "plus": Plan(100, 400), "pro": Plan(300, 1000)}
PRICES: dict[Paid, dict[Currency, Price]] = {
    "plus": {"brl": Price(2490, 100), "eur": Price(999, 40), "usd": Price(999, 40)},
    "pro": {"brl": Price(4990, 200), "eur": Price(1999, 80), "usd": Price(1999, 80)},
}
MONTHS = 6
# what one paid month lasts: the longest a month can be, so nobody gets less than the calendar would give them
MONTH = timedelta(days=31)
DAY = timedelta(days=1)
LEAST = 100  # cents, in any currency: Stripe takes no payment of zero. plans.ts has it too
SAO_PAULO = ZoneInfo("America/Sao_Paulo")
STRIPE_VERSION = "2026-12-16.endive"
TOLERANCE = 300  # seconds a signed webhook stays good for, Stripe's own default


def price(plan: Paid, months: int, had: int = 0, currency: Currency = "brl") -> int:
    """Months added to the `had` a person already has cost what they would have if all were bought together. Past
    MONTHS, a month costs what it does at MONTHS."""
    # shortcut: refunding the first months leaves the added ones at this price. The Terms let us stop selling to who abuses it; add a block when someone does
    each = PRICES[plan][currency]

    def whole(n: int) -> int:
        return (each.monthly - each.less * (min(n, MONTHS) - 1)) * n
    return whole(had + months) - whole(had)


def month(now: datetime) -> tuple[datetime, datetime]:
    """The calendar month `now` is in, in São Paulo: its start, and the next one's, when the count is zero again."""
    start = now.astimezone(SAO_PAULO).replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    return start, (start + timedelta(days=32)).replace(day=1)


def time_left(payments: Iterable[Payment], now: datetime) -> tuple[dict[Paid, timedelta], float, dict[Paid, int]]:
    """What's left of each plan, what the Plus in it cost, in cents, and the months of each bought since it last ran
    out. Pro runs first and Plus waits for it.

    A Pro bought with credit uses up the Plus that paid for it. When that Plus is no longer there (refunded, or already
    used by another Pro), the Pro is shorter by its share: nobody gets the same days twice."""
    left: dict[Paid, timedelta] = {"pro": timedelta(0), "plus": timedelta(0)}
    had: dict[Paid, int] = {"pro": 0, "plus": 0}
    worth = 0.0

    def spend(gone: timedelta) -> None:
        nonlocal worth
        for plan in left:
            used = min(left[plan], gone)
            if plan == "plus" and used:
                worth *= 1 - used / left[plan]
            left[plan] -= used
            gone -= used
            if not left[plan]:
                had[plan] = 0

    at = datetime.min.replace(tzinfo=timezone.utc)
    for p in sorted(payments, key=lambda p: p.paid_at):
        spend(p.paid_at - at)
        share = 1.0
        if p.plan == "plus":
            worth += p.amount
        elif p.credit:
            took = min(p.credit, worth)
            share = (p.amount + took) / (p.amount + p.credit)
            if worth:
                left["plus"] *= 1 - took / worth
            worth -= took
            if left["plus"] < 2 * DAY:  # the part days credit() left out
                left["plus"], worth, had["plus"] = timedelta(0), 0.0, 0
        left[p.plan] += MONTH * p.months * share
        had[p.plan] += p.months
        at = p.paid_at
    spend(now - at)
    return left, worth, had


def paid(db: Session, user: User) -> list[Payment]:
    return list(db.scalars(select(Payment).where(Payment.user_id == user.id, Payment.status == "paid")))


def credit(db: Session, user: User) -> int:
    """What the whole days left of Plus take off a Pro, at what was paid for them, in cents. Six hours are left out:
    Stripe's page is open for five, and the days have to be there when the payment lands."""
    left, worth, _ = time_left(paid(db, user), datetime.now(timezone.utc))
    days = max(0, (left["plus"] - timedelta(hours=6)) // DAY)
    return int(worth * (days * DAY / left["plus"])) if days else 0


def periods(db: Session, user: User) -> list[tuple[Paid, datetime, int]]:
    """The paid plans still to run, each with when it ends and its months bought in a row, the current one first. Empty
    on Free."""
    now = datetime.now(timezone.utc)
    ends, out = now, []
    left, _, had = time_left(paid(db, user), now)
    for plan in left:
        if left[plan]:
            ends += left[plan]
            out.append((plan, ends, had[plan]))
    return out


def running_currency(db: Session, user: User) -> Currency | None:
    payments = paid(db, user)
    if not any(time_left(payments, datetime.now(timezone.utc))[0].values()):
        return None
    return max(payments, key=lambda p: p.paid_at).currency


def start_checkout(payment: Payment, user: User) -> str:
    """The address of Stripe's page for this payment. Needs no database connection. httpx.HTTPError when Stripe fails."""
    pt, name = user.language == "pt-BR", payment.plan.capitalize()
    unit = ("mês" if pt else "month") if payment.months == 1 else ("meses" if pt else "months")
    limit, chat = PLANS[payment.plan].tailored, f"{PLANS[payment.plan].chat:,}"
    about = (f"{limit} currículos adaptados e {chat.replace(',', '.')} mensagens no chat por mês. Nada renova sozinho. Reembolso em até 7 dias." if pt
             else f"{limit} tailored resumes and {chat} chat messages a month. Nothing renews by itself. Refund within 7 days.")
    if payment.credit:
        about = ("O que resta do seu Plus virou desconto. " if pt else "What's left of your Plus is taken off the price. ") + about
    site = settings.frontend_url.rstrip("/")
    # payment_method_types is left out on purpose: which methods show (cards, Pix) is set in Stripe's Dashboard
    res = httpx.post(f"{settings.stripe_api_url}/v1/checkout/sessions", timeout=15, headers={
        "Authorization": f"Bearer {settings.stripe_secret_key}",
        "Stripe-Version": STRIPE_VERSION,
    }, data={
        "mode": "payment",
        "line_items[0][quantity]": 1,
        "line_items[0][price_data][currency]": payment.currency,
        "line_items[0][price_data][unit_amount]": payment.amount,
        "line_items[0][price_data][product_data][name]": f"Rayume {name}, {payment.months} {unit}",
        "line_items[0][price_data][product_data][description]": about,
        "line_items[0][price_data][product_data][images][0]": f"{site}/pricing/play.webp",
        "adaptive_pricing[enabled]": "false",  # no conversion by Stripe, or the amount wouldn't match ours
        "customer_email": user.email,
        "locale": user.language,
        "client_reference_id": payment.public_id,
        "metadata[payment]": payment.public_id,
        "payment_intent_data[metadata][payment]": payment.public_id,  # Stripe copies it to the charge: refunds name it too
        "expires_at": int(time.time()) + 5 * 3600,  # when it ends, so does its Pix code, which Stripe says lasts 4 hours
        "success_url": f"{site}/pricing/payment?id={payment.public_id}",
        "cancel_url": f"{site}/pricing?months={payment.months}&left=1",
        "integration_identifier": "rayume_plans_kqzvwmtb",
    })
    res.raise_for_status()
    return res.json()["url"]


def signed(body: bytes, header: str) -> bool:
    """Whether Stripe sent this body, in the last 5 minutes (docs.stripe.com/webhooks/signature)."""
    parts = [part.strip().partition("=")[::2] for part in header.split(",")]
    at = next((v for k, v in parts if k == "t"), "")
    if not (at.isascii() and at.isdigit()) or abs(time.time() - int(at)) > TOLERANCE:
        return False
    ours = hmac.new(settings.stripe_webhook_secret.encode(), f"{at}.".encode() + body, hashlib.sha256).hexdigest()
    return any(hmac.compare_digest(ours.encode(), v.encode()) for k, v in parts if k == "v1")


def apply(db: Session, kind: str, data: dict) -> tuple[Payment | None, str]:
    """Record what a Stripe event says about one of our payments. Returns it and what came of it, for the log; the caller
    commits. Events come twice, late and in any order, so each only moves a payment along the way it can still go."""
    ref = (data.get("metadata") or {}).get("payment")
    intent = data.get("payment_intent")
    # a dispute carries no metadata: it's found by the payment it is about
    where = Payment.public_id == ref if ref else Payment.stripe_payment_intent == intent
    payment = db.scalar(select(Payment).where(where).with_for_update()) if ref or intent else None
    if payment is None:
        return None, "unknown"
    was = payment.status
    open_ = was in ("pending", "processing", "failed", "expired")

    if kind in ("checkout.session.completed", "checkout.session.async_payment_succeeded"):
        if (data.get("amount_total"), data.get("currency")) != (payment.amount, payment.currency):
            return payment, "mismatch"
        payment.stripe_payment_intent = intent
        if data.get("payment_status") != "paid":
            payment.status = "processing" if was == "pending" else was
        elif open_:
            payment.status, payment.paid_at = "paid", datetime.now(timezone.utc)
    elif kind == "checkout.session.async_payment_failed":
        payment.status = "failed" if open_ else was
    elif kind == "checkout.session.expired":
        payment.status = "expired" if was == "pending" else was
    elif kind == "charge.refunded":
        # part of it back is a gesture, and leaves the plan alone
        if data.get("refunded"):
            payment.status = "refunded"
    elif kind == "charge.dispute.funds_withdrawn":
        # the id tells a late copy of a dispute already won from a new one
        if was == "paid" and payment.stripe_dispute != data["id"]:
            payment.status, payment.stripe_dispute = "disputed", data["id"]
    elif kind == "charge.dispute.funds_reinstated":
        payment.stripe_dispute = data["id"]
        payment.status = "paid" if was == "disputed" else was
    return payment, payment.status if payment.status != was else "unchanged"
