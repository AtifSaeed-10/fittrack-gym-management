
from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict


class PaymentCreate(BaseModel):
    subscription_id: int
    amount: Decimal
    payment_method: str
    payment_status: str


class PaymentUpdate(BaseModel):
    amount: Decimal | None = None
    payment_method: str | None = None
    payment_status: str | None = None


class PaymentResponse(BaseModel):
    payment_id: int
    subscription_id: int
    amount: Decimal
    payment_method: str
    payment_status: str
    paid_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
