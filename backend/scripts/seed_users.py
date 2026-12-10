
from app.database import SessionLocal
from app.models.models import User
from app.utils.security import get_password_hash


DEMO_PASSWORD = "FitTrackDemo@2026"

DEMO_EMAILS = [
    "admin@fittrack.com",
    "ali@fittrack.com",
    "ahmed@fittrack.com",
    "usman@fittrack.com",
    "hassan@fittrack.com",
    "bilal@fittrack.com",
    "sara@fittrack.com",
    "hamza@fittrack.com",
    "zain@fittrack.com",
    "omar@fittrack.com",
    "ayesha@fittrack.com",
    "usama@fittrack.com",
    "talha@fittrack.com",
    "saad@fittrack.com",
    "mariam@fittrack.com",
]


def seed_users():
    db = SessionLocal()

    try:
        updated = 0

        for email in DEMO_EMAILS:
            user = db.query(User).filter(
                User.email == email
            ).first()

            if not user:
                raise ValueError(
                    f"Demo account not found: {email}"
                )

            user.password_hash = get_password_hash(
                DEMO_PASSWORD
            )

            updated += 1
            print(f"Password hash generated: {email}")

        db.commit()

        print("\nSuccessfully updated all demo accounts!")
        print(f"Total accounts updated: {updated}")
        print(f"Demo password: {DEMO_PASSWORD}")

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


if __name__ == "__main__":
    seed_users()
