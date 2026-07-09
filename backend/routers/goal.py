from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
from models import Goal

router = APIRouter(prefix="/goal", tags=["goal"])


class GoalUpdate(BaseModel):
    mode: str = "bulk"
    days_per_week: int = 3
    minutes_per_session: int = 60
    focus_parts: str = ""
    exclude_parts: str = ""


class GoalOut(BaseModel):
    id: int
    mode: str
    days_per_week: int
    minutes_per_session: int
    focus_parts: str
    exclude_parts: str = ""
    active: bool

    class Config:
        from_attributes = True


@router.get("", response_model=GoalOut)
def get_goal(db: Session = Depends(get_db)):
    g = db.query(Goal).filter_by(active=True).first()
    if not g:
        g = Goal(mode="bulk", days_per_week=3, minutes_per_session=60, focus_parts="", active=True)
        db.add(g)
        db.commit()
        db.refresh(g)
    return g


@router.put("", response_model=GoalOut)
def update_goal(body: GoalUpdate, db: Session = Depends(get_db)):
    g = db.query(Goal).filter_by(active=True).first()
    if not g:
        g = Goal(active=True)
        db.add(g)
    for k, v in body.model_dump().items():
        setattr(g, k, v)
    db.commit()
    db.refresh(g)
    return g
