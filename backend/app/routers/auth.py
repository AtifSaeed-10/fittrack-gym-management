
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.schemas.auth import TokenResponse
from app.utils.security import verify_password, create_access_token
from app.utils.dependencies import get_current_user, require_role
from app.schemas.auth import UserResponse

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


@router.post("/login", response_model=TokenResponse)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    user = db.scalar(
        select(User).where(User.email == form_data.username)
    )

    if not user or not verify_password(
        form_data.password,
        user.password_hash
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"}
        )

    token = create_access_token({
        "sub": str(user.user_id),
        "role": user.role
    })

    return {
        "access_token": token,
        "token_type": "bearer"
    }
# Get currently logged-in user
@router.get("/me", response_model=UserResponse)
def get_me(current_user=Depends(get_current_user)):
    return current_user


# Admin-only test endpoint
@router.get("/admin-check")
def admin_check(
    current_user=Depends(require_role("admin"))
):
    return {
        "message": "Admin access granted",
        "user": current_user.full_name
    }