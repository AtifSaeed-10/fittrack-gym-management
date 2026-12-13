from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from app.database import get_db
from fastapi import HTTPException, status
from app.models import Member, Trainer, User
from app.schemas.member import (
    MemberAccountCreate,
    MemberCreate,
    MemberDirectoryResponse,
    MemberResponse,
    MemberUpdate,
    TrainerAssignmentRequest,
)
from app.utils.dependencies import require_role
from app.utils.security import password_hash
router = APIRouter(
    prefix="/members",
    tags=["Members"],
)


@router.get("/me", response_model=MemberResponse)
def get_my_member_profile(
    current_user=Depends(require_role("member")),
    db: Session = Depends(get_db)
):
    member = db.scalar(
        select(Member).where(Member.user_id == current_user.user_id)
    )

    if member is None:
        raise HTTPException(status_code=404, detail="Member profile not found")

    return member


@router.post(
    "/me/trainer-request",
    response_model=MemberResponse,
    dependencies=[Depends(require_role("member"))],
)
def request_trainer(
    data: TrainerAssignmentRequest,
    current_user=Depends(require_role("member")),
    db: Session = Depends(get_db)
):
    member = db.scalar(
        select(Member).where(Member.user_id == current_user.user_id)
    )
    if member is None:
        raise HTTPException(status_code=404, detail="Member profile not found")

    trainer = db.get(Trainer, data.trainer_id)
    if trainer is None:
        raise HTTPException(status_code=404, detail="Trainer not found")

    if member.trainer_status in ("pending", "assigned"):
        raise HTTPException(
            status_code=409,
            detail="You already have a pending trainer request or assignment",
        )

    member.trainer_id = trainer.trainer_id
    member.trainer_status = "pending"
    db.commit()
    db.refresh(member)
    return member


@router.get("/", response_model=list[MemberDirectoryResponse])
def get_members(
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin"))
):

    rows = db.execute(
        select(Member, User.full_name, User.email)
        .join(User, User.user_id == Member.user_id)
        .order_by(User.full_name)
    ).all()
    return [
        {
            "member_id": member.member_id,
            "user_id": member.user_id,
            "trainer_id": member.trainer_id,
            "trainer_status": member.trainer_status,
            "date_of_birth": member.date_of_birth,
            "gender": member.gender,
            "emergency_contact": member.emergency_contact,
            "full_name": full_name,
            "email": email,
        }
        for member, full_name, email in rows
    ]


@router.post(
    "/accounts",
    response_model=MemberResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_role("admin"))],
)
def create_member_account(
    data: MemberAccountCreate,
    db: Session = Depends(get_db)
):
    existing_user = db.scalar(
        select(User).where(User.email == data.email)
    )
    if existing_user:
        raise HTTPException(status_code=409, detail="Email is already registered")

    user = User(
        full_name=data.full_name,
        email=data.email,
        password_hash=password_hash.hash(data.password),
        role="member",
    )
    try:
        db.add(user)
        db.flush()
        member = Member(
            user_id=user.user_id,
            date_of_birth=data.date_of_birth,
            gender=data.gender,
            emergency_contact=data.emergency_contact,
        )
        db.add(member)
        db.commit()
        db.refresh(member)
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Could not create member account; check for a duplicate email",
        ) from error

    return member


@router.get("/{member_id}", response_model=MemberResponse)
def get_member(
    member_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin"))
):

    member = db.get(Member, member_id)

    if member is None:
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
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin"))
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
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin"))
):
    member = db.get(Member, member_id)

    if member is None:
        raise HTTPException(
            status_code=404,
            detail="Member not found"
        )

    update_data = member_data.model_dump(exclude_unset=True)

    trainer_id = update_data.get("trainer_id", member.trainer_id)
    trainer_status = update_data.get("trainer_status", member.trainer_status)
    if trainer_status not in ("none", "pending", "assigned", "declined"):
        raise HTTPException(status_code=400, detail="Invalid trainer status")
    if trainer_id is not None and db.get(Trainer, trainer_id) is None:
        raise HTTPException(status_code=404, detail="Trainer not found")
    if trainer_status == "assigned" and trainer_id is None:
        raise HTTPException(
            status_code=400,
            detail="An assigned trainer is required for assigned status",
        )
    if trainer_status == "none":
        update_data["trainer_id"] = None

    for key, value in update_data.items():
        setattr(member, key, value)

    db.commit()
    db.refresh(member)

    return member