from app.routers.members import router as members_router
from fastapi import FastAPI, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.routers import trainers
from app.database import get_db
from app.routers import membership_plans
from app.routers import subscriptions
from app.routers import payments
from app.routers import auth


app = FastAPI(
    title="FitTrack API",
    description="Smart Gym Management & Fitness Analytics System",
    version="1.0.0"
)
app.include_router(members_router)
app.include_router(membership_plans.router)
app.include_router(trainers.router)
app.include_router(subscriptions.router)
app.include_router(payments.router)
app.include_router(auth.router)
@app.get("/")
def home():
    return {
        "message": "Welcome to FitTrack API",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }


@app.get("/health/db")
def database_health(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))

    return {
        "status": "connected",
        "database": "PostgreSQL"
    }
