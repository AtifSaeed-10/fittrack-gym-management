
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import select

from app.database import get_db
from app.models import Member, Payment, Subscription
from app.schemas.payment import (
    PaymentCreate,
    PaymentUpdate,
    PaymentResponse
)
from app.utils.dependencies import get_current_user, require_role

router = APIRouter(
    prefix="/payments",
    tags=["Payments"],
)


@router.get(
    "/mine",
    response_model=list[PaymentResponse],
    dependencies=[Depends(require_role("member"))],
)
def get_my_payments(
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    member = db.scalar(
        select(Member).where(Member.user_id == current_user.user_id)
    )
    if member is None:
        raise HTTPException(status_code=404, detail="Member profile not found")

    return db.scalars(
        select(Payment)
        .join(Subscription, Payment.subscription_id == Subscription.subscription_id)
        .where(Subscription.member_id == member.member_id)
        .order_by(Payment.paid_at.desc())
    ).all()


@router.get("/", response_model=list[PaymentResponse])
def get_payments(
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin"))
):
    return db.scalars(select(Payment)).all()


@router.get("/{payment_id}", response_model=PaymentResponse)
def get_payment(
    payment_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin"))
):
    payment = db.get(Payment, payment_id)

    if payment is None:
        raise HTTPException(status_code=404, detail="Payment not found")

    return payment


@router.post(
    "/",
    response_model=PaymentResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_role("admin"))],
)
def create_payment(
    data: PaymentCreate,
    db: Session = Depends(get_db)
):
    subscription = db.get(Subscription, data.subscription_id)

    if subscription is None:
        raise HTTPException(
            status_code=404,
            detail="Subscription not found"
        )

    if data.amount <= 0:
        raise HTTPException(
            status_code=400,
            detail="Payment amount must be positive"
        )

    new_payment = Payment(**data.model_dump())

    db.add(new_payment)
    db.commit()
    db.refresh(new_payment)

    return new_payment


@router.put(
    "/{payment_id}",
    response_model=PaymentResponse,
    dependencies=[Depends(require_role("admin"))],
)
def update_payment(
    payment_id: int,
    data: PaymentUpdate,
    db: Session = Depends(get_db)
):
    payment = db.get(Payment, payment_id)

    if payment is None:
        raise HTTPException(status_code=404, detail="Payment not found")

    update_data = data.model_dump(exclude_unset=True)

    if "amount" in update_data and (
        update_data["amount"] is None or update_data["amount"] <= 0
    ):
        raise HTTPException(
            status_code=400,
            detail="Payment amount must be positive"
        )

    for key, value in update_data.items():
        setattr(payment, key, value)

    db.commit()
    db.refresh(payment)

    return payment
