import type { CSSProperties } from 'react'
import { BrandPage } from './components/brand/BrandPage'
import { GlobalDashboard } from './components/dashboard/GlobalDashboard'
import { SystemStatusBar } from './components/dashboard/SystemStatusBar'
import { Sidebar } from './components/layout/Sidebar'
import { TopBar } from './components/layout/TopBar'
import { BRANDS } from './data/brands'
import { FactoryProvider, useFactory } from './store/FactoryContext'
import type { BrandId } from './types'

function isBrandTab(tab: string): tab is BrandId {
  return tab === 'beauty-suite' || tab === 'manny-flow' || tab === 'devology'
}

function Shell() {
  const { state } = useFactory()
  const onBrand = isBrandTab(state.activeTab)
  const routeBrand: BrandId | null = onBrand ? (state.activeTab as BrandId) : null
  const brandId: BrandId = routeBrand ?? state.activeBrandId
  const brand = BRANDS[brandId]
  const settings = state.brandSettings[brandId]
  const accent = onBrand ? settings.accentOverride || brand.accent : '#64748b'

  const style = {
    ['--accent' as string]: accent,
    ['--accent-dark' as string]: brand.accentDark,
    ['--accent-soft' as string]: brand.accentSoft,
  } as CSSProperties

  return (
    <div
      className={`app-shell${onBrand && state.activeTab === 'devology' ? ' theme-devology' : ''}`}
      data-brand={routeBrand ?? 'dashboard'}
      style={style}
    >
      <Sidebar />
      <div className="main">
        <TopBar />
        <div className="cf-main-pad">
          <SystemStatusBar />
        </div>
        {state.activeTab === 'dashboard' && <GlobalDashboard />}
        {routeBrand && <BrandPage brandId={routeBrand} />}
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