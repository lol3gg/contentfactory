import { BRANDS } from '../../data/brands'
import { VIDEO_FORMAT_OPTIONS } from '../../data/video-formats'
import { useFactory } from '../../store/FactoryContext'
import type { BrandId } from '../../types'

export function BrandIdentityReadonly({ brandId }: { brandId: BrandId }) {
  const { state } = useFactory()
  const brand = BRANDS[brandId]
  const settings = state.brandSettings[brandId]
  const accent = settings?.accentOverride || brand.accent
  const logo = settings?.logoUrl || brand.logoSrc
  const font = settings?.fontFamily || 'DM Sans'
  const formats = VIDEO_FORMAT_OPTIONS.filter((format) => settings?.allowedFormats?.includes(format.id))

  return (
    <aside className="px-identity" style={{ ['--accent' as string]: accent, fontFamily: font }}>
      {logo ? <img src={logo} alt="" /> : <span className="px-identity-mark" style={{ background: accent }} />}
      <div>
        <strong>{brand.name}</strong>
        <p>
          {font} · <span className="px-swatch" style={{ background: accent }} /> {accent}
        </p>
        <p className="px-formats">{formats.map((format) => format.label).join(' · ') || 'Nessun formato selezionato'}</p>
      </div>
    </aside>
  )
}
