import { useEffect, useState } from 'react'
import { api } from '../api'
import FormCard from './FormCard'
import RestTimer from './RestTimer'
import s from './WorkoutScreen.module.css'

const today = () => new Date().toISOString().slice(0, 10)

function SetRow({ set, onComplete, setData, onChange }) {
  return (
    <div className={s.setRow}>
      <span className={`${s.setNum} mono`}>S{set}</span>
      <div className={s.stepper}>
        <button onClick={() => onChange('weight', Math.max(0, setData.weight - 2.5))}>−</button>
        <span className={`${s.val} mono`}>{setData.weight}<small>kg</small></span>
        <button onClick={() => onChange('weight', setData.weight + 2.5)}>＋</button>
      </div>
      <div className={s.stepper}>
        <button onClick={() => onChange('reps', Math.max(1, setData.reps - 1))}>−</button>
        <span className={`${s.val} mono`}>{setData.reps}<small>回</small></span>
        <button onClick={() => onChange('reps', setData.reps + 1)}>＋</button>
      </div>
      <button
        className={`${s.doneBtn} ${setData.done ? s.doneBtnDone : ''}`}
        onClick={onComplete}
        disabled={setData.done}
      >
        {setData.done ? '✓' : '完了'}
      </button>
    </div>
  )
}

function RpeChips({ value, onChange }) {
  return (
    <div className={s.rpeRow}>
      <span className={s.rpeLabel}>RPE</span>
      {Array.from({ length: 10 }, (_, i) => i + 1).map(n => (
        <button
          key={n}
          className={`${s.rpeChip} ${value === n ? s.rpeSelected : ''}`}
          onClick={() => onChange(value === n ? null : n)}
        >
          {n}
        </button>
      ))}
    </div>
  )
}

