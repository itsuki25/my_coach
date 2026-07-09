from datetime import date, timedelta
from fastapi import APIRouter, Depends, Query
from sqlalchemy import func
from sqlalchemy.orm import Session
from database import get_db
from models import WorkoutSet, Exercise, BodyLog

router = APIRouter(prefix="/progress", tags=["progress"])


def epley_1rm(weight, reps):
    if reps == 1:
        return weight
    return weight * (1 + reps / 30)


@router.get("/1rm/{exercise_id}")
def get_1rm_history(exercise_id: int, db: Session = Depends(get_db)):
    rows = db.query(WorkoutSet.date, WorkoutSet.weight, WorkoutSet.reps)\
        .filter(WorkoutSet.exercise_id == exercise_id)\
        .order_by(WorkoutSet.date).all()

    daily = {}
    for r in rows:
        est = epley_1rm(r.weight, r.reps)
        d = r.date.isoformat()
        if d not in daily or est > daily[d]:
            daily[d] = est

    ex = db.query(Exercise).get(exercise_id)
    return {
        "exercise_id": exercise_id,
        "exercise_name": ex.name if ex else "",
        "history": [{"date": d, "estimated_1rm": round(v, 1)} for d, v in sorted(daily.items())],
        "current_1rm": round(max(daily.values()), 1) if daily else None,
    }


@router.get("/volume")
def get_volume(weeks: int = Query(8, ge=1, le=52), db: Session = Depends(get_db)):
    today = date.today()
    start = today - timedelta(weeks=weeks)

    rows = db.query(
        WorkoutSet.date,
        Exercise.target_part,
        func.sum(WorkoutSet.weight * WorkoutSet.reps).label("volume")
    ).join(Exercise, WorkoutSet.exercise_id == Exercise.id)\
     .filter(WorkoutSet.date >= start)\
     .group_by(WorkoutSet.date, Exercise.target_part)\
     .all()

    weeks_data = {}
    for r in rows:
        week_start = r.date - timedelta(days=r.date.weekday())
        wk = week_start.isoformat()
        if wk not in weeks_data:
            weeks_data[wk] = {}
        weeks_data[wk][r.target_part] = weeks_data[wk].get(r.target_part, 0) + float(r.volume)

    parts = ["chest", "back", "shoulder", "arm", "leg", "abs"]
    result = []
    for wk in sorted(weeks_data):
        entry = {"week": wk}
        for p in parts:
            entry[p] = round(weeks_data[wk].get(p, 0), 1)
        result.append(entry)

    return {"weeks": result, "parts": parts}


@router.get("/bodylog")
def get_bodylog_history(db: Session = Depends(get_db)):
    rows = db.query(BodyLog).order_by(BodyLog.date).all()
    return [{"date": r.date.isoformat(), "weight": r.weight, "body_fat": r.body_fat} for r in rows]
