import { useEffect, useState } from 'react'
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis,
  ResponsiveContainer, Tooltip, CartesianGrid, Legend,
} from 'recharts'
import { api } from '../api'
import s from './ProgressScreen.module.css'

const PART_COLORS = {
  chest: '#C8F542', back: '#42C8F5', shoulder: '#F5A524',
  arm: '#A542F5', leg: '#F54242', abs: '#42F5A5',
}
const PART_LABELS = {
  chest: '胸', back: '背中', shoulder: '肩', arm: '腕', leg: '脚', abs: '腹筋',
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className={s.tooltip}>
      <p className={s.tooltipLabel}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="mono">
          {PART_LABELS[p.dataKey] || p.dataKey}: {p.value}
        </p>
      ))}
    </div>
  )
}

function RoadmapBar({ current, goal = 100 }) {
  const pct = Math.min(100, ((current || 0) / goal) * 100)
  return (
    <div className={s.roadmapCard}>
      <p className={s.sectionTitle}>ベンチプレス 100kg ロードマップ</p>
      <div className={s.roadmapRow}>
        <span className={`mono ${s.roadmapCurrent}`}>{current ?? '--'}<small>kg</small></span>
        <span className={s.roadmapSlash}>/</span>
        <span className={`mono ${s.roadmapGoal}`}>100<small>kg</small></span>
      </div>
      <div className={s.barTrack}>
        <div className={s.barFill} style={{ width: `${pct}%` }} />
      </div>
      <p className={`mono ${s.pctLabel}`}>{pct.toFixed(1)}%</p>
    </div>
  )
}

export default function ProgressScreen() {
  const [exercises, setExercises] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [oneRmData, setOneRmData] = useState(null)
  const [benchData, setBenchData] = useState(null)
  const [volumeData, setVolumeData] = useState(null)
  const [bodylogData, setBodylogData] = useState([])

  useEffect(() => {
    api.getExercises().then(exs => {
      setExercises(exs)
      if (exs.length) setSelectedId(exs[0].id)
    }).catch(() => {})
    api.get1rmHistory(1).then(setBenchData).catch(() => {})
    api.getVolume(8).then(setVolumeData).catch(() => {})
    api.getBodylog().then(setBodylogData).catch(() => {})
  }, [])

  useEffect(() => {
    if (!selectedId) return
    api.get1rmHistory(selectedId).then(setOneRmData).catch(() => {})
  }, [selectedId])

  const shortDate = (d) => d ? d.slice(5) : ''

  return (
    <div className={s.screen}>
      {/* 1RM推移 */}
      <div className={s.card}>
        <div className={s.cardHeader}>
          <p className={s.sectionTitle}>推定1RM推移</p>
          <select
            className={s.select}
            value={selectedId || ''}
            onChange={e => setSelectedId(Number(e.target.value))}
          >
            {exercises.map(ex => (
              <option key={ex.id} value={ex.id}>{ex.name}</option>
            ))}
          </select>
        </div>
        {oneRmData?.history?.length ? (
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={oneRmData.history} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E222B" />
              <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fill: '#8A93A6', fontSize: 10 }} />
              <YAxis tick={{ fill: '#8A93A6', fontSize: 10 }} unit="kg" />
              <Tooltip
                content={({ active, payload, label }) => (
                  active && payload?.length ? (
                    <div className={s.tooltip}>
                      <p className={s.tooltipLabel}>{label}</p>
                      <p className="mono" style={{ color: '#C8F542' }}>{payload[0].value} kg</p>
                    </div>
                  ) : null
                )}
              />
              <Line
                type="monotone"
                dataKey="estimated_1rm"
                stroke="#C8F542"
                strokeWidth={2}
                dot={{ r: 3, fill: '#C8F542' }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <p className={s.empty}>データなし — ワークアウトを記録すると表示されます</p>
        )}
      </div>

      {/* Roadmap */}
      <RoadmapBar current={benchData?.current_1rm} />

      {/* 週間ボリューム */}
      <div className={s.card}>
        <p className={s.sectionTitle}>週間ボリューム（部位別）</p>
        {volumeData?.weeks?.length ? (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={volumeData.weeks} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E222B" />
              <XAxis dataKey="week" tickFormatter={shortDate} tick={{ fill: '#8A93A6', fontSize: 10 }} />
              <YAxis tick={{ fill: '#8A93A6', fontSize: 10 }} unit="kg" />
              <Tooltip content={<CustomTooltip />} />
              {['chest', 'back', 'shoulder', 'arm', 'leg', 'abs'].map(part => (
                <Bar key={part} dataKey={part} stackId="a" fill={PART_COLORS[part]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className={s.empty}>データなし</p>
        )}
        <div className={s.legend}>
          {Object.entries(PART_LABELS).map(([k, v]) => (
            <span key={k} className={s.legendItem}>
              <span className={s.legendDot} style={{ background: PART_COLORS[k] }} />
              {v}
            </span>
          ))}
        </div>
      </div>

      {/* 体重推移 */}
      <div className={s.card}>
        <p className={s.sectionTitle}>体重推移</p>
        {bodylogData.length ? (
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={bodylogData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E222B" />
              <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fill: '#8A93A6', fontSize: 10 }} />
              <YAxis tick={{ fill: '#8A93A6', fontSize: 10 }} unit="kg" />
              <Tooltip
                content={({ active, payload, label }) => (
                  active && payload?.length ? (
                    <div className={s.tooltip}>
                      <p className={s.tooltipLabel}>{label}</p>
                      {payload.map((p, i) => (
                        <p key={i} className="mono" style={{ color: p.color }}>
                          {p.name === 'weight' ? '体重' : '体脂肪'}: {p.value}
                        </p>
                      ))}
                    </div>
                  ) : null
                )}
              />
              <Line type="monotone" dataKey="weight" stroke="#C8F542" strokeWidth={2} dot={{ r: 3, fill: '#C8F542' }} name="weight" />
              {bodylogData.some(d => d.body_fat != null) && (
                <Line type="monotone" dataKey="body_fat" stroke="#F5A524" strokeWidth={2} strokeDasharray="4 2" dot={false} name="body_fat" />
              )}
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <p className={s.empty}>データなし — 設定から体重を記録できます</p>
        )}
      </div>
    </div>
  )
}
