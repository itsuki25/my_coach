import { useState } from 'react'
import HomeScreen from './components/HomeScreen'
import HistoryScreen from './components/HistoryScreen'
import ProgressScreen from './components/ProgressScreen'
import SettingsScreen from './components/SettingsScreen'
import TabBar from './components/TabBar'

export default function App() {
  const [tab, setTab] = useState('home')

  return (
    <div style={{ height: '100%', position: 'relative' }}>
      {tab === 'home'     && <HomeScreen />}
      {tab === 'history'  && <HistoryScreen />}
      {tab === 'progress' && <ProgressScreen />}
      {tab === 'settings' && <SettingsScreen />}
      <TabBar active={tab} onChange={setTab} />
    </div>
  )
}
