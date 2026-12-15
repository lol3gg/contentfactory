import { LayoutDashboard, UserRound } from 'lucide-react'
import { BRANDS } from '../../data/brands'
import { useFactory } from '../../store/FactoryContext'
import type { AppTab, BrandId } from '../../types'

const BRANDS_NAV: { id: BrandId; label: string }[] = [
  { id: 'beauty-suite', label: 'Beauty Suite' },
  { id: 'manny-flow', label: 'Manny Flow' },
  { id: 'devology', label: 'Devology' },
]

function isBrandTab(tab: AppTab): tab is BrandId {
  return tab === 'beauty-suite' || tab === 'manny-flow' || tab === 'devology'
}

function brandLogoMark(id: BrandId): string | undefined {
  const brand = BRANDS[id]
  return brand.logoMark ?? brand.logoFallback ?? brand.logoSrc
}

export function Sidebar() {
  const { state, setActiveTab } = useFactory()

  const navActive = (id: AppTab): boolean => {
    if (state.activeTab === id) return true
    if (isBrandTab(id) && isBrandTab(state.activeTab) && state.activeBrandId === id) return true
    return false
  }

  const item = (id: AppTab, label: string, mark?: string) => {
    const active = navActive(id)
    return (
      <button key={id} type="button" className={`nav-btn${active ? ' active' : ''}`} onClick={() => setActiveTab(id)}>
        {mark ? (
          <img className="nav-logo-mark" src={mark} alt="" />
        ) : id === 'dashboard' ? (
          <LayoutDashboard size={18} strokeWidth={2} />
        ) : id === 'copy' ? (
          <UserRound size={18} strokeWidth={2} />
        ) : null}
        {label}
      </button>
    )
  }

  return (
    <aside className="sidebar cf-sidebar-min">
      <div className="brand-mark">
        <div>
          <strong>Content Factory</strong>
        </div>
      </div>
      <nav className="nav-list" aria-label="Navigazione">
        {item('dashboard', 'Dashboard')}
        {BRANDS_NAV.map((b) => item(b.id, b.label, brandLogoMark(b.id)))}
        {item('copy', 'Copy')}
      </nav>
    </aside>
  )
}