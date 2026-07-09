from datetime import date, datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session
from database import get_db
from models import WorkoutSet, Exercise

router = APIRouter(prefix="/recovery", tags=["recovery"])

PARTS = ["chest", "back", "shoulder", "arm", "leg", "abs"]
PART_LABELS = {
    "chest": "胸", "back": "背中", "shoulder": "肩",
    "arm": "腕", "leg": "脚", "abs": "腹筋"
}


def recovery_status(hours_since: float | None) -> str:
    if hours_since is None:
        return "green"
    if hours_since < 24:
        return "red"
    if hours_since < 48:
        return "yellow"
    return "green"


@router.get("")
def get_recovery(db: Session = Depends(get_db)):
    today = date.today()
    results = []

    for part in PARTS:
        last = (
            db.query(func.max(WorkoutSet.date))
            .join(Exercise, WorkoutSet.exercise_id == Exercise.id)
            .filter(Exercise.target_part == part)
            .scalar()
        )
        if last is None:
            hours = None
        else:
            delta = datetime.combine(today, datetime.min.time()) - datetime.combine(last, datetime.min.time())
            hours = delta.total_seconds() / 3600

        results.append({
            "part": part,
            "label": PART_LABELS[part],
            "status": recovery_status(hours),
            "hours_since": round(hours, 1) if hours is not None else None,
            "last_trained": last.isoformat() if last else None,
        })

    best_parts = [r["part"] for r in results if r["status"] == "green"]
    return {"parts": results, "best_today": best_parts}
