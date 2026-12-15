import { Clapperboard, LayoutDashboard } from 'lucide-react'
import { BRANDS } from '../../data/brands'
import { useFactory } from '../../store/FactoryContext'
import type { AppTab, BrandId } from '../../types'

const BRANDS_NAV: { id: BrandId; label: string }[] = [
  { id: 'beauty-suite', label: BRANDS['beauty-suite'].shortName },
  { id: 'manny-flow', label: BRANDS['manny-flow'].shortName },
  { id: 'devology', label: BRANDS.devology.shortName },
]

export function Sidebar() {
  const { state, setActiveTab } = useFactory()

  const navBtn = (id: AppTab, label: string, Icon: typeof LayoutDashboard) => {
    const active = state.activeTab === id
    return (
      <button key={id} type="button" className={`nav-btn${active ? ' active' : ''}`} onClick={() => setActiveTab(id)}>
        <Icon size={18} strokeWidth={2} />
        {label}
      </button>
    )
  }

  return (
    <aside className="sidebar cf-sidebar-min">
      <div className="brand-mark">
        <div className="brand-mark-orb" aria-hidden />
        <div>
          <strong>Content Factory</strong>
        </div>
      </div>
      <nav className="nav-list" aria-label="Navigazione">
        {navBtn('dashboard', 'Dashboard', LayoutDashboard)}
        {BRANDS_NAV.map((b) => navBtn(b.id, b.label, Clapperboard))}
      </nav>
      <div className="sidebar-foot">
        <p className="tiny muted">Approvazioni su Telegram · sync Firebase</p>
      </div>
    </aside>
  )
}