import { useEffect, useState } from 'react'
import { api } from '../api'
import s from './SettingsScreen.module.css'

const MODES = [
  { key: 'bulk', label: '増量' },
  { key: 'strength', label: '筋力' },
  { key: 'cut', label: '減量' },
  { key: 'maintain', label: '維持' },
]

const PARTS = [
  { key: 'chest', label: '胸' },
  { key: 'back', label: '背中' },
  { key: 'shoulder', label: '肩' },
  { key: 'arm', label: '腕' },
  { key: 'leg', label: '脚' },
  { key: 'abs', label: '腹筋' },
]

const PART_LABELS = { chest: '胸', back: '背中', shoulder: '肩', arm: '腕', leg: '脚', abs: '腹筋' }

function ExerciseEditor({ exercise, exercises, onSave }) {
  const [name, setName] = useState(exercise.name)
  const [incr, setIncr] = useState(exercise.increment_kg)
  const [altId, setAltId] = useState(exercise.alternative_id || '')
  const [saving, setSaving] = useState(false)

  const save = async () => {
    setSaving(true)
    try {
      await api.putExercise(exercise.id, {
        name,
        target_part: exercise.target_part,
        equipment: exercise.equipment,
        is_press: exercise.is_press,
        alternative_id: altId ? Number(altId) : null,
        increment_kg: Number(incr),
        form_tips: exercise.form_tips,
        video_url: exercise.video_url,
      })
      onSave()
    } catch (e) { console.error(e) }
    setSaving(false)
  }

  return (
    <div className={s.exEditor}>
      <div className={s.field}>
        <label className={s.fieldLabel}>種目名</label>
        <input className={s.input} value={name} onChange={e => setName(e.target.value)} />
      </div>
      <div className={s.field}>
        <label className={s.fieldLabel}>上げ幅 (kg)</label>
        <div className={s.stepperSmall}>
          <button onClick={() => setIncr(v => Math.max(0.5, Number(v) - 0.5))}>−</button>
          <span className="mono">{incr}kg</span>
          <button onClick={() => setIncr(v => Number(v) + 0.5)}>＋</button>
        </div>
      </div>
      <div className={s.field}>
        <label className={s.fieldLabel}>代替種目</label>
        <select className={s.select} value={altId} onChange={e => setAltId(e.target.value)}>
          <option value="">なし</option>
          {exercises.filter(e => e.id !== exercise.id).map(e => (
            <option key={e.id} value={e.id}>{e.name}</option>
          ))}
        </select>
      </div>
      <button className={s.saveBtn} onClick={save} disabled={saving}>
        {saving ? '保存中…' : '保存'}
      </button>
    </div>
  )
}

