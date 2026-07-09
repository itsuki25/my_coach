import s from './TabBar.module.css'

const TABS = [
  { id: 'home', label: 'ホーム', icon: '⊞' },
  { id: 'history', label: '履歴', icon: '📅' },
  { id: 'progress', label: '進捗', icon: '📈' },
  { id: 'settings', label: '設定', icon: '⚙' },
]

export default function TabBar({ active, onChange }) {
  return (
    <nav className={s.bar}>
      {TABS.map(t => (
        <button
          key={t.id}
          className={`${s.tab} ${active === t.id ? s.active : ''}`}
          onClick={() => onChange(t.id)}
        >
          <span className={s.icon}>{t.icon}</span>
          <span className={s.label}>{t.label}</span>
        </button>
      ))}
    </nav>
  )
}
