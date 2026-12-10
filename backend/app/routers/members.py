from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import select
from pydantic import BaseModel
from app.database import get_db
from fastapi import HTTPException, status
from app.models import Member, User
from app.schemas.member import MemberResponse, MemberCreate, MemberUpdate
from app.utils.dependencies import require_role
router = APIRouter(
    prefix="/members",
    tags=["Members"],
    dependencies=[Depends(require_role("admin"))],
)


@router.get("/", response_model=list[MemberResponse])
def get_members(db: Session = Depends(get_db)):

    statement = select(Member)

    members = db.scalars(statement).all()

    return members


@router.get("/{member_id}", response_model=MemberResponse)
def get_member(member_id: int, db: Session = Depends(get_db)):

    member = db.get(Member, member_id)

    if member is None:
        from fastapi import HTTPException
        raise HTTPException(
            status_code=404,
            detail="Member not found"
        )

    return member

@router.post(
    "/",
    response_model=MemberResponse,
    status_code=status.HTTP_201_CREATED
)
def create_member(
    member_data: MemberCreate,
    db: Session = Depends(get_db)
):

    # Check whether user exists
    user = db.get(User, member_data.user_id)

    if user is None:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    # Check user role
    if user.role != "member":
        raise HTTPException(
            status_code=400,
            detail="User must have member role"
        )

    # Check whether user is already a member
    existing_member = db.scalar(
        select(Member).where(
            Member.user_id == member_data.user_id
        )
    )

    if existing_member:
        raise HTTPException(
            status_code=409,
            detail="User is already registered as a member"
        )

    # Create new member
    new_member = Member(**member_data.model_dump())

    db.add(new_member)
    db.commit()
    db.refresh(new_member)

    return new_member

@router.put("/{member_id}", response_model=MemberResponse)
def update_member(
    member_id: int,
    member_data: MemberUpdate,
    db: Session = Depends(get_db)
):
    member = db.get(Member, member_id)

    if member is None:
        raise HTTPException(
            status_code=404,
            detail="Member not found"
        )

    update_data = member_data.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(member, key, value)

    db.commit()
    db.refresh(member)

    return member