import os

from app.routers.members import router as members_router
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.routers.attendance import router as attendance_router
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
default_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
]
configured_origins = os.getenv("FITTRACK_CORS_ORIGINS")
allowed_origins = (
    [origin.strip() for origin in configured_origins.split(",") if origin.strip()]
    if configured_origins
    else default_origins
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(members_router)
app.include_router(membership_plans.router)
app.include_router(trainers.router)
app.include_router(subscriptions.router)
app.include_router(payments.router)
app.include_router(attendance_router)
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
