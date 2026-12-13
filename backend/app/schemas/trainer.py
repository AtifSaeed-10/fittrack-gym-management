
from datetime import date
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class TrainerAccountCreate(BaseModel):
    full_name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8)
    specialization: str | None = None
    hire_date: date | None = None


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


class TrainerDirectoryResponse(BaseModel):
    trainer_id: int
    full_name: str
    specialization: str | None = None
    hire_date: date | None = None
