from sqlalchemy import Boolean, Column, Date, Float, ForeignKey, Integer, Text
from database import Base


class Exercise(Base):
    __tablename__ = "exercises"

    id = Column(Integer, primary_key=True)
    name = Column(Text, nullable=False)
    target_part = Column(Text, nullable=False)  # chest/back/shoulder/arm/leg/abs
    equipment = Column(Text, nullable=False)    # barbell/dumbbell/machine/bodyweight
    is_press = Column(Boolean, default=False)
    alternative_id = Column(Integer, ForeignKey("exercises.id"), nullable=True)
    increment_kg = Column(Float, default=2.5)
    form_tips = Column(Text, nullable=True)
    video_url = Column(Text, nullable=True)


class WorkoutSet(Base):
    __tablename__ = "workout_sets"

    id = Column(Integer, primary_key=True)
    date = Column(Date, nullable=False)
    exercise_id = Column(Integer, ForeignKey("exercises.id"), nullable=False)
    set_number = Column(Integer, nullable=False)
    weight = Column(Float, nullable=False)
    reps = Column(Integer, nullable=False)
    target_reps = Column(Integer, nullable=False, default=10)
    rpe = Column(Integer, nullable=True)
    pain_flag = Column(Boolean, default=False)
    rest_seconds = Column(Integer, nullable=True)
    substituted_from = Column(Integer, ForeignKey("exercises.id"), nullable=True)
    substitute_reason = Column(Text, nullable=True)  # pain/unknown_form/equipment_busy


class Goal(Base):
    __tablename__ = "goals"

    id = Column(Integer, primary_key=True)
    mode = Column(Text, nullable=False, default="bulk")  # bulk/strength/cut/maintain
    days_per_week = Column(Integer, default=3)
    minutes_per_session = Column(Integer, default=60)
    focus_parts = Column(Text, default="")   # comma-separated
    exclude_parts = Column(Text, default="") # comma-separated
    active = Column(Boolean, default=True)


class BodyLog(Base):
    __tablename__ = "body_logs"

    id = Column(Integer, primary_key=True)
    date = Column(Date, nullable=False)
    weight = Column(Float, nullable=False)
    body_fat = Column(Float, nullable=True)
    memo = Column(Text, nullable=True)
