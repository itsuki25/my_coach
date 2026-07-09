import { useEffect, useState } from 'react'
import { api } from '../api'
import RecoveryMeter from './RecoveryMeter'
import WorkoutScreen from './WorkoutScreen'
import s from './HomeScreen.module.css'

const PART_LABELS = {
  full: '全身', push: 'プッシュ', pull: 'プル', legs: '脚', upper: '上半身', lower: '下半身'
}

export default function HomeScreen() {
  const [menu, setMenu] = useState(null)
  const [compact, setCompact] = useState(false)
  const [working, setWorking] = useState(false)
  const [loading, setLoading] = useState(true)

  const loadMenu = (mins) => {
    setLoading(true)
    api.getMenu(mins).then(m => { setMenu(m); setLoading(false) }).catch(() => setLoading(false))
  }

  useEffect(() => { loadMenu() }, [])

  const toggleCompact = () => {
    const next = !compact
    setCompact(next)
    loadMenu(next ? 45 : null)
  }

  const weekly = menu?.weekly_summary

  return (
    <div className={`${s.page} scroll`}>
      {/* Title */}
      <div className={s.top}>
        <h1 className={s.title}>MyCoach</h1>
        <div className={s.streak}>今週 {weekly?.training_days || 0}/{weekly?.days_goal || 3}日</div>
      </div>

      {/* Today's menu card */}
      <div className="card" style={{ marginBottom: 12 }}>
        <div className={s.menuHeader}>
          <span className={s.menuTitle}>今日のメニュー</span>
          {menu && <span className="tag">{PART_LABELS[menu.split] || menu.split}</span>}
          {menu?.shoulder_guard && (
            <span className={s.warn}>肩ガード⚠</span>
          )}
        </div>
        {loading ? (
          <p className={s.steel}>読み込み中...</p>
        ) : menu ? (
          <ul className={s.exList}>
            {menu.exercises.map((ex, i) => (
              <li key={i} className={s.exItem}>
                <span>{ex.exercise_name}</span>
                <span className={s.steel}>{ex.sets}セット</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={s.steel}>メニューを取得できませんでした</p>
        )}
      </div>

      {/* Weekly volume */}
      {weekly && (
        <div className={`card ${s.row}`} style={{ marginBottom: 12 }}>
          <div>
            <div className={`mono ${s.bigNum}`}>{weekly.total_volume_kg.toLocaleString()}<span className={s.unit}>kg</span></div>
            <div className={s.steel}>今週 総挙上量</div>
          </div>
          <div className={s.divider} />
          <div>
            <div className={`mono ${s.bigNum}`}>{weekly.training_days}<span className={s.unit}>日</span></div>
            <div className={s.steel}>トレ日数</div>
          </div>
        </div>
      )}

      {/* Recovery */}
      <p className={s.sectionLabel}>部位別回復メーター</p>
      <div style={{ marginBottom: 16 }}>
        <RecoveryMeter />
      </div>

      {/* Compact toggle */}
      <div className={s.compactRow}>
        <span className={s.steel}>時短モード（45分）</span>
        <button className={`${s.toggle} ${compact ? s.toggleOn : ''}`} onClick={toggleCompact}>
          <span className={s.toggleThumb} />
        </button>
      </div>

      {/* Start button */}
      <button className={s.startBtn} onClick={() => setWorking(true)}>
        トレーニング開始
      </button>

      {working && <WorkoutScreen menu={menu} onClose={() => { setWorking(false); loadMenu(compact ? 45 : null) }} />}
    </div>
  )
}
