from datetime import date
from pydantic import BaseModel, ConfigDict


class MemberResponse(BaseModel):
    member_id: int
    user_id: int
    date_of_birth: date | None = None
    gender: str | None = None
    emergency_contact: str | None = None

    model_config = ConfigDict(from_attributes=True)

class MemberCreate(BaseModel):
    user_id: int
    date_of_birth: date | None = None
    gender: str | None = None
    emergency_contact: str | None = None

class MemberUpdate(BaseModel):
    date_of_birth: date | None = None
    gender: str | None = None
    emergency_contact: str | None = None