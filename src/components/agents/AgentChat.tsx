import { useEffect, useRef, useState, type FormEvent } from 'react'
import { AGENT_PROFILES } from '../../data/agents'
import { formatWhen } from '../../lib/format'
import { useFactory } from '../../store/FactoryContext'
import type { AgentId } from '../../types'

const ORDER: AgentId[] = ['grok-master', 'beauty-agent', 'manny-agent', 'devology-agent']

export function AgentChat() {
  const { state, setSelectedAgent, sendMessage } = useFactory()
  const agentId = state.selectedAgentId
  const runtime = state.agents[agentId]
  const profile = AGENT_PROFILES[agentId]
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [runtime.messages.length, agentId])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!draft.trim() || sending) return
    const text = draft
    setDraft('')
    setSending(true)
    await sendMessage(agentId, text)
    setSending(false)
  }

  return (
    <div className="chat-panel">
      <div className="chat-tabs" role="tablist" aria-label="Chat agenti">
        {ORDER.map((id) => {
          const p = AGENT_PROFILES[id]
          const active = id === agentId
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`chat-tab${active ? ' active' : ''}`}
              onClick={() => setSelectedAgent(id)}
            >
              {p.name}
            </button>
          )
        })}
      </div>

      <div className="chat-messages" role="log" aria-live="polite">
        <p className="tiny muted" style={{ marginBottom: '0.35rem' }}>
          Chat con <strong>{profile.name}</strong> · risposte simulate [demo] · per le idee video usa Chat Idee sotto
        </p>
        {runtime.messages.map((m) => (
          <div key={m.id} className={`bubble ${m.role}`}>
            {m.content}
            <span className="when">{formatWhen(m.at)}</span>
          </div>
        ))}
        {runtime.status === 'thinking' && (
          <div className="bubble agent">
            <span className="status-dot thinking" />
            Sta pensando…
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form className="chat-compose" onSubmit={onSubmit}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={`Scrivi a ${profile.name}…`}
          aria-label={`Messaggio per ${profile.name}`}
          disabled={sending}
        />
        <button className="btn btn-primary" type="submit" disabled={sending || !draft.trim()}>
          Invia
        </button>
      </form>
    </div>
  )
}
