
from datetime import date
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field


SubscriptionStatus = Literal["pending", "active", "expired", "cancelled"]


class MembershipRequest(BaseModel):
    plan_id: int = Field(gt=0)


class SubscriptionCreate(BaseModel):
    member_id: int
    plan_id: int
    start_date: date
    status: SubscriptionStatus = "active"


class SubscriptionUpdate(BaseModel):
    plan_id: int | None = None
    start_date: date | None = None
    status: SubscriptionStatus | None = None


class SubscriptionResponse(BaseModel):
    subscription_id: int
    member_id: int
    plan_id: int
    start_date: date
    end_date: date
    status: str

    model_config = ConfigDict(from_attributes=True)
