import { Copy, ExternalLink } from 'lucide-react'
import { formatWhen } from '../../lib/format'
import type { PlatformId, PlatformPublishState, PlatformStatus } from '../../types'
import { PUBLISH_LINKS } from '../../lib/publish-links'

const LABELS: Record<PlatformId, string> = {
  instagram: 'Instagram Reels',
  tiktok: 'TikTok',
  facebook: 'Facebook Reels',
}

const STATUS_OPTIONS: { value: PlatformStatus; label: string }[] = [
  { value: 'to_publish', label: 'Da pubblicare' },
  { value: 'scheduled', label: 'Programmato' },
  { value: 'published', label: 'Pubblicato' },
]

interface Props {
  platforms: Record<PlatformId, PlatformPublishState>
  onChange: (platform: PlatformId, status: PlatformStatus) => void
  compact?: boolean
}

export function PublishTracker({ platforms, onChange, compact }: Props) {
  async function copyCaption(text: string) {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // ignore
    }
  }

  return (
    <div className={`platform-grid${compact ? ' platform-compact' : ''}`}>
      {(Object.keys(LABELS) as PlatformId[]).map((id) => {
        const p = platforms[id]
        const link = PUBLISH_LINKS[id]
        return (
          <div key={id} className="platform-row">
            <div className="platform-row-main">
              <strong style={{ fontSize: '0.88rem' }}>{LABELS[id]}</strong>
              <div className="tiny muted">Aggiornato: {formatWhen(p.datetime)}</div>
              <div className="caption-box">{p.caption}</div>
            </div>
            <div className="platform-row-controls">
              <select
                value={p.status}
                onChange={(e) => onChange(id, e.target.value as PlatformStatus)}
                aria-label={`Stato ${LABELS[id]}`}
              >
                {STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <button type="button" className="btn btn-ghost" onClick={() => copyCaption(p.caption)}>
                <Copy size={14} /> Caption
              </button>
              {compact && link && (
                <a
                  className="btn btn-ghost platform-open"
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`Apri ${LABELS[id]} per pubblicare`}
                >
                  <ExternalLink size={14} /> Apri
                </a>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
