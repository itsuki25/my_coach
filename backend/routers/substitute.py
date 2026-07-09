from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
from models import Exercise
from routers.recommend import get_recommendation

router = APIRouter(prefix="/substitute", tags=["substitute"])


class SubstituteRequest(BaseModel):
    exercise_id: int
    reason: str  # pain / unknown_form / equipment_busy


@router.post("")
def substitute(body: SubstituteRequest, db: Session = Depends(get_db)):
    ex = db.query(Exercise).get(body.exercise_id)
    if not ex:
        raise HTTPException(404, "Exercise not found")
    if not ex.alternative_id:
        raise HTTPException(400, "No alternative exercise configured")

    alt = db.query(Exercise).get(ex.alternative_id)
    if not alt:
        raise HTTPException(404, "Alternative exercise not found")

    rec = get_recommendation(alt.id, db)

    return {
        "original_exercise_id": ex.id,
        "original_exercise_name": ex.name,
        "alternative_exercise_id": alt.id,
        "alternative_exercise_name": alt.name,
        "reason": body.reason,
        "recommended_weight": rec["recommended_weight"],
        "target_reps": rec["target_reps"],
        "recommendation_reason": rec["reason"],
    }
