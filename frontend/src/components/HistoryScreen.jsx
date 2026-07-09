import { useEffect, useState } from 'react'
import { api } from '../api'
import s from './HistoryScreen.module.css'

const PART_LABELS = {
  chest: '胸', back: '背中', shoulder: '肩', arm: '腕', leg: '脚', abs: '腹筋',
}

const DAYS_JP = ['日', '月', '火', '水', '木', '金', '土']

function toYM(year, month) {
  return `${year}-${String(month).padStart(2, '0')}`
}

export default function HistoryScreen() {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [calData, setCalData] = useState(null)
  const [selectedDay, setSelectedDay] = useState(null)
  const [dayDetail, setDayDetail] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)

  useEffect(() => {
    setCalData(null)
    api.getCalendar(toYM(year, month)).then(setCalData).catch(() => setCalData({ days: [] }))
  }, [year, month])

  const openDay = async (day) => {
    setSelectedDay(day)
    setLoadingDetail(true)
    try {
      const detail = await api.getDayDetail(day)
      setDayDetail(detail)
    } catch {
      setDayDetail(null)
    } finally {
      setLoadingDetail(false)
    }
  }

  const closeDetail = () => {
    setSelectedDay(null)
    setDayDetail(null)
  }

  const prevMonth = () => {
    if (month === 1) { setYear(y => y - 1); setMonth(12) }
    else setMonth(m => m - 1)
  }
  const nextMonth = () => {
    if (month === 12) { setYear(y => y + 1); setMonth(1) }
    else setMonth(m => m + 1)
  }

  // Build calendar grid
  const firstDay = new Date(year, month - 1, 1).getDay()
  const daysInMonth = new Date(year, month, 0).getDate()
  const trainedMap = {}
  if (calData) {
    for (const d of calData.days) {
      trainedMap[d.date] = d.colors
    }
  }

  const cells = []
  for (let i = 0; i < firstDay; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)

  const todayStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`

  return (
    <div className={s.screen}>
      {/* Header */}
      <div className={s.header}>
        <button className={s.navBtn} onClick={prevMonth}>‹</button>
        <span className={`mono ${s.monthLabel}`}>{year}.{String(month).padStart(2,'0')}</span>
        <button className={s.navBtn} onClick={nextMonth}>›</button>
      </div>

      {/* Day-of-week row */}
      <div className={s.weekRow}>
        {DAYS_JP.map((d, i) => (
          <span key={i} className={`${s.weekDay} ${i === 0 ? s.sun : i === 6 ? s.sat : ''}`}>{d}</span>
        ))}
      </div>

      {/* Calendar grid */}
      <div className={s.grid}>
        {cells.map((day, i) => {
          if (!day) return <div key={`e${i}`} className={s.emptyCell} />
          const dateStr = `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`
          const colors = trainedMap[dateStr]
          const isToday = dateStr === todayStr
          return (
            <button
              key={dateStr}
              className={`${s.cell} ${colors ? s.trained : ''} ${isToday ? s.today : ''}`}
              onClick={() => colors && openDay(dateStr)}
            >
              <span className={s.dayNum}>{day}</span>
              {colors && (
                <div className={s.dots}>
                  {colors.slice(0, 3).map((c, j) => (
                    <span key={j} className={s.dot} style={{ background: c }} />
                  ))}
                </div>
              )}
            </button>
          )
        })}
      </div>

      {/* Training count this month */}
      {calData && (
        <p className={s.summary}>
          今月のトレーニング: <span className="mono" style={{ color: 'var(--signal-volt)' }}>{calData.days.length}</span> 日
        </p>
      )}

      {/* Day detail modal */}
      {selectedDay && (
        <div className={s.overlay}>
          <div className={s.sheet}>
            <div className={s.sheetHeader}>
              <button className={s.backBtn} onClick={closeDetail}>← 戻る</button>
              <span className="mono">{selectedDay}</span>
            </div>
            {loadingDetail && <p className={s.loading}>読み込み中...</p>}
            {dayDetail && (
              <>
                <p className={s.totalVol}>
                  総挙上量: <span className="mono" style={{ color: 'var(--signal-volt)' }}>{dayDetail.total_volume} kg</span>
                </p>
                <div className={s.exList}>
                  {dayDetail.exercises.map((ex, i) => (
                    <div key={i} className={s.exCard}>
                      <p className={s.exName}>
                        {ex.exercise_name}
                        <span className={s.partTag}>{PART_LABELS[ex.target_part] || ex.target_part}</span>
                      </p>
                      <div className={s.setList}>
                        {ex.sets.map((set, j) => (
                          <div key={j} className={s.setRow}>
                            <span className={s.setNum}>S{set.set_number}</span>
                            <span className="mono">{set.weight}<small>kg</small></span>
                            <span className={s.times}>×</span>
                            <span className="mono">{set.reps}<small>回</small></span>
                            {set.rpe && <span className={s.rpeTag}>RPE{set.rpe}</span>}
                            {set.pain_flag && <span className={s.painTag}>⚠</span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
