import { BRANDS } from '../../data/brands'
import { useFactory } from '../../store/FactoryContext'
import type { BrandView } from '../../types'
import { ArchiveAnalytics } from '../archive/ArchiveAnalytics'
import { IdeaChat } from '../ideas/IdeaChat'
import { VideoQueue } from '../videos/VideoQueue'
import { BrandPlatformHub } from './BrandPlatformHub'
import { BrandSettingsPanel } from './BrandSettingsPanel'

const VIEWS: { id: BrandView; label: string }[] = [
  { id: 'overview', label: 'Hub Brand' },
  { id: 'queue', label: 'Coda video' },
  { id: 'archive', label: 'Archivio & Analisi' },
  { id: 'settings', label: 'Parametri' },
]

export function BrandWorkspace() {
  const { state, setBrandView, setArchiveVideoId, setActiveTab } = useFactory()
  const brandId = state.activeBrandId
  const brand = BRANDS[brandId]

  function openArchive(videoId: string) {
    setArchiveVideoId(videoId)
    setBrandView('archive')
  }

  return (
    <div className="brand-workspace">
      <div className="brand-view-bar">
        <div className="view-toggle" role="tablist" aria-label={`Viste ${brand.name}`}>
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={state.brandView === v.id}
              className={state.brandView === v.id ? 'active' : ''}
              onClick={() => setBrandView(v.id)}
            >
              {v.label}
            </button>
          ))}
        </div>
        <div className="brand-view-actions">
          <span className="demo-chip">Supervisione · Brand → Piattaforma</span>
          <button type="button" className="btn btn-primary" onClick={() => setActiveTab('agents')}>
            Invia idea a Grok Bot
          </button>
        </div>
      </div>

      <div className="brand-content">
      {state.brandView === 'overview' && <BrandPlatformHub />}
      {state.brandView === 'queue' && (
        <div className="ops-grid">
          <VideoQueue brandId={brandId} onOpenArchive={openArchive} />
          <div className="stack-gap ops-rail">
            <IdeaChat brandId={brandId} />
          </div>
        </div>
      )}
      {state.brandView === 'archive' && <ArchiveAnalytics brandId={brandId} />}
      {state.brandView === 'settings' && <BrandSettingsPanel brandId={brandId} />}
      </div>
    </div>
  )
}
