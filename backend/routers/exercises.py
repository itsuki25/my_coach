from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Optional
from database import get_db
from models import Exercise

router = APIRouter(prefix="/exercises", tags=["exercises"])


class ExerciseCreate(BaseModel):
    name: str
    target_part: str
    equipment: str
    is_press: bool = False
    alternative_id: Optional[int] = None
    increment_kg: float = 2.5
    form_tips: Optional[str] = None
    video_url: Optional[str] = None


class ExerciseOut(BaseModel):
    id: int
    name: str
    target_part: str
    equipment: str
    is_press: bool
    alternative_id: Optional[int]
    increment_kg: float
    form_tips: Optional[str]
    video_url: Optional[str]

    class Config:
        from_attributes = True


@router.get("", response_model=list[ExerciseOut])
def list_exercises(db: Session = Depends(get_db)):
    return db.query(Exercise).all()


@router.post("", response_model=ExerciseOut)
def create_exercise(body: ExerciseCreate, db: Session = Depends(get_db)):
    ex = Exercise(**body.model_dump())
    db.add(ex)
    db.commit()
    db.refresh(ex)
    return ex


@router.get("/{exercise_id}", response_model=ExerciseOut)
def get_exercise(exercise_id: int, db: Session = Depends(get_db)):
    ex = db.query(Exercise).get(exercise_id)
    if not ex:
        raise HTTPException(404, "Exercise not found")
    return ex


@router.get("/{exercise_id}/form")
def get_form_card(exercise_id: int, db: Session = Depends(get_db)):
    ex = db.query(Exercise).get(exercise_id)
    if not ex:
        raise HTTPException(404, "Exercise not found")
    return {"form_tips": ex.form_tips, "video_url": ex.video_url, "name": ex.name}


@router.put("/{exercise_id}", response_model=ExerciseOut)
def update_exercise(exercise_id: int, body: ExerciseCreate, db: Session = Depends(get_db)):
    ex = db.query(Exercise).get(exercise_id)
    if not ex:
        raise HTTPException(404, "Exercise not found")
    for k, v in body.model_dump().items():
        setattr(ex, k, v)
    db.commit()
    db.refresh(ex)
    return ex
