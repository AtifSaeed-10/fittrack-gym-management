
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import select

from app.database import get_db
from app.models import Trainer, User
from app.schemas.trainer import (
    TrainerCreate,
    TrainerUpdate,
    TrainerResponse
)
from app.utils.dependencies import require_role

router = APIRouter(
    prefix="/trainers",
    tags=["Trainers"],
    dependencies=[Depends(require_role("admin"))],
)


@router.get("/", response_model=list[TrainerResponse])
def get_trainers(db: Session = Depends(get_db)):
    return db.scalars(select(Trainer)).all()


@router.get("/{trainer_id}", response_model=TrainerResponse)
def get_trainer(trainer_id: int, db: Session = Depends(get_db)):
    trainer = db.get(Trainer, trainer_id)

    if trainer is None:
        raise HTTPException(status_code=404, detail="Trainer not found")

    return trainer


@router.post("/", response_model=TrainerResponse,
             status_code=status.HTTP_201_CREATED)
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


@router.put("/{trainer_id}", response_model=TrainerResponse)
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
