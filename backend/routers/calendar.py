from datetime import date, timedelta
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from database import get_db
from models import WorkoutSet, Exercise

router = APIRouter(prefix="/calendar", tags=["calendar"])

PART_COLORS = {
    "chest": "#C8F542",
    "back": "#42C8F5",
    "shoulder": "#F5A524",
    "arm": "#A542F5",
    "leg": "#F54242",
    "abs": "#42F5A5",
}


@router.get("")
def get_calendar(month: str = Query(..., example="2026-07"), db: Session = Depends(get_db)):
    year, mo = map(int, month.split("-"))
    first = date(year, mo, 1)
    if mo == 12:
        last = date(year + 1, 1, 1) - timedelta(days=1)
    else:
        last = date(year, mo + 1, 1) - timedelta(days=1)

    rows = db.query(WorkoutSet.date, Exercise.target_part)\
        .join(Exercise, WorkoutSet.exercise_id == Exercise.id)\
        .filter(WorkoutSet.date >= first, WorkoutSet.date <= last)\
        .distinct().all()

    days = {}
    for r in rows:
        d = r.date.isoformat()
        if d not in days:
            days[d] = []
        color = PART_COLORS.get(r.target_part, "#8A93A6")
        if color not in days[d]:
            days[d].append(color)

    return {"month": month, "days": [{"date": d, "colors": c} for d, c in sorted(days.items())]}


@router.get("/day/{day}")
def get_day_detail(day: str, db: Session = Depends(get_db)):
    d = date.fromisoformat(day)
    rows = db.query(WorkoutSet, Exercise)\
        .join(Exercise, WorkoutSet.exercise_id == Exercise.id)\
        .filter(WorkoutSet.date == d)\
        .order_by(WorkoutSet.exercise_id, WorkoutSet.set_number).all()

    exercises = {}
    for ws, ex in rows:
        if ex.id not in exercises:
            exercises[ex.id] = {"exercise_name": ex.name, "target_part": ex.target_part, "sets": []}
        exercises[ex.id]["sets"].append({
            "set_number": ws.set_number,
            "weight": ws.weight,
            "reps": ws.reps,
            "rpe": ws.rpe,
            "pain_flag": ws.pain_flag,
        })

    total_volume = sum(
        s["weight"] * s["reps"]
        for ex in exercises.values()
        for s in ex["sets"]
    )

    return {
        "date": day,
        "exercises": list(exercises.values()),
        "total_volume": round(total_volume, 1),
    }
