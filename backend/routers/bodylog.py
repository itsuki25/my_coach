from datetime import date
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Optional
from database import get_db
from models import BodyLog

router = APIRouter(prefix="/bodylog", tags=["bodylog"])


class BodyLogCreate(BaseModel):
    date: date
    weight: float
    body_fat: Optional[float] = None
    memo: Optional[str] = None


class BodyLogOut(BaseModel):
    id: int
    date: date
    weight: float
    body_fat: Optional[float]
    memo: Optional[str]

    class Config:
        from_attributes = True


@router.post("", response_model=BodyLogOut)
def create_bodylog(body: BodyLogCreate, db: Session = Depends(get_db)):
    log = BodyLog(**body.model_dump())
    db.add(log)
    db.commit()
    db.refresh(log)
    return log


@router.get("", response_model=list[BodyLogOut])
def list_bodylogs(db: Session = Depends(get_db)):
    return db.query(BodyLog).order_by(BodyLog.date.desc()).limit(90).all()
