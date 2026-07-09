import csv
import io
from datetime import date
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Optional
from database import get_db
from models import WorkoutSet

router = APIRouter(prefix="/sets", tags=["sets"])


class SetCreate(BaseModel):
    date: date
    exercise_id: int
    set_number: int
    weight: float
    reps: int
    target_reps: int = 10
    rpe: Optional[int] = None
    pain_flag: bool = False
    rest_seconds: Optional[int] = None
    substituted_from: Optional[int] = None
    substitute_reason: Optional[str] = None


class SetOut(BaseModel):
    id: int
    date: date
    exercise_id: int
    set_number: int
    weight: float
    reps: int
    target_reps: int
    rpe: Optional[int]
    pain_flag: bool
    rest_seconds: Optional[int]
    substituted_from: Optional[int]
    substitute_reason: Optional[str]

    class Config:
        from_attributes = True


@router.post("", response_model=SetOut)
def create_set(body: SetCreate, db: Session = Depends(get_db)):
    s = WorkoutSet(**body.model_dump())
    db.add(s)
    db.commit()
    db.refresh(s)
    return s


@router.get("/export/csv")
def export_csv(db: Session = Depends(get_db)):
    sets = db.query(WorkoutSet).order_by(
        WorkoutSet.date, WorkoutSet.exercise_id, WorkoutSet.set_number
    ).all()
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["id", "date", "exercise_id", "set_number", "weight", "reps",
                     "target_reps", "rpe", "pain_flag", "rest_seconds",
                     "substituted_from", "substitute_reason"])
    for s in sets:
        writer.writerow([s.id, s.date, s.exercise_id, s.set_number, s.weight, s.reps,
                         s.target_reps, s.rpe, s.pain_flag, s.rest_seconds,
                         s.substituted_from, s.substitute_reason])
    buf.seek(0)
    return StreamingResponse(
        io.BytesIO(buf.read().encode()),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=mycoach_sets.csv"},
    )


@router.get("", response_model=list[SetOut])
def list_sets(date: Optional[date] = None, db: Session = Depends(get_db)):
    q = db.query(WorkoutSet)
    if date:
        q = q.filter(WorkoutSet.date == date)
    return q.order_by(WorkoutSet.date.desc(), WorkoutSet.exercise_id, WorkoutSet.set_number).all()
