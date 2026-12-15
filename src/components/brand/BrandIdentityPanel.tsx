import { BRANDS } from '../../data/brands'
import { VIDEO_FORMAT_OPTIONS } from '../../data/video-formats'
import type { BrandId, VideoFormatId } from '../../types'
import { BrandLogo } from './BrandLogo'
import { useFactory } from '../../store/FactoryContext'

export function BrandIdentityPanel({ brandId }: { brandId: BrandId }) {
  const { state, updateBrandSettings } = useFactory()
  const brand = BRANDS[brandId]
  const settings = state.brandSettings[brandId]
  const accent = settings.accentOverride || brand.accent

  const setFormat = (videoFormat: VideoFormatId) => {
    if (!settings.allowedFormats.includes(videoFormat)) return
    updateBrandSettings(brandId, { videoFormat })
  }

  return (
    <section className="panel pad cf-brand-settings" style={{ ['--accent' as string]: accent }}>
      <h3>Brand</h3>
      <p className="muted tiny">Logo, colori e formati consentiti per questo brand.</p>

      <div className="cf-identity-row">
        <BrandLogo brand={brand} size={48} />
        <div className="cf-identity-fields">
          <label className="cf-field">
            <span>Colore accento</span>
            <input
              type="color"
              value={accent}
              onChange={(e) => updateBrandSettings(brandId, { accentOverride: e.target.value })}
            />
          </label>
          <label className="cf-field">
            <span>Font</span>
            <input
              type="text"
              value={settings.fontFamily ?? 'DM Sans'}
              onChange={(e) => updateBrandSettings(brandId, { fontFamily: e.target.value })}
            />
          </label>
          <label className="cf-field">
            <span>Logo URL</span>
            <input
              type="url"
              placeholder="https://..."
              value={settings.logoUrl ?? ''}
              onChange={(e) => updateBrandSettings(brandId, { logoUrl: e.target.value })}
            />
          </label>
        </div>
      </div>

      <h4>Formati video</h4>
      <div className="cf-format-grid">
        {VIDEO_FORMAT_OPTIONS.filter((f) => settings.allowedFormats.includes(f.id)).map((f) => (
          <button
            key={f.id}
            type="button"
            className={`cf-format-btn${settings.videoFormat === f.id ? ' active' : ''}`}
            onClick={() => setFormat(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>
    </section>
  )
}