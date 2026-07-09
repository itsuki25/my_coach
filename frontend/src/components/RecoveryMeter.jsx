import { useEffect, useState } from 'react'
import { api } from '../api'
import s from './RecoveryMeter.module.css'

export default function RecoveryMeter() {
  const [data, setData] = useState(null)

  useEffect(() => {
    api.getRecovery().then(setData).catch(console.error)
  }, [])

  if (!data) return null

  return (
    <div className={s.grid}>
      {data.parts.map(p => (
        <div key={p.part} className={`${s.part} ${s[p.status]}`}>
          <span className={s.label}>{p.label}</span>
          <span className={s.dot} />
        </div>
      ))}
    </div>
  )
}
