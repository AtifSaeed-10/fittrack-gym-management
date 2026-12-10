from fastapi.testclient import TestClient
from app.main import app
from app.database import SessionLocal
from app.models import User
from app.utils.security import password_hash
from unittest.mock import patch
from datetime import datetime, timedelta, timezone

client = TestClient(app)


def test_forgot_password_unknown_email():
    response = client.post("/auth/forgot-password", json={"email": "nonexistent@fittrack.com"})
    assert response.status_code == 200
    assert "If the email is registered" in response.json()["message"]


def test_forgot_password_cooldown_enumeration_protection():
    db = SessionLocal()
    email = "cooldowntest@fittrack.com"
    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            full_name="Cooldown Test User",
            email=email,
            password_hash=password_hash.hash("password123"),
            role="member"
        )
        db.add(user)
        db.commit()
    else:
        user.last_otp_requested_at = None
        db.commit()
    db.close()

    with patch("app.routers.auth.send_otp_email") as mock_send:
        mock_send.return_value = True

        # First request succeeds
        res1 = client.post("/auth/forgot-password", json={"email": email})
        assert res1.status_code == 200

        # Second request within cooldown should return IDENTICAL generic response (status 200) without revealing cooldown state
        res2 = client.post("/auth/forgot-password", json={"email": email})
        assert res2.status_code == 200
        assert res2.json() == res1.json()


def test_missing_expiry_timestamp_rejection():
    db = SessionLocal()
    email = "missingexpiry@fittrack.com"
    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            full_name="Missing Expiry User",
            email=email,
            password_hash=password_hash.hash("password123"),
            role="member"
        )
        db.add(user)
        db.commit()

    user.reset_otp = password_hash.hash("123456")
    user.otp_expires_at = None
    db.commit()
    db.close()

    res = client.post("/auth/reset-password", json={
        "email": email,
        "otp": "123456",
        "new_password": "newpassword123"
    })
    assert res.status_code == 400
    assert "Invalid or expired" in res.json()["detail"]


def test_expired_otp_rejection():
    db = SessionLocal()
    email = "expiredotp@fittrack.com"
    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            full_name="Expired User",
            email=email,
            password_hash=password_hash.hash("password123"),
            role="member"
        )
        db.add(user)
        db.commit()

    user.reset_otp = password_hash.hash("654321")
    user.otp_expires_at = datetime.now(timezone.utc) - timedelta(minutes=15)
    db.commit()
    db.close()

    res = client.post("/auth/reset-password", json={
        "email": email,
        "otp": "654321",
        "new_password": "newpassword123"
    })
    assert res.status_code == 400
    assert "expired" in res.json()["detail"]


def test_five_incorrect_attempts_immediate_invalidation():
    db = SessionLocal()
    email = "bruteforce@fittrack.com"
    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            full_name="Brute Force User",
            email=email,
            password_hash=password_hash.hash("password123"),
            role="member"
        )
        db.add(user)
        db.commit()

    user.reset_otp = password_hash.hash("111111")
    user.otp_expires_at = datetime.now(timezone.utc) + timedelta(minutes=10)
    user.otp_attempts = 0
    db.commit()
    db.close()

    # Try 5 incorrect attempts
    for i in range(5):
        res = client.post("/auth/reset-password", json={
            "email": email,
            "otp": "999999",
            "new_password": "newpassword123"
        })
        assert res.status_code == 400

    # Independently inspect database immediately after fifth incorrect attempt and verify OTP is already invalidated
    db = SessionLocal()
    db_user = db.query(User).filter(User.email == email).first()
    assert db_user.reset_otp is None
    assert db_user.otp_expires_at is None
    assert db_user.otp_attempts == 0
    db.close()


def test_successful_reset_and_single_use():
    db = SessionLocal()
    email = "successreset@fittrack.com"
    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            full_name="Success User",
            email=email,
            password_hash=password_hash.hash("oldpassword123"),
            role="member"
        )
        db.add(user)
        db.commit()
    else:
        user.password_hash = password_hash.hash("oldpassword123")
        user.last_otp_requested_at = None
        db.commit()
    db.close()

    with patch("app.routers.auth.send_otp_email") as mock_send:
        mock_send.return_value = True

        client.post("/auth/forgot-password", json={"email": email})
        raw_otp = mock_send.call_args[0][1]

        # Reset password successfully
        res = client.post("/auth/reset-password", json={
            "email": email,
            "otp": raw_otp,
            "new_password": "brandnewpassword123"
        })
        assert res.status_code == 200

        # Try reusing same OTP (should fail single-use)
        res_reuse = client.post("/auth/reset-password", json={
            "email": email,
            "otp": raw_otp,
            "new_password": "anotherpassword123"
        })
        assert res_reuse.status_code == 400

        # Verify login with new password
        login_res = client.post("/auth/login", data={
            "username": email,
            "password": "brandnewpassword123"
        })
        assert login_res.status_code == 200
        assert "access_token" in login_res.json()


def test_smtp_failure_cleanup_and_cooldown_restoration():
    db = SessionLocal()
    email = "smtpfailrestore@fittrack.com"
    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            full_name="SMTP Fail Restore User",
            email=email,
            password_hash=password_hash.hash("password123"),
            role="member"
        )
        db.add(user)
        db.commit()
    else:
        user.last_otp_requested_at = None
        user.reset_otp = None
        db.commit()
    db.close()

    prior_time = datetime.now(timezone.utc) - timedelta(minutes=5)
    db = SessionLocal()
    user = db.query(User).filter(User.email == email).first()
    user.last_otp_requested_at = prior_time
    db.commit()
    db.close()

    with patch("app.routers.auth.send_otp_email") as mock_send:
        mock_send.side_effect = Exception("Gmail SMTP down")

        # SMTP failure must return the same HTTP 200 status and generic response for account enumeration protection
        res = client.post("/auth/forgot-password", json={"email": email})
        assert res.status_code == 200
        assert "If the email is registered" in res.json()["message"]

        # Assert all 4 fields: reset_otp is None, otp_expires_at is None, otp_attempts is 0, and last_otp_requested_at is restored to prior_time
        db = SessionLocal()
        db_user = db.query(User).filter(User.email == email).first()
        assert db_user.reset_otp is None
        assert db_user.otp_expires_at is None
        assert db_user.otp_attempts == 0
        actual_last_requested = db_user.last_otp_requested_at
        if actual_last_requested.tzinfo is None:
            actual_last_requested = actual_last_requested.replace(tzinfo=timezone.utc)
        assert actual_last_requested.astimezone(timezone.utc) == prior_time.astimezone(timezone.utc)
        db.close()
