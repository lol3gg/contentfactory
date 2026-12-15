import { useState } from 'react'
import { useFactory } from '../../store/FactoryContext'
import type { BrandId, PlatformId } from '../../types'

const LABELS: Record<PlatformId, string> = {
  instagram: 'Instagram · In arrivo · Non connesso',
  tiktok: 'TikTok · @beautysuite01 · Connesso',
  facebook: 'Facebook · In arrivo · Non connesso',
}

interface Props {
  brandId: BrandId
  onSync: () => void
  syncMsg: string
}

export function SocialConnections({ brandId, onSync, syncMsg }: Props) {
  const { state, autoPublishVideo, brandVideos } = useFactory()
  const conns = state.socialConnections[brandId]
  const [pubMsg, setPubMsg] = useState('')
  const ready = brandVideos.find((v) => v.status === 'ready')

  async function publishReady() {
    if (!ready) {
      setPubMsg('Nessun video approvato in coda.')
      return
    }
    const msg = await autoPublishVideo(ready.id)
    setPubMsg(msg)
  }

  return (
    <section className="panel pad">
      <div className="section-head" style={{ padding: 0, marginBottom: 10 }}>
        <h3>Canali social</h3>
        <span className="demo-chip">Gestiti da Grok Bot</span>
      </div>
      <p className="tiny muted" style={{ marginBottom: 12, lineHeight: 1.45 }}>
        Pubblicazione negli orari migliori + lettura stats. Nessuna chiave API da inserire: TikTok usa la sessione già
        autenticata; Instagram e Facebook arrivano con collegamento in 1 clic.
      </p>
      <div className="social-conn-grid">
        {(Object.keys(LABELS) as PlatformId[]).map((p) => {
          const c = conns[p]
          return (
            <div key={p} className="social-conn-card">
              <strong>{LABELS[p]}</strong>
              <span className={'status-pill ' + (p === 'tiktok' ? 'ready' : 'revision')}>
                {p === 'tiktok' ? 'Connesso' : 'Non connesso'}
              </span>
              <div className="tiny muted">{c.accountLabel}</div>
              <div className="actions-row">
                {p === 'tiktok' ? (
                  <span className="tiny muted">Sessione browser già autenticata · nessuna chiave richiesta</span>
                ) : (
                  <button type="button" className="btn btn-ghost" disabled aria-disabled="true">
                    In arrivo
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
      <div className="actions-row" style={{ marginTop: 12 }}>
        <button type="button" className="btn btn-primary" onClick={publishReady}>
          Pubblica automatica (primo approvato)
        </button>
        <button type="button" className="btn btn-ghost" onClick={onSync}>
          Sincronizza stats
        </button>
      </div>
      {(pubMsg || syncMsg) && (
        <p className="tiny muted" style={{ marginTop: 8 }}>
          {pubMsg || syncMsg}
        </p>
      )}
    </section>
  )
}
