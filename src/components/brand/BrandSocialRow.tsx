import { Globe } from 'lucide-react'
import type { BrandId, PlatformId } from '../../types'
import { useFactory } from '../../store/FactoryContext'

export function BrandSocialRow({ brandId }: { brandId: BrandId }) {
  const { state } = useFactory()
  const social = state.socialConnections[brandId]

  return (
    <div className="cf-social-row" aria-label="Profili social">
      {(Object.keys(social) as PlatformId[]).map((platform) => {
        const conn = social[platform]
        return (
          <span key={platform} className="cf-social-pill" title={conn.accountLabel}>
            <Globe size={14} aria-hidden />
            <span>{conn.accountLabel}</span>
          </span>
        )
      })}
    </div>
  )
}