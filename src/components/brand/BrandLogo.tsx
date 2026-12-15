import { useState } from 'react'
import type { BrandConfig } from '../../types'

interface Props {
  brand: BrandConfig
  size?: number
}

/** Official logo when available; monogram fallback otherwise */
export function BrandLogo({ brand, size = 18 }: Props) {
  const [failed, setFailed] = useState(false)
  const src = failed ? brand.logoFallback : brand.logoSrc ?? brand.logoFallback

  if (!src) {
    return (
      <span
        className="brand-logo-fallback"
        style={{ width: size, height: size, background: brand.accent, color: brand.inkOnAccent }}
        aria-hidden
      >
        {brand.shortName.slice(0, 1)}
      </span>
    )
  }

  return (
    <img
      className="brand-logo-img"
      src={src}
      alt=""
      width={size}
      height={size}
      onError={() => setFailed(true)}
    />
  )
}
