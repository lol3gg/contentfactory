import { AGENT_PROFILES } from '../../data/agents'
import { useFactory } from '../../store/FactoryContext'
import type { AgentId } from '../../types'
import { AgentAvatar } from './AgentAvatar'

const ORDER: AgentId[] = ['grok-master', 'beauty-agent', 'manny-agent', 'devology-agent']

/** Compact always-accessible agent strip on the ops view */
export function AgentRail() {
  const { state, setSelectedAgent, setActiveTab } = useFactory()

  return (
    <section className="panel pad agent-rail">
      <div className="section-head" style={{ padding: 0, marginBottom: 12 }}>
        <h2>Sala Agenti · live</h2>
        <button type="button" className="btn btn-ghost" onClick={() => setActiveTab('dashboard')}>
          Apri sala
        </button>
      </div>
      <div className="agent-rail-list">
        {ORDER.map((id) => {
          const profile = AGENT_PROFILES[id]
          const runtime = state.agents[id]
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSelectedAgent(id)}
              style={{
                display: 'grid',
                gridTemplateColumns: '56px 1fr',
                gap: 10,
                alignItems: 'center',
                textAlign: 'left',
                border: '1px solid var(--line)',
                borderRadius: 14,
                padding: '0.55rem 0.65rem',
                background: '#fff',
                ['--node-accent' as string]: profile.accent,
              }}
              className={`agent-node ${runtime.status}`}
            >
              <div className="avatar-wrap" style={{ width: 56, height: 56 }}>
                <span className="avatar-pulse" />
                <div style={{ transform: 'scale(0.52)', transformOrigin: 'top left' }}>
                  <AgentAvatar agentId={id} accent={profile.accent} status={runtime.status} />
                </div>
              </div>
              <div>
                <strong style={{ fontSize: '0.88rem' }}>{profile.name}</strong>
                <div className="tiny" style={{ color: profile.accent, fontWeight: 700, marginTop: 2 }}>
                  {profile.role}
                </div>
                <div className="tiny muted agent-rail-activity">
                  <span className={`status-dot ${runtime.status}`} />
                  {runtime.currentActivity}
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </section>
  )
}
