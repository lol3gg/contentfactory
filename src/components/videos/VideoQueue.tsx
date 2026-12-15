import { useMemo } from 'react'
import { BRANDS } from '../../data/brands'
import { formatDuration } from '../../lib/format'
import { useFactory } from '../../store/FactoryContext'
import type { BrandId, VideoItem } from '../../types'
import { StatusStrip } from '../supervision/SupervisionPanels'
import { VideoCard } from './VideoCard'

const ORDER = { in_production: 0, in_review: 1, revision: 2, ready: 3, published: 4 }

const SHORT_STATUS: Record<VideoItem['status'], string> = {
  in_production: 'In produzione',
  in_review: 'In revisione',
  revision: 'Rifacimento',
  ready: 'Pronto',
  published: 'Pubblicato',
}

interface Props {
  brandId: BrandId
  onOpenArchive: (videoId: string) => void
}

export function VideoQueue({ brandId, onOpenArchive }: Props) {
  const { state } = useFactory()
  const brand = BRANDS[brandId]
  const { setSelectedVideoId } = useFactory()
  const selectedId = state.selectedVideoId

  const videos = useMemo(() => {
    const filtered = state.videos.filter((v) => v.brandId === brandId)
    return [...filtered].sort((a, b) => ORDER[a.status] - ORDER[b.status])
  }, [state.videos, brandId])

  const selected = videos.find((v) => v.id === selectedId) ?? videos[0]

  return (
    <section className="panel queue-panel">
      <div className="section-head queue-head">
        <h2>Coda video · {brand.name}</h2>
        <StatusStrip brandId={brandId} inline />
      </div>

      <div className="queue-strip" role="tablist" aria-label={`Video ${brand.name}`}>
        {videos.map((v) => (
          <button
            key={v.id}
            type="button"
            role="tab"
            aria-selected={selected?.id === v.id}
            className={`queue-pill${selected?.id === v.id ? ' active' : ''}`}
            style={{ ['--pill-accent' as string]: brand.accent }}
            onClick={() => setSelectedVideoId(v.id)}
            title={v.title}
          >
            <span className="project-dot" style={{ background: brand.accent }} />
            <span className="queue-pill-title">{v.title}</span>
            <span className="queue-pill-dur">{formatDuration(v.durationSec)}</span>
            <span className={`status-pill ${v.status}`}>{SHORT_STATUS[v.status]}</span>
          </button>
        ))}
      </div>

      <div className="queue-detail">
        {selected ? (
          <VideoCard key={selected.id} video={selected} onOpenArchive={onOpenArchive} />
        ) : (
          <div className="empty">Nessun video per il progetto {brand.name}.</div>
        )}
      </div>
    </section>
  )
}
