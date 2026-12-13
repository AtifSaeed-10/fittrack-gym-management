
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import select

from app.database import get_db
from app.models import MembershipPlan
from app.schemas.membership_plan import (
    MembershipPlanCreate,
    MembershipPlanUpdate,
    MembershipPlanResponse
)
from app.utils.dependencies import require_role

router = APIRouter(
    prefix="/membership-plans",
    tags=["Membership Plans"],
)


@router.get("/", response_model=list[MembershipPlanResponse])
def get_membership_plans(
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "member"))
):
    return db.scalars(select(MembershipPlan)).all()


@router.get("/{plan_id}", response_model=MembershipPlanResponse)
def get_membership_plan(
    plan_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "member"))
):
    plan = db.get(MembershipPlan, plan_id)

    if plan is None:
        raise HTTPException(status_code=404, detail="Plan not found")

    return plan


@router.post(
    "/",
    response_model=MembershipPlanResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_role("admin"))],
)
def create_membership_plan(
    plan_data: MembershipPlanCreate,
    db: Session = Depends(get_db)
):
    if plan_data.price <= 0 or plan_data.duration_days <= 0:
        raise HTTPException(
            status_code=400,
            detail="Price and duration must be positive"
        )

    new_plan = MembershipPlan(**plan_data.model_dump())

    db.add(new_plan)
    db.commit()
    db.refresh(new_plan)

    return new_plan


@router.put(
    "/{plan_id}",
    response_model=MembershipPlanResponse,
    dependencies=[Depends(require_role("admin"))],
)
def update_membership_plan(
    plan_id: int,
    plan_data: MembershipPlanUpdate,
    db: Session = Depends(get_db)
):
    plan = db.get(MembershipPlan, plan_id)

    if plan is None:
        raise HTTPException(status_code=404, detail="Plan not found")

    update_data = plan_data.model_dump(exclude_unset=True)

    if "price" in update_data and (
        update_data["price"] is None or update_data["price"] <= 0
    ):
        raise HTTPException(status_code=400, detail="Invalid price")

    if "duration_days" in update_data and (
        update_data["duration_days"] is None
        or update_data["duration_days"] <= 0
    ):
        raise HTTPException(status_code=400, detail="Invalid duration")

    if "plan_name" in update_data and not update_data["plan_name"]:
        raise HTTPException(status_code=400, detail="Plan name cannot be empty")

    for key, value in update_data.items():
        setattr(plan, key, value)

    db.commit()
    db.refresh(plan)

    return plan
