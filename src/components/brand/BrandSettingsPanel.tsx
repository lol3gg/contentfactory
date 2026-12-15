import { BRANDS, CREATIVE_RULES } from '../../data/brands'
import { isBrandPaused, loopLabel, PAUSED_LABEL } from '../../data/loop-scope'
import { useFactory } from '../../store/FactoryContext'
import type { BrandId, PlatformId } from '../../types'
import { ConnectionsPanel } from '../connections/ConnectionsPanel'
import { BestTimesPanel } from '../social/BestTimesPanel'

interface Props {
  brandId: BrandId
}

const CHANNELS: { id: PlatformId; label: string }[] = [
  { id: 'instagram', label: 'Instagram Reels' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'facebook', label: 'Facebook Reels' },
]

export function BrandSettingsPanel({ brandId }: Props) {
  const { state, updateBrandSettings, resetDemo } = useFactory()
  const brand = BRANDS[brandId]
  const s = state.brandSettings[brandId]

  return (
    <div className="stack-gap">
      <section className="panel pad">
        <h2 style={{ marginBottom: 6 }}>Parametri & Vincoli supervisionati · {brand.name}</h2>
        <p className="muted" style={{ fontSize: '0.9rem' }}>
          Parametri e vincoli entro cui Grok Bot produce e pubblica. Salvati in localStorage per questo brand. La creazione dei video avviene solo via chat con Grok Bot.
        </p>

        <p className="tiny muted" style={{ marginTop: 6 }}>
          Stato loop: <strong>{isBrandPaused(s) ? PAUSED_LABEL : loopLabel(brandId, s)}</strong>
          {isBrandPaused(s) ? ' · per riattivare imposta il vincolo a 1 o 2 e scegli i canali.' : ''}
        </p>
        <div className="settings-form">
          <label>
            Vincolo: video massimi al giorno (0 = in pausa, 1–2)
            <input type="number" min={0} max={2} value={s.dailyTarget} onChange={(e) => updateBrandSettings(brandId, { dailyTarget: Number(e.target.value) })} />
          </label>
          <label>
            Note target / audience
            <textarea rows={2} value={s.targetNotes} onChange={(e) => updateBrandSettings(brandId, { targetNotes: e.target.value })} />
          </label>
          <label>
            Tono di voce
            <textarea rows={2} value={s.toneNotes} onChange={(e) => updateBrandSettings(brandId, { toneNotes: e.target.value })} />
          </label>
          <label>
            Finestre orarie preferite
            <input value={s.preferredWindows} onChange={(e) => updateBrandSettings(brandId, { preferredWindows: e.target.value })} />
          </label>

          <fieldset className="channel-prefs">
            <legend>Canali autorizzati</legend>
            {CHANNELS.map((c) => (
              <label key={c.id} className="check-inline">
                <input
                  type="checkbox"
                  checked={s.channelPrefs[c.id]}
                  onChange={(e) => updateBrandSettings(brandId, { channelPrefs: { ...s.channelPrefs, [c.id]: e.target.checked } })}
                />
                {c.label}
              </label>
            ))}
          </fieldset>

          <label className="check-inline">
            <input type="checkbox" checked={s.autoPublishAtBestTime} onChange={(e) => updateBrandSettings(brandId, { autoPublishAtBestTime: e.target.checked })} />
            Pubblicazione automatica negli orari migliori (dopo il Sì di Nicola)
          </label>
        </div>
      </section>

      <section className="panel pad">
        <h3>Specifiche creative bloccate</h3>
        <p className="tiny muted" style={{ marginBottom: 10 }}>Non modificabili — lead-in 0,5s, 2D editorial infographics @italian.paradox, nessun badge handle in alto a sinistra.</p>
        <ul className="locked-rules">
          {CREATIVE_RULES.map((r) => (
            <li key={r.key}>
              <strong>{r.title}</strong>
              <span>{r.detail}</span>
            </li>
          ))}
        </ul>
      </section>

      <BestTimesPanel brandId={brandId} />

      <ConnectionsPanel />

      <section className="panel pad">
        <button type="button" className="btn btn-ghost" onClick={resetDemo}>
          Reset dati dimostrativi
        </button>
      </section>
    </div>
  )
}
