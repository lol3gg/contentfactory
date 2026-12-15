import { Bot, Clapperboard, MessageCircle, Plug, ShieldCheck, UserRound } from 'lucide-react'
import { useFactory } from '../../store/FactoryContext'
import type { AppTab } from '../../types'

const NAV: { id: AppTab; label: string; icon: typeof Bot; future?: boolean }[] = [
  { id: 'agents', label: 'Sala Agenti', icon: Bot },
  { id: 'brand', label: 'Supervisione Brand', icon: Clapperboard },
  { id: 'messenger', label: 'Telegram conferma', icon: MessageCircle },
  { id: 'connections', label: 'Collegamenti', icon: Plug },
  { id: 'personal', label: 'Profilo Personale', icon: UserRound },
  { id: 'rules', label: 'Regole creative', icon: ShieldCheck },
]

export function Sidebar() {
  const { state, setActiveTab } = useFactory()

  return (
    <aside className="sidebar">
      <div className="brand-mark">
        <div className="brand-mark-orb" aria-hidden />
        <div>
          <strong>Content Factory</strong>
          <span>Devology System</span>
        </div>
      </div>

      <nav className="nav-list" aria-label="Navigazione principale">
        {NAV.map((item) => {
          const Icon = item.icon
          const active = state.activeTab === item.id
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-btn${active ? ' active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              <Icon size={18} strokeWidth={2} />
              {item.label}
              {item.future && <span className="badge-future">Futuro</span>}
            </button>
          )
        })}
      </nav>

      <div className="sidebar-foot">
        <p>
          Grok Bot produce e pubblica · tu approvi su Telegram (Sì / No)
        </p>
      </div>
    </aside>
  )
}