export default function SettingsScreen() {
  const [goal, setGoal] = useState(null)
  const [exercises, setExercises] = useState([])
  const [expandedEx, setExpandedEx] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.getGoal().then(setGoal).catch(() => {})
    api.getExercises().then(setExercises).catch(() => {})
  }, [])

  const updateGoal = async (patch) => {
    if (!goal) return
    const next = { ...goal, ...patch }
    setGoal(next)
    setSaving(true)
    try {
      await api.putGoal({
        mode: next.mode,
        days_per_week: next.days_per_week,
        minutes_per_session: next.minutes_per_session,
        focus_parts: next.focus_parts,
        exclude_parts: next.exclude_parts || '',
      })
    } catch (e) { console.error(e) }
    setSaving(false)
  }

  const toggleFocusPart = (part) => {
    if (!goal) return
    const current = goal.focus_parts ? goal.focus_parts.split(',').filter(Boolean) : []
    const next = current.includes(part)
      ? current.filter(p => p !== part)
      : [...current, part]
    updateGoal({ focus_parts: next.join(',') })
  }

  const toggleExcludePart = (part) => {
    if (!goal) return
    const current = goal.exclude_parts ? goal.exclude_parts.split(',').filter(Boolean) : []
    const next = current.includes(part)
      ? current.filter(p => p !== part)
      : [...current, part]
    updateGoal({ exclude_parts: next.join(',') })
  }

  const focusParts = goal?.focus_parts ? goal.focus_parts.split(',').filter(Boolean) : []
  const excludeParts = goal?.exclude_parts ? goal.exclude_parts.split(',').filter(Boolean) : []

  return (
    <div className={`${s.page} scroll`}>
      <div className={s.top}>
        <h1 className={s.title}>設定</h1>
        {saving && <span className={s.saving}>保存中…</span>}
      </div>

      {/* 目標モード */}
      <div className="card" style={{ marginBottom: 12 }}>
        <p className={s.sectionLabel}>目標モード</p>
        <div className={s.modeGrid}>
          {MODES.map(m => (
            <button
              key={m.key}
              className={`${s.modeBtn} ${goal?.mode === m.key ? s.modeBtnActive : ''}`}
              onClick={() => updateGoal({ mode: m.key })}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* トレーニング設定 */}
      <div className="card" style={{ marginBottom: 12 }}>
        <p className={s.sectionLabel}>トレーニング設定</p>
        <div className={s.row}>
          <span className={s.rowLabel}>週</span>
          <div className={s.stepperSmall}>
            <button onClick={() => updateGoal({ days_per_week: Math.max(1, (goal?.days_per_week || 3) - 1) })}>−</button>
            <span className="mono">{goal?.days_per_week || 3}日</span>
            <button onClick={() => updateGoal({ days_per_week: Math.min(6, (goal?.days_per_week || 3) + 1) })}>＋</button>
          </div>
        </div>
        <div className={s.row} style={{ marginTop: 12 }}>
          <span className={s.rowLabel}>時間</span>
          <div className={s.timeGroup}>
            {[30, 45, 60, 90].map(m => (
              <button
                key={m}
                className={`${s.timeBtn} ${goal?.minutes_per_session === m ? s.timeBtnActive : ''}`}
                onClick={() => updateGoal({ minutes_per_session: m })}
              >
                {m}分
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 重点部位 */}
      <div className="card" style={{ marginBottom: 12 }}>
        <p className={s.sectionLabel}>重点部位</p>
        <div className={s.chipGroup}>
          {PARTS.map(p => (
            <button
              key={p.key}
              className={`${s.chip} ${focusParts.includes(p.key) ? s.chipActive : ''}`}
              onClick={() => toggleFocusPart(p.key)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* 除外部位 */}
      <div className="card" style={{ marginBottom: 12 }}>
        <p className={s.sectionLabel}>除外部位</p>
        <p className={s.sectionNote}>選んだ部位は今日のメニューから外れます</p>
        <div className={s.chipGroup}>
          {PARTS.map(p => (
            <button
              key={p.key}
              className={`${s.chip} ${excludeParts.includes(p.key) ? s.chipExclude : ''}`}
              onClick={() => toggleExcludePart(p.key)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* 種目マスタ */}
      <div className="card" style={{ marginBottom: 12 }}>
        <p className={s.sectionLabel}>種目マスタ</p>
        {exercises.map(ex => (
          <div key={ex.id} className={s.exRow}>
            <button
              className={s.exRowBtn}
              onClick={() => setExpandedEx(expandedEx === ex.id ? null : ex.id)}
            >
              <span className={s.exName}>{ex.name}</span>
              <div className={s.exMeta}>
                <span className="tag">{PART_LABELS[ex.target_part] || ex.target_part}</span>
                <span className={s.incrLabel}>+{ex.increment_kg}kg</span>
                <span className={s.chevron}>{expandedEx === ex.id ? '▲' : '▼'}</span>
              </div>
            </button>
            {expandedEx === ex.id && (
              <ExerciseEditor
                exercise={ex}
                exercises={exercises}
                onSave={() => {
                  api.getExercises().then(setExercises)
                  setExpandedEx(null)
                }}
              />
            )}
          </div>
        ))}
      </div>

      {/* データエクスポート */}
      <div className="card" style={{ marginBottom: 24 }}>
        <p className={s.sectionLabel}>データ</p>
        <button
          className={s.exportBtn}
          onClick={() => window.open('/api/sets/export/csv')}
        >
          CSVをダウンロード
        </button>
      </div>
    </div>
  )
}
