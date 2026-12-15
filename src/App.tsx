import type { CSSProperties } from 'react'
import { SalaAgenti } from './components/agents/SalaAgenti'
import { BrandWorkspace } from './components/brand/BrandWorkspace'
import { Sidebar } from './components/layout/Sidebar'
import { TopBar } from './components/layout/TopBar'
import { MessengerAgent } from './components/messenger/MessengerAgent'
import { OutreachModule } from './components/outreach/OutreachModule'
import { PersonalProfile } from './components/personal/PersonalProfile'
import { ConnectionsPanel } from './components/connections/ConnectionsPanel'
import { CreativeSettings } from './components/settings/CreativeSettings'
import { BRANDS } from './data/brands'
import { FactoryProvider, useFactory } from './store/FactoryContext'

function Shell() {
  const { state } = useFactory()
  const brand = BRANDS[state.activeBrandId]
  const isPersonal = state.activeTab === 'personal'

  const style = {
    ['--accent' as string]: isPersonal ? '#1F6FEB' : brand.accent,
    ['--accent-dark' as string]: isPersonal ? '#1554c0' : brand.accentDark,
    ['--accent-soft' as string]: isPersonal ? 'rgba(31,111,235,0.12)' : brand.accentSoft,
  } as CSSProperties

  return (
    <div
      className={`app-shell${!isPersonal && state.activeBrandId === 'devology' ? ' theme-devology' : ''}${
        isPersonal ? ' theme-personal' : ''
      }`}
      data-brand={isPersonal ? 'personal' : state.activeBrandId}
      style={style}
    >
      <Sidebar />
      <div className="main">
        <TopBar />
        {state.activeTab === 'brand' && <BrandWorkspace />}
        {state.activeTab === 'personal' && <PersonalProfile />}
        {state.activeTab === 'agents' && <SalaAgenti />}
        {state.activeTab === 'messenger' && <MessengerAgent />}
        {state.activeTab === 'outreach' && <OutreachModule />}
        {state.activeTab === 'rules' && <CreativeSettings />}
        {state.activeTab === 'connections' && <ConnectionsPanel />}
      </div>
    </div>
  )
}

export default function App() {
  return (
    <FactoryProvider>
      <Shell />
    </FactoryProvider>
  )
}
