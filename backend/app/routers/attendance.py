from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Attendance
from app.schemas.attendance import AttendanceResponse
from app.utils.dependencies import require_role

router = APIRouter(
    prefix="/attendance",
    tags=["Attendance"],
    dependencies=[Depends(require_role("admin"))],
)


@router.get("/", response_model=list[AttendanceResponse])
def get_attendance(db: Session = Depends(get_db)):
    statement = select(Attendance).order_by(Attendance.check_in.desc())
    return db.scalars(statement).all()
