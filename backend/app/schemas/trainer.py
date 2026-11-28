
from datetime import date
from pydantic import BaseModel, ConfigDict


class TrainerCreate(BaseModel):
    user_id: int
    specialization: str | None = None
    hire_date: date | None = None


class TrainerUpdate(BaseModel):
    specialization: str | None = None
    hire_date: date | None = None


class TrainerResponse(BaseModel):
    trainer_id: int
    user_id: int
    specialization: str | None = None
    hire_date: date | None = None

    model_config = ConfigDict(from_attributes=True)
