from datetime import date, timedelta
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session
from typing import Optional
from database import get_db
from models import Goal, Exercise, WorkoutSet
from routers.recommend import get_recommendation

router = APIRouter(prefix="/menu", tags=["menu"])

ZONE = {
    "bulk":     {"reps": "8-12", "target_reps": 10, "rest": 90,  "intensity": "65-80%"},
    "strength": {"reps": "3-5",  "target_reps": 4,  "rest": 240, "intensity": "85%+"},
    "cut":      {"reps": "10-15","target_reps": 12, "rest": 60,  "intensity": "65-75%"},
    "maintain": {"reps": "8-10", "target_reps": 9,  "rest": 90,  "intensity": "70%"},
}

SPLIT_MAP = {
    1: ["full"],
    2: ["full", "full"],
    3: ["push", "pull", "legs"],
    4: ["upper", "lower", "upper", "lower"],
    5: ["push", "pull", "legs", "push", "pull"],
    6: ["push", "pull", "legs", "push", "pull", "legs"],
}

SPLIT_PARTS = {
    "full":  ["chest", "back", "shoulder", "leg", "arm"],
    "push":  ["chest", "shoulder", "arm"],
    "pull":  ["back", "arm"],
    "legs":  ["leg", "abs"],
    "upper": ["chest", "back", "shoulder", "arm"],
    "lower": ["leg", "abs"],
}


def get_day_split(days_per_week: int, today: date) -> str:
    splits = SPLIT_MAP.get(days_per_week, ["full"])
    idx = today.toordinal() % len(splits)
    return splits[idx]


def pick_exercises(parts: list[str], focus_parts: list[str], minutes: int,
                   db: Session) -> list[dict]:
    compact = minutes <= 45
    exercises_per_part = 1 if compact else 2
    sets_per_exercise = 3

    result = []
    for part in parts:
        count = exercises_per_part + (1 if part in focus_parts else 0)
        exs = db.query(Exercise).filter(Exercise.target_part == part).limit(count).all()
        for ex in exs:
            result.append({
                "exercise_id": ex.id,
                "exercise_name": ex.name,
                "target_part": ex.target_part,
                "sets": sets_per_exercise,
                "equipment": ex.equipment,
                "is_press": ex.is_press,
            })
    return result


@router.get("/today")
def get_today_menu(minutes: Optional[int] = None, db: Session = Depends(get_db)):
    goal = db.query(Goal).filter_by(active=True).first()
    if not goal:
        return {"exercises": [], "zone": {}, "message": "目標を設定してください"}

    effective_minutes = minutes or goal.minutes_per_session
    today = date.today()
    split = get_day_split(goal.days_per_week, today)
    parts = SPLIT_PARTS.get(split, ["full"])
    focus = [p.strip() for p in goal.focus_parts.split(",") if p.strip()]
    exclude = [p.strip() for p in (goal.exclude_parts or "").split(",") if p.strip()]
    parts = [p for p in parts if p not in exclude]
    zone = ZONE.get(goal.mode, ZONE["bulk"])

    exercises = pick_exercises(parts, focus, effective_minutes, db)

    # Attach recommendations
    for ex in exercises:
        try:
            rec = get_recommendation(ex["exercise_id"], db)
            ex["recommended_weight"] = rec["recommended_weight"]
            ex["recommendation_reason"] = rec["reason"]
            ex["target_reps"] = rec["target_reps"]
        except Exception:
            pass

    # Check shoulder guard (pain_flag in last 7 days)
    cutoff = today - timedelta(days=7)
    pain_exercises = set(
        row[0] for row in db.query(WorkoutSet.exercise_id)
        .join(Exercise, WorkoutSet.exercise_id == Exercise.id)
        .filter(WorkoutSet.pain_flag == True, WorkoutSet.date >= cutoff,
                Exercise.is_press == True)
        .all()
    )
    shoulder_guard = len(pain_exercises) > 0

    if shoulder_guard:
        for ex in exercises:
            if ex["is_press"]:
                orig = db.query(Exercise).get(ex["exercise_id"])
                if orig and orig.alternative_id:
                    alt = db.query(Exercise).get(orig.alternative_id)
                    if alt:
                        ex["substituted"] = True
                        ex["substituted_from"] = ex["exercise_id"]
                        ex["exercise_id"] = alt.id
                        ex["exercise_name"] = alt.name
                        ex["equipment"] = alt.equipment
                        ex["is_press"] = alt.is_press

    # Weekly summary
    week_start = today - timedelta(days=today.weekday())
    training_days = db.query(func.count(func.distinct(WorkoutSet.date))).filter(
        WorkoutSet.date >= week_start).scalar() or 0
    total_volume = db.query(func.sum(WorkoutSet.weight * WorkoutSet.reps)).filter(
        WorkoutSet.date >= week_start).scalar() or 0

    return {
        "date": today.isoformat(),
        "split": split,
        "mode": goal.mode,
        "zone": zone,
        "minutes": effective_minutes,
        "shoulder_guard": shoulder_guard,
        "exercises": exercises,
        "weekly_summary": {
            "training_days": training_days,
            "days_goal": goal.days_per_week,
            "total_volume_kg": round(float(total_volume), 1),
        },
    }
