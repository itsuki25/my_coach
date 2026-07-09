import { useState } from 'react'
import s from './FormCard.module.css'

const REASONS = [
  { key: 'pain', label: '痛みがある' },
  { key: 'unknown_form', label: 'やり方がわからない' },
  { key: 'equipment_busy', label: '器具が使用中' },
]

export default function FormCard({ exercise, onClose, onSubstitute }) {
  const [showReasons, setShowReasons] = useState(false)
  if (!exercise) return null

  return (
    <div className={s.overlay} onClick={onClose}>
      <div className={s.card} onClick={e => e.stopPropagation()}>
        <div className={s.header}>
          <h3>{exercise.name}</h3>
          <button className={s.close} onClick={onClose}>✕</button>
        </div>
        <div className={s.tips}>
          {(exercise.form_tips || '').split('\n').map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
        {exercise.video_url && (
          <a href={exercise.video_url} target="_blank" rel="noreferrer" className={s.videoLink}>
            動画で確認 ↗
          </a>
        )}
        {!showReasons ? (
          <button className={s.subBtn} onClick={() => setShowReasons(true)}>
            今日は代替種目にする
          </button>
        ) : (
          <div className={s.reasonList}>
            <p className={s.reasonLabel}>理由を選んでください</p>
            {REASONS.map(r => (
              <button key={r.key} className={s.reasonBtn} onClick={() => onSubstitute?.(r.key)}>
                {r.label}
              </button>
            ))}
            <button className={s.cancelBtn} onClick={() => setShowReasons(false)}>キャンセル</button>
          </div>
        )}
      </div>
    </div>
  )
}
