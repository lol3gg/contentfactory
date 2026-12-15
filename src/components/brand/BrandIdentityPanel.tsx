import { BRANDS } from '../../data/brands'
import { BEAUTY_LOGO_FULL } from '../../data/beauty-colors'
import { VIDEO_FORMAT_OPTIONS } from '../../data/video-formats'
import type { BrandId, VideoFormatId } from '../../types'
import { useFactory } from '../../store/FactoryContext'

const FONTS = ['DM Sans', 'Syne', 'Georgia', 'system-ui']

function fontOptions(current: string): string[] {
  return FONTS.includes(current) ? FONTS : [current, ...FONTS]
}

export function BrandIdentityPanel({ brandId }: { brandId: BrandId }) {
  const { state, updateBrandSettings } = useFactory()
  const brand = BRANDS[brandId]
  const settings = state.brandSettings[brandId]
  const accent = settings.accentOverride || brand.accent
  const logo = settings.logoUrl || brand.logoSrc || (brandId === 'beauty-suite' ? BEAUTY_LOGO_FULL : '')

  function toggleFormat(id: VideoFormatId) {
    const has = settings.allowedFormats.includes(id)
    const allowedFormats = has ? settings.allowedFormats.filter((f) => f !== id) : [...settings.allowedFormats, id]
    const videoFormat = allowedFormats.includes(settings.videoFormat) ? settings.videoFormat : allowedFormats[0] ?? settings.videoFormat
    updateBrandSettings(brandId, { allowedFormats, videoFormat })
  }

  return (
    <section className="panel cf-card cf-brand-card-accent" style={{ ['--accent' as string]: accent }}>
      <h2>Brand</h2>
      {logo ? <img className="cf-logo-full" src={logo} alt={brand.name} /> : null}
      <div className="cf-identity-fields">
        <label className="cf-field">
          <span>Colore</span>
          <input type="color" value={accent} onChange={(e) => updateBrandSettings(brandId, { accentOverride: e.target.value })} />
        </label>
        <label className="cf-field">
          <span>Font</span>
          <select value={settings.fontFamily ?? 'DM Sans'} onChange={(e) => updateBrandSettings(brandId, { fontFamily: e.target.value })}>
            {fontOptions(settings.fontFamily ?? 'DM Sans').map((font) => (
              <option key={font} value={font}>
                {font}
              </option>
            ))}
          </select>
        </label>
        <label className="cf-field">
          <span>Logo</span>
          <input
            type="url"
            placeholder="URL del logo"
            value={settings.logoUrl ?? ''}
            onChange={(e) => updateBrandSettings(brandId, { logoUrl: e.target.value })}
          />
        </label>
      </div>

      <h3>Formati</h3>
      <div className="cf-format-grid" role="group" aria-label="Formati video consentiti">
        {VIDEO_FORMAT_OPTIONS.map((format) => {
          const on = settings.allowedFormats.includes(format.id)
          return (
            <button
              key={format.id}
              type="button"
              aria-pressed={on}
              className={`cf-format-btn${on ? ' active' : ''}`}
              onClick={() => toggleFormat(format.id)}
            >
              {format.label}
            </button>
          )
        })}
      </div>
    </section>
  )
}
