
from datetime import date
from pydantic import BaseModel, ConfigDict


class SubscriptionCreate(BaseModel):
    member_id: int
    plan_id: int
    start_date: date
    status: str = "active"


class SubscriptionUpdate(BaseModel):
    plan_id: int | None = None
    start_date: date | None = None
    status: str | None = None


class SubscriptionResponse(BaseModel):
    subscription_id: int
    member_id: int
    plan_id: int
    start_date: date
    end_date: date
    status: str

    model_config = ConfigDict(from_attributes=True)
