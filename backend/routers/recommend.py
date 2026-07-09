from datetime import date, timedelta
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from models import WorkoutSet, Exercise, Goal

router = APIRouter(prefix="/recommend", tags=["recommend"])

ZONE_PCT = {
    "bulk": 0.725,
    "strength": 0.875,
    "cut": 0.70,
    "maintain": 0.70,
}

ZONE_TARGET_REPS = {
    "bulk": 10,
    "strength": 4,
    "cut": 12,
    "maintain": 9,
}


def epley_1rm(weight: float, reps: int) -> float:
    if reps == 1:
        return weight
    return weight * (1 + reps / 30)


def round_to_2_5(w: float) -> float:
    return round(w / 2.5) * 2.5


def get_recommendation(exercise_id: int, db: Session) -> dict:
    ex = db.query(Exercise).get(exercise_id)
    if not ex:
        return {"error": "exercise not found"}

    goal = db.query(Goal).filter_by(active=True).first()
    mode = goal.mode if goal else "bulk"
    zone_pct = ZONE_PCT.get(mode, 0.725)
    target_reps = ZONE_TARGET_REPS.get(mode, 10)

    # Compute current 1RM from all history
    all_sets = db.query(WorkoutSet).filter(WorkoutSet.exercise_id == exercise_id).all()
    current_1rm = None
    if all_sets:
        current_1rm = max(epley_1rm(s.weight, s.reps) for s in all_sets)

    # Get distinct session dates (sorted desc)
    session_dates = sorted(
        set(s.date for s in all_sets),
        reverse=True
    )

    # Fewer than 3 sessions → initial recommendation from 1RM
    if len(session_dates) < 3:
        if current_1rm:
            recommended = round_to_2_5(current_1rm * zone_pct)
        else:
            recommended = round_to_2_5(60 * zone_pct)
        return {
            "exercise_id": exercise_id,
            "exercise_name": ex.name,
            "recommended_weight": recommended,
            "target_reps": target_reps,
            "reason": "初回。推定1RMから算出",
            "reason_type": "initial",
            "sessions_checked": len(session_dates),
            "current_1rm": round(current_1rm, 1) if current_1rm else None,
        }

    recent_dates = session_dates[:3]
    today = date.today()

    # Blank check: last session > 14 days ago
    days_since_last = (today - recent_dates[0]).days
    if days_since_last > 14:
        last_sets = [s for s in all_sets if s.date == recent_dates[0]]
        last_weight = max(s.weight for s in last_sets)
        recommended = round_to_2_5(last_weight * 0.95)
        return {
            "exercise_id": exercise_id,
            "exercise_name": ex.name,
            "recommended_weight": recommended,
            "target_reps": target_reps,
            "reason": "2週間ぶり。-5%から再開",
            "reason_type": "blank",
            "sessions_checked": len(recent_dates),
            "current_1rm": round(current_1rm, 1) if current_1rm else None,
        }

    # Evaluate each of the 3 sessions
    def session_achieved(d: date) -> bool:
        sets = [s for s in all_sets if s.date == d]
        if not sets:
            return False
        return all(s.reps >= s.target_reps for s in sets)

    achieved = [session_achieved(d) for d in recent_dates]  # [latest, prev, prev-prev]

    # Last session weight and RPE
    last_sets = [s for s in all_sets if s.date == recent_dates[0]]
    last_weight = max(s.weight for s in last_sets)
    rpes = [s.rpe for s in last_sets if s.rpe is not None]
    avg_rpe = sum(rpes) / len(rpes) if rpes else 7.0

    if all(achieved):
        if avg_rpe < 9:
            recommended = round_to_2_5(last_weight + ex.increment_kg)
            reason = f"3回連続クリア！+{ex.increment_kg}kg挑戦"
            reason_type = "upgrade"
        else:
            recommended = round_to_2_5(last_weight)
            reason = "3回クリアだがRPE高め。据え置き"
            reason_type = "rpe_hold"
    elif achieved[0] and not achieved[1]:
        recommended = round_to_2_5(last_weight)
        reason = "直近クリア済み。様子見"
        reason_type = "watchful"
    elif not achieved[0] and not achieved[1]:
        recommended = round_to_2_5(last_weight * 0.90)
        reason = "2回連続未達。一度落として立て直そう"
        reason_type = "deload"
    else:
        recommended = round_to_2_5(last_weight)
        reason = "据え置き"
        reason_type = "hold"

    return {
        "exercise_id": exercise_id,
        "exercise_name": ex.name,
        "recommended_weight": recommended,
        "target_reps": target_reps,
        "reason": reason,
        "reason_type": reason_type,
        "sessions_checked": len(recent_dates),
        "current_1rm": round(current_1rm, 1) if current_1rm else None,
    }


@router.get("/{exercise_id}")
def recommend_endpoint(exercise_id: int, db: Session = Depends(get_db)):
    return get_recommendation(exercise_id, db)
