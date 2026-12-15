import { AGENT_PROFILES } from '../../data/agents'
import { formatWhen } from '../../lib/format'
import { useFactory } from '../../store/FactoryContext'
import type { AgentId } from '../../types'
import { AgentAvatar } from './AgentAvatar'
import { AgentChat } from './AgentChat'

/** Master on top row; three operational agents below, connected to Master */
const ORDER: AgentId[] = ['grok-master', 'beauty-agent', 'manny-agent', 'devology-agent']

export function AgentRoom() {
  const { state, setSelectedAgent } = useFactory()
  const master = ORDER[0]
  const ops = ORDER.slice(1)

  return (
    <section className="panel agent-room">
      <div className="section-head" style={{ padding: '0 0 0.75rem' }}>
        <div>
          <h2>Sala Agenti AI</h2>
          <p className="tiny muted" style={{ marginTop: 4 }}>
            Grok Bot Master dirige Beauty Suite, Manny Flow e Devology · clicca un agente per aprire la chat
          </p>
        </div>
        <span className="demo-chip">Dati dimostrativi</span>
      </div>

      <div className="agent-stage agent-stage-4">
        <svg className="agent-connections" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden>
          <path className="flow-line" d="M500 78 C500 130, 170 140, 170 210" stroke="#E91E78" />
          <path
            className="flow-line"
            d="M500 78 C500 130, 500 140, 500 210"
            stroke="#F37021"
            style={{ animationDelay: '0.3s' }}
          />
          <path
            className="flow-line"
            d="M500 78 C500 130, 830 140, 830 210"
            stroke="#e3342a"
            style={{ animationDelay: '0.6s' }}
          />
          <circle cx="500" cy="78" r="5" fill="#1F6FEB">
            <animate attributeName="r" values="4;7;4" dur="2s" repeatCount="indefinite" />
          </circle>
        </svg>

        <div className="agent-nodes agent-nodes-master">
          {(() => {
            const id = master
            const profile = AGENT_PROFILES[id]
            const runtime = state.agents[id]
            const selected = state.selectedAgentId === id
            return (
              <button
                key={id}
                type="button"
                className={`agent-node master ${runtime.status}${selected ? ' selected' : ''}`}
                style={{ ['--node-accent' as string]: profile.accent }}
                onClick={() => setSelectedAgent(id)}
              >
                <div className="avatar-wrap">
                  <span className="avatar-pulse" />
                  <AgentAvatar agentId={id} accent={profile.accent} status={runtime.status} />
                </div>
                <div className="agent-card-info">
                  <h3>{profile.name}</h3>
                  <div className="role">{profile.role}</div>
                  <div className="activity-live">
                    <span className={`status-dot ${runtime.status}`} />
                    {runtime.currentActivity}
                    <div className="tiny muted" style={{ marginTop: 4 }}>
                      Aggiornato {formatWhen(runtime.lastUpdate)}
                    </div>
                  </div>
                </div>
              </button>
            )
          })()}
        </div>

        <div className="agent-nodes agent-nodes-ops">
          {ops.map((id) => {
            const profile = AGENT_PROFILES[id]
            const runtime = state.agents[id]
            const selected = state.selectedAgentId === id
            return (
              <button
                key={id}
                type="button"
                className={`agent-node ${runtime.status}${selected ? ' selected' : ''}`}
                style={{ ['--node-accent' as string]: profile.accent }}
                onClick={() => setSelectedAgent(id)}
              >
                <div className="avatar-wrap">
                  <span className="avatar-pulse" />
                  <AgentAvatar agentId={id} accent={profile.accent} status={runtime.status} />
                </div>
                <div className="agent-card-info">
                  <h3>{profile.name}</h3>
                  <div className="role">{profile.role}</div>
                  <div className="activity-live">
                    <span className={`status-dot ${runtime.status}`} />
                    {runtime.currentActivity}
                    <div className="tiny muted" style={{ marginTop: 4 }}>
                      Aggiornato {formatWhen(runtime.lastUpdate)}
                    </div>
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      <AgentChat />
    </section>
  )
}
