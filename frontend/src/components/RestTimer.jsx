import { useEffect, useRef, useState } from 'react'
import s from './RestTimer.module.css'

export default function RestTimer({ seconds, onDone }) {
  const [remaining, setRemaining] = useState(seconds)
  const ref = useRef(null)

  useEffect(() => {
    setRemaining(seconds)
    clearInterval(ref.current)
    ref.current = setInterval(() => {
      setRemaining(r => {
        if (r <= 1) {
          clearInterval(ref.current)
          if (navigator.vibrate) navigator.vibrate([200, 100, 200])
          onDone?.()
          return 0
        }
        return r - 1
      })
    }, 1000)
    return () => clearInterval(ref.current)
  }, [seconds])

  const pct = (remaining / seconds) * 100
  const pulse = remaining <= 10 && remaining > 0

  return (
    <div className={`${s.bar} ${pulse ? s.pulse : ''}`}>
      <div className={s.fill} style={{ width: `${pct}%` }} />
      <span className={`${s.label} mono`}>{remaining}s</span>
    </div>
  )
}