export default function WorkoutScreen({ menu, onClose }) {
  const [exIdx, setExIdx] = useState(0)
  const [setsData, setSetsData] = useState({})
  const [rpe, setRpe] = useState({})
  const [painFlags, setPainFlags] = useState({})
  const [formCard, setFormCard] = useState(null)
  const [timer, setTimer] = useState(null)
  const [finished, setFinished] = useState(false)
  const [totalVolume, setTotalVolume] = useState(0)
  const [prevVolume, setPrevVolume] = useState(null)
  const [recommendations, setRecommendations] = useState({})
  const [substitutions, setSubstitutions] = useState({})
  const [seenExercises] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem('seen_exercises') || '[]')) }
    catch { return new Set() }
  })

  const exercises = menu?.exercises || []
  const zone = menu?.zone || {}
  const ex = exercises[exIdx]

  // Load recommendation + init sets + auto form card for first-time exercises
  useEffect(() => {
    if (!ex) return
    const key = ex.exercise_id

    api.getRecommend(key).then(rec => {
      setRecommendations(prev => ({ ...prev, [key]: rec }))
      setSetsData(prev => {
        if (prev[key]) return prev
        const sets = {}
        for (let i = 1; i <= (ex.sets || 3); i++) {
          sets[i] = { weight: rec.recommended_weight, reps: rec.target_reps, done: false }
        }
        return { ...prev, [key]: sets }
      })
    }).catch(() => {
      setSetsData(prev => {
        if (prev[key]) return prev
        const sets = {}
        for (let i = 1; i <= (ex.sets || 3); i++) {
          sets[i] = { weight: 60, reps: zone.target_reps || 10, done: false }
        }
        return { ...prev, [key]: sets }
      })
    })

    // Auto show form card for first-time exercises
    if (!seenExercises.has(key)) {
      api.getFormCard(key).then(data => setFormCard(data)).catch(() => {})
      seenExercises.add(key)
      localStorage.setItem('seen_exercises', JSON.stringify([...seenExercises]))
    }
  }, [exIdx])

  // Load previous week volume for comparison
  useEffect(() => {
    const d = new Date()
    d.setDate(d.getDate() - 7)
    api.getSets(d.toISOString().slice(0, 10))
      .then(sets => setPrevVolume(sets.reduce((acc, s) => acc + s.weight * s.reps, 0)))
      .catch(() => {})
  }, [])

  if (!ex) return null

  const sub = substitutions[ex.exercise_id]
  const effectiveExId = sub ? sub.alternative_exercise_id : ex.exercise_id
  const effectiveExName = sub ? sub.alternative_exercise_name : ex.exercise_name
  const sets = setsData[effectiveExId] || setsData[ex.exercise_id] || {}
  const rec = recommendations[ex.exercise_id]
  const allDone = Object.values(sets).length > 0 && Object.values(sets).every(s => s.done)
  const isLastEx = exIdx === exercises.length - 1

  const handleSetChange = (setNum, field, val) => {
    setSetsData(prev => ({
      ...prev,
      [effectiveExId]: { ...prev[effectiveExId], [setNum]: { ...prev[effectiveExId][setNum], [field]: val } }
    }))
  }

  const handleComplete = async (setNum) => {
    const sd = (setsData[effectiveExId] || {})[setNum]
    if (!sd) return
    try {
      await api.postSet({
        date: today(),
        exercise_id: effectiveExId,
        set_number: setNum,
        weight: sd.weight,
        reps: sd.reps,
        target_reps: rec?.target_reps || zone.target_reps || 10,
        rpe: rpe[ex.exercise_id] || null,
        pain_flag: painFlags[ex.exercise_id] || false,
        substituted_from: sub ? ex.exercise_id : null,
        substitute_reason: sub ? sub.reason : null,
      })
      setSetsData(prev => ({
        ...prev,
        [effectiveExId]: { ...prev[effectiveExId], [setNum]: { ...prev[effectiveExId][setNum], done: true } }
      }))
      setTotalVolume(v => v + sd.weight * sd.reps)
      setTimer({ seconds: zone.rest || 90 })
    } catch (e) {
      console.error(e)
    }
  }

  const handleSubstitute = async (reason) => {
    try {
      const result = await api.substitute(ex.exercise_id, reason)
      setSubstitutions(prev => ({ ...prev, [ex.exercise_id]: result }))
      const altKey = result.alternative_exercise_id
      const newSets = {}
      for (let i = 1; i <= (ex.sets || 3); i++) {
        newSets[i] = { weight: result.recommended_weight, reps: result.target_reps, done: false }
      }
      setSetsData(prev => ({ ...prev, [altKey]: newSets }))
      setFormCard(null)
    } catch (e) {
      console.error(e)
    }
  }

  const loadFormCard = async () => {
    try {
      const data = await api.getFormCard(ex.exercise_id)
      setFormCard(data)
    } catch (e) { console.error(e) }
  }

  const goNext = () => {
    if (isLastEx) setFinished(true)
    else setExIdx(i => i + 1)
  }

  if (finished) {
    return (
      <div className={s.overlay}>
        <div className={s.summary}>
          <div className={s.summaryVolt}>トレーニング完了！</div>
          <div className={`${s.summaryVol} mono`}>{totalVolume.toFixed(0)}<span>kg</span></div>
          <p className={s.summaryLabel}>総挙上量</p>
          {prevVolume !== null && (
            <p className={s.summaryDiff}>
              前回比 {totalVolume > prevVolume ? '+' : ''}{(totalVolume - prevVolume).toFixed(0)}kg
            </p>
          )}
          <button className={s.closeBtn} onClick={onClose}>ホームに戻る</button>
        </div>
      </div>
    )
  }

  return (
    <div className={s.overlay}>
      {/* Header */}
      <div className={s.header}>
        <button className={s.closeBtn2} onClick={onClose}>✕</button>
        <span className={s.progress}>{exIdx + 1} / {exercises.length}</span>
        <button
          className={`${s.painBtn} ${painFlags[ex.exercise_id] ? s.painActive : ''}`}
          onClick={() => setPainFlags(p => ({ ...p, [ex.exercise_id]: !p[ex.exercise_id] }))}
        >
          肩⚠
        </button>
      </div>

      {/* Exercise nav dots */}
      <div className={s.dots}>
        {exercises.map((_, i) => (
          <button key={i} className={`${s.dot} ${i === exIdx ? s.dotActive : ''}`}
            onClick={() => setExIdx(i)} />
        ))}
      </div>

      {/* Exercise name */}
      <div className={s.exName}>
        <button className={s.exNameBtn} onClick={loadFormCard}>
          {effectiveExName}
          <span className={s.infoIcon}>ⓘ</span>
        </button>
        {sub && <span className={s.subBadge}>⇄ {sub.alternative_exercise_name}に変更</span>}
        {!sub && ex.substituted && <span className={s.subBadge}>⚠ 差し替え済</span>}
      </div>

      {/* Recommendation reason */}
      {rec && (
        <div className={s.recInfo}>
          <span className={s.recReason}>{rec.reason}</span>
          {rec.reason_type === 'upgrade' && <span className={s.badgeUpgrade}>↑ 昇級</span>}
          {rec.reason_type === 'deload' && <span className={s.badgeDeload}>↓ ディロード</span>}
          {rec.reason_type === 'blank' && <span className={s.badgeBlank}>空白期間</span>}
        </div>
      )}

      <div className={s.zone}>
        <span className="tag">{menu?.mode}</span>
        <span className={s.zoneInfo}>{zone.reps}回 / {zone.rest}秒レスト</span>
      </div>

      {/* Sets */}
      <div className={`${s.setsContainer} scroll`}>
        {Object.entries(sets).map(([num, sd]) => (
          <SetRow
            key={num}
            set={Number(num)}
            setData={sd}
            onComplete={() => handleComplete(Number(num))}
            onChange={(f, v) => handleSetChange(Number(num), f, v)}
          />
        ))}
      </div>

      {/* RPE */}
      <RpeChips value={rpe[ex.exercise_id] || null} onChange={v => setRpe(p => ({ ...p, [ex.exercise_id]: v }))} />

      {/* Next / Finish */}
      {allDone && (
        <button className={s.nextBtn} onClick={goNext}>
          {isLastEx ? '終了' : '次の種目 →'}
        </button>
      )}

      {/* Rest timer */}
      {timer && <RestTimer seconds={timer.seconds} onDone={() => setTimer(null)} />}

      {/* Form card */}
      {formCard && (
        <FormCard
          exercise={formCard}
          onClose={() => setFormCard(null)}
          onSubstitute={handleSubstitute}
        />
      )}
    </div>
  )
}
