import { useFactory } from '../../store/FactoryContext'
import type { BrandId } from '../../types'

const TITLES: Record<'dashboard' | 'copy' | BrandId, string> = {
  dashboard: 'Dashboard',
  copy: 'Copy',
  'beauty-suite': 'Beauty Suite',
  'manny-flow': 'Manny Flow',
  devology: 'Devology',
}

export function TopBar() {
  const { state } = useFactory()
  const title = state.activeTab in TITLES ? TITLES[state.activeTab as keyof typeof TITLES] : 'Content Factory'
  return (
    <header className="topbar cf-topbar-min">
      <div>
        <h1>{title}</h1>
        <p className="tiny muted cf-build-id">Build {typeof __CF_BUILD_ID__ !== 'undefined' ? __CF_BUILD_ID__ : '…'}</p>
      </div>
    </header>
  )
}
