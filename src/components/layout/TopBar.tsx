import { BRANDS } from '../../data/brands'
import { useFactory } from '../../store/FactoryContext'
import type { BrandId } from '../../types'

function pageTitle(activeTab: string): string {
  if (activeTab === 'dashboard') return 'Dashboard'
  if (activeTab === 'beauty-suite' || activeTab === 'manny-flow' || activeTab === 'devology') {
    return BRANDS[activeTab as BrandId].name
  }
  return 'Content Factory'
}

export function TopBar() {
  const { state } = useFactory()
  return (
    <header className="topbar cf-topbar-min">
      <h1>{pageTitle(state.activeTab)}</h1>
    </header>
  )
}