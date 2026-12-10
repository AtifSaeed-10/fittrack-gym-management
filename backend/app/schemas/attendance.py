from datetime import datetime

from pydantic import BaseModel, ConfigDict


class AttendanceResponse(BaseModel):
    attendance_id: int
    member_id: int
    check_in: datetime
    check_out: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
