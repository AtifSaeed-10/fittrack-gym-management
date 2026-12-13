
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.database import get_db
from app.models import Trainer, User
from app.schemas.trainer import (
    TrainerCreate,
    TrainerUpdate,
    TrainerResponse,
    TrainerDirectoryResponse,
    TrainerAccountCreate,
)
from app.utils.dependencies import require_role
from app.utils.security import password_hash

router = APIRouter(
    prefix="/trainers",
    tags=["Trainers"],
)


@router.get(
    "/me",
    response_model=TrainerResponse,
    dependencies=[Depends(require_role("trainer"))],
)
def get_my_trainer_profile(
    current_user=Depends(require_role("trainer")),
    db: Session = Depends(get_db)
):
    trainer = db.scalar(
        select(Trainer).where(Trainer.user_id == current_user.user_id)
    )
    if trainer is None:
        raise HTTPException(status_code=404, detail="Trainer profile not found")
    return trainer


@router.get(
    "/directory",
    response_model=list[TrainerDirectoryResponse],
    dependencies=[Depends(require_role("admin", "member"))],
)
def get_trainer_directory(db: Session = Depends(get_db)):
    rows = db.execute(
        select(Trainer, User.full_name)
        .join(User, User.user_id == Trainer.user_id)
        .order_by(User.full_name)
    ).all()
    return [
        {
            "trainer_id": trainer.trainer_id,
            "full_name": full_name,
            "specialization": trainer.specialization,
            "hire_date": trainer.hire_date,
        }
        for trainer, full_name in rows
    ]


@router.post(
    "/accounts",
    response_model=TrainerDirectoryResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_role("admin"))],
)
def create_trainer_account(
    data: TrainerAccountCreate,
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
        role="trainer",
    )
    try:
        db.add(user)
        db.flush()
        trainer = Trainer(
            user_id=user.user_id,
            specialization=data.specialization,
            hire_date=data.hire_date,
        )
        db.add(trainer)
        db.commit()
        db.refresh(trainer)
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Could not create trainer account; check for a duplicate email",
        ) from error

    return {
        "trainer_id": trainer.trainer_id,
        "full_name": user.full_name,
        "specialization": trainer.specialization,
        "hire_date": trainer.hire_date,
    }


@router.get("/", response_model=list[TrainerResponse])
def get_trainers(
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin"))
):
    return db.scalars(select(Trainer)).all()


@router.get("/{trainer_id}", response_model=TrainerResponse)
def get_trainer(
    trainer_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin"))
):
    trainer = db.get(Trainer, trainer_id)

    if trainer is None:
        raise HTTPException(status_code=404, detail="Trainer not found")

    return trainer


@router.post("/", response_model=TrainerResponse,
             status_code=status.HTTP_201_CREATED,
             dependencies=[Depends(require_role("admin"))])
def create_trainer(
    trainer_data: TrainerCreate,
    db: Session = Depends(get_db)
):
    user = db.get(User, trainer_data.user_id)

    if user is None:
        raise HTTPException(status_code=404, detail="User not found")

    if user.role != "trainer":
        raise HTTPException(status_code=400, detail="User must have trainer role")

    existing = db.scalar(
        select(Trainer).where(Trainer.user_id == trainer_data.user_id)
    )

    if existing:
        raise HTTPException(status_code=409, detail="Trainer already exists")

    new_trainer = Trainer(**trainer_data.model_dump())

    db.add(new_trainer)
    db.commit()
    db.refresh(new_trainer)

    return new_trainer


@router.put(
    "/{trainer_id}",
    response_model=TrainerResponse,
    dependencies=[Depends(require_role("admin"))],
)
def update_trainer(
    trainer_id: int,
    trainer_data: TrainerUpdate,
    db: Session = Depends(get_db)
):
    trainer = db.get(Trainer, trainer_id)

    if trainer is None:
        raise HTTPException(status_code=404, detail="Trainer not found")

    update_data = trainer_data.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(trainer, key, value)

    db.commit()
    db.refresh(trainer)

    return trainer
