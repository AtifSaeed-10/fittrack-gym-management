
from pydantic import BaseModel, ConfigDict


class MembershipPlanCreate(BaseModel):
    plan_name: str
    price: float
    duration_days: int
    description: str | None = None


class MembershipPlanUpdate(BaseModel):
    plan_name: str | None = None
    price: float | None = None
    duration_days: int | None = None
    description: str | None = None


class MembershipPlanResponse(BaseModel):
    plan_id: int
    plan_name: str
    price: float
    duration_days: int
    description: str | None = None

    model_config = ConfigDict(from_attributes=True)
