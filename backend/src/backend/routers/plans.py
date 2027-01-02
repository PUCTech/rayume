"""Plus and Pro, docs/backend/api.md: the user's plan, starting a payment, and what Stripe says became of it."""

import json
import logging
from datetime import datetime, timedelta, timezone
from typing import Annotated

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.concurrency import run_in_threadpool
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import billing
from ..ai_calls import chatted, tailored
from ..config import settings
from ..db import get_db
from ..dependencies import CurrentUser
from ..models import Log, LogLevel, Payment
from ..rate_limits import count_try
from ..schemas import ChatLeft, CheckoutCreate, CheckoutOut, OnSale, PaymentOut, PlanOut, PlanPeriod

router = APIRouter(tags=["Plans"])
Db = Annotated[Session, Depends(get_db)]
log = logging.getLogger(__name__)
CHECKOUTS = 20, timedelta(hours=1)
# money moved, or may still: what the user sees as past payments
SHOWN = "paid", "processing", "refunded", "disputed"


def needs_sale() -> None:
    if not settings.plans_on_sale:
        raise HTTPException(503, "plans_not_on_sale")


@router.get("/plans", summary="Get plans", response_model=OnSale)
def get_plans():
    """Whether Plus and Pro can be bought now. No auth."""
    return OnSale(on_sale=settings.plans_on_sale)


@router.get("/me/plan", summary="Get my plan", response_model=PlanOut, responses={401: {"description": "invalid_token"}})
def get_my_plan(user: CurrentUser, db: Db):
    """The plan, when it ends, the resumes our AI wrote and the chat messages it answered this month and how many are left, and past payments."""
    running = billing.periods(db, user)
    plan = running[0][0] if running else "free"
    used, limit = tailored(db, user), billing.PLANS[plan].tailored if settings.plans_on_sale else None
    said, most = chatted(db, user), billing.PLANS[plan].chat if settings.plans_on_sale else None
    return PlanOut(
        on_sale=settings.plans_on_sale, plan=plan, periods=[PlanPeriod(plan=p, until=until, months=months) for p, until, months in running],
        limit=limit, used=used, left=None if limit is None else max(0, limit - used),
        chat=ChatLeft(limit=most, used=said, left=None if most is None else max(0, most - said)),
        credit=billing.credit(db, user), currency=billing.running_currency(db, user), resets_at=billing.month(datetime.now(timezone.utc))[1],
        payments=[PaymentOut.model_validate(p) for p in db.scalars(
            select(Payment).where(Payment.user_id == user.id, Payment.status.in_(SHOWN)).order_by(Payment.created_at.desc()))],
    )


@router.post("/checkouts", summary="Start checkout", response_model=CheckoutOut, status_code=201, dependencies=[Depends(needs_sale)], responses={
    401: {"description": "invalid_token"}, 429: {"description": "rate_limited"}, 502: {"description": "stripe_failed"},
    503: {"description": "plans_not_on_sale"},
})
def start_checkout(body: CheckoutCreate, user: CurrentUser, db: Db):
    """Start one payment for 1 to 6 months of a plan, at our price, and get the address of Stripe's page for it. Months
    added to a plan are priced with the ones before, in the currency those were paid in, and what's left of Plus comes off a Pro. Nothing is given until Stripe's webhook says it was paid."""
    count_try(db, f"checkout:user:{user.id}", CHECKOUTS)
    had = next((months for plan, _, months in billing.periods(db, user) if plan == body.plan), 0)
    currency = billing.running_currency(db, user) or body.currency
    price = billing.price(body.plan, body.months, had, currency)
    credit = min(billing.credit(db, user), price - billing.LEAST) if body.plan == "pro" else 0
    payment = Payment(user_id=user.id, plan=body.plan, months=body.months, amount=price - credit, credit=credit, currency=currency)
    db.add(payment)
    db.flush()
    db.refresh(payment)
    db.expire_on_commit = False  # both are read below, with the connection given back
    db.commit()
    try:
        return CheckoutOut(url=billing.start_checkout(payment, user))
    except (httpx.HTTPError, KeyError, ValueError) as e:
        # Stripe's own code only: its message can repeat what was sent
        status = e.response.status_code if isinstance(e, httpx.HTTPStatusError) else None
        log.error("stripe checkout failed: %s %s", type(e).__name__, status or "")
        raise HTTPException(502, "stripe_failed") from None


@router.get("/payments/{public_id}", summary="Get payment", response_model=PaymentOut, responses={
    401: {"description": "invalid_token"}, 404: {"description": "payment_not_found"},
})
def get_payment(public_id: str, user: CurrentUser, db: Db):
    """One of the user's payments. The page Stripe sends the browser back to asks until the status is no longer `pending`."""
    payment = db.scalar(select(Payment).where(Payment.public_id == public_id, Payment.user_id == user.id))
    if payment is None:
        raise HTTPException(404, "payment_not_found")
    return payment


@router.post("/stripe/webhook", summary="Stripe webhook", status_code=204, dependencies=[Depends(needs_sale)], responses={
    400: {"description": "invalid_signature"}, 409: {"description": "payment_not_found"}, 503: {"description": "plans_not_on_sale"},
})
async def stripe_webhook(request: Request, db: Db):
    """What Stripe says happened to a payment, signed with the endpoint's secret. The only thing that gives or takes a
    plan. Events of no interest are a 204 too, or Stripe would send them again."""
    body = await request.body()  # the exact bytes: they are what's signed
    if not billing.signed(body, request.headers.get("stripe-signature", "")):
        raise HTTPException(400, "invalid_signature")
    event = json.loads(body)
    await run_in_threadpool(record, db, event)
    return Response(status_code=204)


def record(db: Session, event: dict) -> None:
    kind, data = event["type"], event["data"]["object"]
    if not kind.startswith(("checkout.session.", "charge.")):
        return
    payment, came = billing.apply(db, kind, data)
    if came == "unknown" and kind.startswith("charge.dispute."):
        # it can overtake the payment it is about, which is what names it: Stripe tries again, for three days
        raise HTTPException(409, "payment_not_found")
    if came != "unchanged":
        db.add(Log(level=LogLevel.error if came in ("mismatch", "unknown") else LogLevel.info, event=f"payment.{came}",
                   user_id=payment and payment.user_id, entity_type="payment",
                   entity_id=payment and payment.id, data={"stripe_event": event.get("id"), "type": kind}))
    db.commit()
