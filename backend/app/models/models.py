from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    Date,
    DateTime,
    Numeric,
    ForeignKey,
    CheckConstraint,
    UniqueConstraint,
    Index,
    text
)

from app.database import Base


# 1. USERS
class User(Base):
    __tablename__ = "users"

    user_id = Column(Integer, primary_key=True)
    full_name = Column(String(100), nullable=False)
    email = Column(String(255), nullable=False, unique=True)
    password_hash = Column(Text, nullable=False)
    role = Column(String(20), nullable=False)
    reset_otp = Column(Text, nullable=True)
    otp_expires_at = Column(DateTime(timezone=True), nullable=True)
    otp_attempts = Column(Integer, nullable=False, server_default="0")
    last_otp_requested_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP")
    )


# 2. MEMBERS
class Member(Base):
    __tablename__ = "members"

    member_id = Column(Integer, primary_key=True)
    user_id = Column(
        Integer,
        ForeignKey("users.user_id"),
        nullable=False,
        unique=True
    )
    trainer_id = Column(
        Integer,
        ForeignKey("trainers.trainer_id"),
        nullable=True
    )
    trainer_status = Column(
        String(20),
        nullable=False,
        server_default=text("'none'")
    )
    date_of_birth = Column(Date)
    gender = Column(String(20))
    emergency_contact = Column(String(20))


# 3. TRAINERS
class Trainer(Base):
    __tablename__ = "trainers"

    trainer_id = Column(Integer, primary_key=True)
    user_id = Column(
        Integer,
        ForeignKey("users.user_id"),
        nullable=False,
        unique=True
    )
    specialization = Column(String(100))
    hire_date = Column(Date)


# 4. MEMBERSHIP PLANS
class MembershipPlan(Base):
    __tablename__ = "membership_plans"

    plan_id = Column(Integer, primary_key=True)
    plan_name = Column(String(100), nullable=False)
    price = Column(Numeric(10, 2), nullable=False)
    duration_days = Column(Integer, nullable=False)
    description = Column(Text)


# 5. SUBSCRIPTIONS
class Subscription(Base):
    __tablename__ = "subscriptions"

    subscription_id = Column(Integer, primary_key=True)
    member_id = Column(
        Integer,
        ForeignKey("members.member_id"),
        nullable=False
    )
    plan_id = Column(
        Integer,
        ForeignKey("membership_plans.plan_id"),
        nullable=False
    )
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    status = Column(String(20), nullable=False)


# 6. PAYMENTS
class Payment(Base):
    __tablename__ = "payments"

    payment_id = Column(Integer, primary_key=True)
    subscription_id = Column(
        Integer,
        ForeignKey("subscriptions.subscription_id"),
        nullable=False
    )
    amount = Column(Numeric(10, 2), nullable=False)
    payment_method = Column(String(30), nullable=False)
    payment_status = Column(String(20), nullable=False)
    paid_at = Column(DateTime(timezone=True))


# 7. ATTENDANCE
class Attendance(Base):
    __tablename__ = "attendance"

    attendance_id = Column(Integer, primary_key=True)
    member_id = Column(
        Integer,
        ForeignKey("members.member_id"),
        nullable=False
    )
    check_in = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP")
    )
    check_out = Column(DateTime(timezone=True))


# 8. EXERCISES
class Exercise(Base):
    __tablename__ = "exercises"

    exercise_id = Column(Integer, primary_key=True)
    exercise_name = Column(String(100), nullable=False)
    muscle_group = Column(String(50))
    difficulty = Column(String(20))
    instructions = Column(Text)


# 9. WORKOUT PLANS
class WorkoutPlan(Base):
    __tablename__ = "workout_plans"

    workout_plan_id = Column(Integer, primary_key=True)
    member_id = Column(
        Integer,
        ForeignKey("members.member_id"),
        nullable=False
    )
    trainer_id = Column(
        Integer,
        ForeignKey("trainers.trainer_id"),
        nullable=False
    )
    plan_name = Column(String(100), nullable=False)
    start_date = Column(Date)
    end_date = Column(Date)
    status = Column(
        String(20),
        nullable=False,
        server_default=text("'active'")
    )


# 10. PLAN EXERCISES
class PlanExercise(Base):
    __tablename__ = "plan_exercises"

    __table_args__ = (
        UniqueConstraint(
            "workout_plan_id",
            "exercise_id",
            name="uq_plan_exercise"
        ),
    )

    plan_exercise_id = Column(Integer, primary_key=True)
    workout_plan_id = Column(
        Integer,
        ForeignKey("workout_plans.workout_plan_id"),
        nullable=False
    )
    exercise_id = Column(
        Integer,
        ForeignKey("exercises.exercise_id"),
        nullable=False
    )
    sets = Column(Integer, nullable=False)
    repetitions = Column(Integer, nullable=False)
    rest_seconds = Column(Integer)
    exercise_order = Column(Integer, nullable=False)


# 11. WORKOUT LOGS
class WorkoutLog(Base):
    __tablename__ = "workout_logs"

    log_id = Column(Integer, primary_key=True)
    plan_exercise_id = Column(
        Integer,
        ForeignKey("plan_exercises.plan_exercise_id"),
        nullable=False
    )
    completed_sets = Column(Integer, nullable=False)
    completed_reps = Column(Integer, nullable=False)
    weight_used = Column(Numeric(7, 2))
    performed_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP")
    )


# 12. PROGRESS RECORDS
class ProgressRecord(Base):
    __tablename__ = "progress_records"

    record_id = Column(Integer, primary_key=True)
    member_id = Column(
        Integer,
        ForeignKey("members.member_id"),
        nullable=False
    )
    weight_kg = Column(Numeric(6, 2), nullable=False)
    body_fat_percentage = Column(Numeric(5, 2))
    muscle_mass_kg = Column(Numeric(6, 2))
    recorded_at = Column(Date, nullable=False)


# Preserve the existing partial unique index.
Index(
    "uq_one_active_subscription_per_member",
    Subscription.member_id,
    unique=True,
    postgresql_where=text("status = 'active'")
)
