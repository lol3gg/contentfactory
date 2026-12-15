import { Clapperboard, LayoutDashboard, UserRound } from 'lucide-react'
import { BRANDS } from '../../data/brands'
import { useFactory } from '../../store/FactoryContext'
import type { AppTab, BrandId } from '../../types'

const BRANDS_NAV: { id: BrandId; label: string }[] = [
  { id: 'beauty-suite', label: 'Beauty Suite' },
  { id: 'manny-flow', label: 'Manny Flow' },
  { id: 'devology', label: 'Devology' },
]

export function Sidebar() {
  const { state, setActiveTab } = useFactory()

  const item = (id: AppTab, label: string, mark?: string) => {
    const active = state.activeTab === id
    return (
      <button key={id} type="button" className={`nav-btn${active ? ' active' : ''}`} onClick={() => setActiveTab(id)}>
        {mark ? (
          <img className="nav-logo-mark" src={mark} alt="" />
        ) : id === 'dashboard' ? (
          <LayoutDashboard size={18} strokeWidth={2} />
        ) : id === 'copy' ? (
          <UserRound size={18} strokeWidth={2} />
        ) : (
          <Clapperboard size={18} strokeWidth={2} />
        )}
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
        {BRANDS_NAV.map((b) => item(b.id, b.label, BRANDS[b.id].logoMark))}
        {item('copy', 'Copy')}
      </nav>
    </aside>
  )
}
