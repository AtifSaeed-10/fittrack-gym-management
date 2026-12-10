
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import select

from app.database import get_db
from app.models import Subscription, Member, MembershipPlan
from app.schemas.subscription import (
    SubscriptionCreate,
    SubscriptionUpdate,
    SubscriptionResponse
)
from app.utils.dependencies import require_role

router = APIRouter(
    prefix="/subscriptions",
    tags=["Subscriptions"],
    dependencies=[Depends(require_role("admin"))],
)


@router.get("/", response_model=list[SubscriptionResponse])
def get_subscriptions(db: Session = Depends(get_db)):
    return db.scalars(select(Subscription)).all()


@router.get("/{subscription_id}", response_model=SubscriptionResponse)
def get_subscription(
    subscription_id: int,
    db: Session = Depends(get_db)
):
    subscription = db.get(Subscription, subscription_id)

    if subscription is None:
        raise HTTPException(status_code=404, detail="Subscription not found")

    return subscription


@router.post(
    "/",
    response_model=SubscriptionResponse,
    status_code=status.HTTP_201_CREATED
)
def create_subscription(
    data: SubscriptionCreate,
    db: Session = Depends(get_db)
):
    member = db.get(Member, data.member_id)
    plan = db.get(MembershipPlan, data.plan_id)

    if member is None:
        raise HTTPException(status_code=404, detail="Member not found")

    if plan is None:
        raise HTTPException(status_code=404, detail="Membership plan not found")

    if data.status == "active":
        existing = db.scalar(
            select(Subscription).where(
                Subscription.member_id == data.member_id,
                Subscription.status == "active"
            )
        )

        if existing:
            raise HTTPException(
                status_code=409,
                detail="Member already has an active subscription"
            )

    end_date = data.start_date + timedelta(days=plan.duration_days)

    new_subscription = Subscription(
        member_id=data.member_id,
        plan_id=data.plan_id,
        start_date=data.start_date,
        end_date=end_date,
        status=data.status
    )

    db.add(new_subscription)
    db.commit()
    db.refresh(new_subscription)

    return new_subscription


@router.put("/{subscription_id}", response_model=SubscriptionResponse)
def update_subscription(
    subscription_id: int,
    data: SubscriptionUpdate,
    db: Session = Depends(get_db)
):
    subscription = db.get(Subscription, subscription_id)

    if subscription is None:
        raise HTTPException(status_code=404, detail="Subscription not found")

    update_data = data.model_dump(exclude_unset=True)

    new_status = update_data.get("status", subscription.status)

    if new_status == "active":
        existing = db.scalar(
            select(Subscription).where(
                Subscription.member_id == subscription.member_id,
                Subscription.status == "active",
                Subscription.subscription_id != subscription_id
            )
        )

        if existing:
            raise HTTPException(
                status_code=409,
                detail="Member already has another active subscription"
            )

    new_plan_id = update_data.get("plan_id", subscription.plan_id)
    new_start_date = update_data.get("start_date", subscription.start_date)

    if "plan_id" in update_data:
        if db.get(MembershipPlan, new_plan_id) is None:
            raise HTTPException(status_code=404, detail="Plan not found")

    plan = db.get(MembershipPlan, new_plan_id)

    subscription.end_date = (
        new_start_date + timedelta(days=plan.duration_days)
    )

    for key, value in update_data.items():
        setattr(subscription, key, value)

    db.commit()
    db.refresh(subscription)

    return subscription
