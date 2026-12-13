from datetime import datetime, timedelta, timezone
import secrets
import logging

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Member, User
from app.schemas.auth import (
    TokenResponse,
    UserResponse,
    RegisterRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest
)
from app.utils.security import verify_password, create_access_token, password_hash
from app.utils.dependencies import get_current_user, require_role
from app.utils.email import send_otp_email

logger = logging.getLogger(__name__)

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


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(
    data: RegisterRequest,
    db: Session = Depends(get_db)
):
    existing_user = db.scalar(
        select(User).where(User.email == data.email)
    )

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered"
        )

    hashed_password = password_hash.hash(data.password)

    new_user = User(
        full_name=data.full_name,
        email=data.email,
        password_hash=hashed_password,
        role="member"
    )

    try:
        db.add(new_user)
        db.flush()
        db.add(Member(user_id=new_user.user_id))
        db.commit()
        db.refresh(new_user)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database error during registration"
        )

    return new_user


@router.post("/forgot-password")
def forgot_password(
    data: ForgotPasswordRequest,
    db: Session = Depends(get_db)
):
    generic_response = {
        "message": "If the email is registered, a password reset OTP has been sent."
    }

    user = db.scalar(
        select(User).where(User.email == data.email)
    )

    if not user:
        # Prevent account enumeration: return identical response
        return generic_response

    now = datetime.now(timezone.utc)

    # Cooldown enforcement: if within 60 seconds, return identical generic response without revealing cooldown state
    if user.last_otp_requested_at:
        last_req = user.last_otp_requested_at
        if last_req.tzinfo is None:
            last_req = last_req.replace(tzinfo=timezone.utc)
        if (now - last_req).total_seconds() < 60:
            return generic_response

    # Save previous last_otp_requested_at for SMTP failure restoration
    previous_last_requested = user.last_otp_requested_at

    # Generate cryptographically secure 6-digit OTP using secrets
    otp_code = f"{secrets.randbelow(1000000):06d}"

    user.reset_otp = password_hash.hash(otp_code)
    user.otp_expires_at = now + timedelta(minutes=10)
    user.otp_attempts = 0
    user.last_otp_requested_at = now

    db.commit()

    try:
        send_otp_email(user.email, otp_code)
    except Exception as e:
        logger.error(f"SMTP delivery failure for {user.email}: {str(e)}")
        # Roll back OTP, restore previous cooldown timestamp, and prevent account enumeration by returning generic response
        user.reset_otp = None
        user.otp_expires_at = None
        user.otp_attempts = 0
        user.last_otp_requested_at = previous_last_requested
        db.commit()
        return generic_response

    return generic_response


@router.post("/reset-password")
def reset_password(
    data: ResetPasswordRequest,
    db: Session = Depends(get_db)
):
    user = db.scalar(
        select(User).where(User.email == data.email)
    )

    # Fail-closed: reject if user not found, reset_otp is missing, or otp_expires_at is NULL
    if not user or not user.reset_otp or not user.otp_expires_at:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset OTP code."
        )

    # Check expiration (timezone-aware)
    now = datetime.now(timezone.utc)
    expires_at = user.otp_expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if now > expires_at:
        # Expire and clear
        user.reset_otp = None
        user.otp_expires_at = None
        user.otp_attempts = 0
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Reset OTP code has expired. Please request a new one."
        )

    # Verify hashed OTP securely using verify_password
    if not verify_password(data.otp, user.reset_otp):
        user.otp_attempts += 1
        # Immediately invalidate OTP upon reaching 5 incorrect attempts and commit to DB
        if user.otp_attempts >= 5:
            user.reset_otp = None
            user.otp_expires_at = None
            user.otp_attempts = 0
            db.commit()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Too many failed verification attempts. Please request a new OTP."
            )
        db.commit()
        remaining = 5 - user.otp_attempts
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid OTP code. {remaining} attempt(s) remaining."
        )

    # Successful verification: update password hash and consume/clear OTP (prevent reuse)
    user.password_hash = password_hash.hash(data.new_password)
    user.reset_otp = None
    user.otp_expires_at = None
    user.otp_attempts = 0

    db.commit()

    return {
        "message": "Password has been successfully reset. You can now log in."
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
