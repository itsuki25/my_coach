"""Seed initial exercises and default goal."""
from database import engine, SessionLocal
from models import Base, Exercise, Goal


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    if db.query(Exercise).count() > 0:
        db.close()
        return

    exercises = [
        Exercise(
            name="ベンチプレス", target_part="chest", equipment="barbell",
            is_press=True, increment_kg=2.5,
            form_tips="・肩甲骨を寄せて胸を張る\n・バーを乳頭ライン付近に下ろす\n・足で地面を押しながら挙上",
        ),
        Exercise(
            name="スクワット", target_part="leg", equipment="barbell",
            is_press=False, increment_kg=2.5,
            form_tips="・膝とつま先を同じ方向へ\n・背筋をまっすぐ保つ\n・太ももが床と平行になるまで下ろす",
        ),
        Exercise(
            name="デッドリフト", target_part="back", equipment="barbell",
            is_press=False, increment_kg=2.5,
            form_tips="・バーを体に沿わせて引く\n・腰を丸めない\n・肩甲骨を引き下げてから引き始める",
        ),
        Exercise(
            name="ショルダープレス", target_part="shoulder", equipment="barbell",
            is_press=True, increment_kg=2.5,
            form_tips="・体幹をしっかり固める\n・バーを顎の前→頭上の軌道で\n・肘が前に出すぎないよう注意",
        ),
        Exercise(
            name="ベントオーバーロウ", target_part="back", equipment="barbell",
            is_press=False, increment_kg=2.5,
            form_tips="・上体を45度傾ける\n・肘を体側に沿わせて引く\n・背中を丸めない",
        ),
        Exercise(
            name="ラットプルダウン", target_part="back", equipment="machine",
            is_press=False, increment_kg=2.5,
            form_tips="・肩甲骨を下げながら引く\n・胸を張って体をわずか後傾\n・バーを鎖骨ラインへ",
        ),
        Exercise(
            name="ダンベルカール", target_part="arm", equipment="dumbbell",
            is_press=False, increment_kg=1.0,
            form_tips="・肘を固定して動かす\n・回外しながら上げる\n・反動を使わない",
        ),
        Exercise(
            name="トライセプスプレスダウン", target_part="arm", equipment="machine",
            is_press=False, increment_kg=1.0,
            form_tips="・肘を体側に固定\n・前腕だけ動かす\n・一番下で絞る",
        ),
        Exercise(
            name="レッグプレス", target_part="leg", equipment="machine",
            is_press=False, increment_kg=5.0,
            form_tips="・足幅は肩幅程度\n・膝が内側に入らないよう\n・膝を完全ロックしない",
        ),
        Exercise(
            name="ケーブルフライ", target_part="chest", equipment="machine",
            is_press=False, increment_kg=1.0,
            form_tips="・肘を軽く曲げたまま弧を描く\n・胸の前でケーブルを交差\n・肩甲骨を寄せた状態を保つ",
        ),
    ]

    db.add_all(exercises)
    db.flush()

    # Set alternative_id: ベンチプレス → ケーブルフライ, ショルダープレス → ラットプルダウン
    bench = db.query(Exercise).filter_by(name="ベンチプレス").first()
    cable_fly = db.query(Exercise).filter_by(name="ケーブルフライ").first()
    shoulder = db.query(Exercise).filter_by(name="ショルダープレス").first()
    lat = db.query(Exercise).filter_by(name="ラットプルダウン").first()

    bench.alternative_id = cable_fly.id
    shoulder.alternative_id = lat.id

    # Default goal
    if db.query(Goal).count() == 0:
        db.add(Goal(mode="bulk", days_per_week=3, minutes_per_session=60, focus_parts="", active=True))

    db.commit()
    db.close()
    print("Seeded database.")


if __name__ == "__main__":
    seed()
