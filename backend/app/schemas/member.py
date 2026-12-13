from datetime import date
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class MemberAccountCreate(BaseModel):
    full_name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8)
    date_of_birth: date | None = None
    gender: str | None = None
    emergency_contact: str | None = None


class TrainerAssignmentRequest(BaseModel):
    trainer_id: int = Field(gt=0)


class MemberResponse(BaseModel):
    member_id: int
    user_id: int
    trainer_id: int | None = None
    trainer_status: str = "none"
    date_of_birth: date | None = None
    gender: str | None = None
    emergency_contact: str | None = None

    model_config = ConfigDict(from_attributes=True)


class MemberDirectoryResponse(MemberResponse):
    full_name: str
    email: EmailStr


class MemberCreate(BaseModel):
    user_id: int
    date_of_birth: date | None = None
    gender: str | None = None
    emergency_contact: str | None = None

class MemberUpdate(BaseModel):
    trainer_id: int | None = None
    trainer_status: str | None = None
    date_of_birth: date | None = None
    gender: str | None = None
    emergency_contact: str | None = None