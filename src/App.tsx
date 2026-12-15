import { useEffect } from 'react'
import { BrandPage } from './components/brand/BrandPage'
import { CopyStudio } from './components/copy/CopyStudio'
import { GlobalDashboard } from './components/dashboard/GlobalDashboard'
import { SystemStatusBar } from './components/dashboard/SystemStatusBar'
import { Sidebar } from './components/layout/Sidebar'
import { TopBar } from './components/layout/TopBar'
import { syncQueueWithVideos } from './lib/video-queue'
import { FactoryProvider, useFactory } from './store/FactoryContext'
import type { BrandId } from './types'

function isBrandTab(tab: string): tab is BrandId {
  return tab === 'beauty-suite' || tab === 'manny-flow' || tab === 'devology'
}

function QueueSync() {
  const { state } = useFactory()
  useEffect(() => {
    syncQueueWithVideos(state.videos)
  }, [state.videos])
  return null
}

function Shell() {
  const { state } = useFactory()
  const brandId = isBrandTab(state.activeTab) ? state.activeTab : null

  return (
    <div className="app-shell" data-brand={brandId ?? 'dashboard'}>
      <QueueSync />
      <Sidebar />
      <div className="main">
        <TopBar />
        <div className="cf-main-pad">
          <SystemStatusBar />
        </div>
        {state.activeTab === 'dashboard' && <GlobalDashboard />}
        {state.activeTab === 'copy' && <CopyStudio />}
        {brandId && <BrandPage brandId={brandId} />}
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
