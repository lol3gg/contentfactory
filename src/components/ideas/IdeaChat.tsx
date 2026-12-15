import { useState, type FormEvent } from 'react'
import { Send } from 'lucide-react'
import { BRANDS } from '../../data/brands'
import { formatWhen } from '../../lib/format'
import { useFactory } from '../../store/FactoryContext'
import type { BrandId, IdeaVerdict } from '../../types'

interface Props {
  brandId?: BrandId
}

const VERDICT_UI: Record<IdeaVerdict, { label: string; cls: string }> = {
  'Buona idea': { label: 'Buona idea', cls: 'ok' },
  'Da rafforzare': { label: 'Da rafforzare', cls: 'mid' },
  Debole: { label: 'Scartare', cls: 'bad' },
}

export function IdeaChat({ brandId: brandIdProp }: Props) {
  const {
    state,
    submitIdea,
    commissionIdeaToGrok,
    setBrandView,
    setActiveTab,
    setActiveBrand,
    setSelectedAgent,
  } = useFactory()
  const brandId = brandIdProp ?? state.activeBrandId
  const brand = BRANDS[brandId]
  const messages = state.ideaChats[brandId] ?? []
  const [draft, setDraft] = useState('')

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!draft.trim()) return
    setSelectedAgent('grok-master')
    setActiveTab('agents')
    submitIdea(brandId, draft)
    setDraft('')
  }

  function putInProduction(messageId: string) {
    setSelectedAgent('grok-master')
    commissionIdeaToGrok(brandId, messageId)
  }

  function openQueue() {
    setActiveBrand(brandId)
    setActiveTab('brand')
    setBrandView('queue')
  }

  return (
    <section className="panel idea-chat handoff">
      <div className="section-head">
        <div>
          <h2>Invia idea / istruzione a Grok Bot</h2>
          <p className="tiny muted">
            Supervisione per {brand.name}: nessuna creazione video manuale dalla dashboard.
          </p>
        </div>
        <span className="demo-chip">Handoff Grok</span>
      </div>

      <ol className="handoff-steps">
        <li>1 · Invia a Grok</li>
        <li>2 · Valutazione Grok Bot</li>
        <li>3 · Metti in produzione</li>
      </ol>

      <div className="chat-messages idea-messages">
        {messages.length === 0 && (
          <p className="muted tiny">
            Scrivi un'idea o un'istruzione: Grok Bot la valuta prima della produzione.
          </p>
        )}
        {messages.map((m) => {
          const isCommissioned = !!m.commissioned
          return (
            <div key={m.id} className={'bubble ' + m.role}>
              {m.role === 'user' ? (
                <>
                  <span className="handoff-tag sent">Inviata a Grok</span>
                  <div>{m.content}</div>
                </>
              ) : m.evaluation ? (
                <>
                  <span className="handoff-tag eval">Valutazione Grok Bot</span>
                  <div className="idea-verdict">
                    <span className={'verdict-pill ' + VERDICT_UI[m.evaluation.verdict].cls}>
                      {VERDICT_UI[m.evaluation.verdict].label}
                    </span>
                  </div>
                  <div className="tiny">{m.evaluation.rationale}</div>
                  <div className="tiny" style={{ marginTop: 4 }}>
                    <strong>Hook 2s:</strong> "{m.evaluation.suggestedHook}"
                  </div>
                  {m.evaluation.verdict !== 'Debole' && !isCommissioned && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ marginTop: 8 }}
                      onClick={() => putInProduction(m.id)}
                    >
                      Metti in produzione
                    </button>
                  )}
                  {isCommissioned && (
                    <div style={{ marginTop: 8 }}>
                      <span className="grok-badge">Task in produzione da Grok Bot</span>{' '}
                      <button type="button" className="btn btn-ghost" onClick={openQueue}>
                        Vedi in coda
                      </button>
                    </div>
                  )}
                  {m.evaluation.verdict === 'Debole' && (
                    <div className="tiny muted" style={{ marginTop: 6 }}>
                      Riformula con un problema B2B misurabile.
                    </div>
                  )}
                </>
              ) : (
                m.content
              )}
              <span className="when">{formatWhen(m.at)}</span>
            </div>
          )
        })}
      </div>

      <form className="chat-compose" onSubmit={onSubmit}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={'Idea o istruzione per ' + brand.name + '…'}
          aria-label="Idea o istruzione per Grok Bot"
        />
        <button className="btn btn-primary" type="submit" disabled={!draft.trim()}>
          <Send size={14} /> Invia a Grok
        </button>
      </form>
      <p className="tiny muted" style={{ margin: '6px 0 0' }}>
        Valutazione locale [demo] fino al backend Grok Bot collegato.
      </p>
    </section>
  )
}