import type { BrandId, PlatformId } from '../../types'
import { useFactory } from '../../store/FactoryContext'

const LABEL: Record<PlatformId, string> = {
  instagram: 'Instagram',
  tiktok: 'TikTok',
  facebook: 'Facebook',
}

function profileUrl(platform: PlatformId, label: string): string | null {
  const raw = label.trim()
  if (!raw || /non connesso|demo|disconn/i.test(raw)) return null
  if (/^https?:\/\//i.test(raw)) return raw
  const handle = raw.replace(/^@/, '')
  if (platform === 'instagram') return `https://www.instagram.com/${handle.split(/\s+/)[0]}/`
  if (platform === 'tiktok') return `https://www.tiktok.com/@${handle.split(/\s+/)[0].replace(/^@/, '')}`
  const page = handle.trim()
  if (!page) return null
  if (page.includes(' ')) return `https://www.facebook.com/search/pages?q=${encodeURIComponent(page)}`
  return `https://www.facebook.com/${page}`
}

export function BrandSocialRow({ brandId }: { brandId: BrandId }) {
  const { state } = useFactory()
  const social = state.socialConnections[brandId]
  const links = (Object.keys(social) as PlatformId[])
    .map((platform) => ({ platform, href: profileUrl(platform, social[platform].accountLabel), label: social[platform].accountLabel }))
    .filter((item) => item.href)

  if (!links.length) return null

  return (
    <nav className="cf-social-row" aria-label="Profili social">
      {links.map((item) => (
        <a key={item.platform} className="cf-social-link" href={item.href!} target="_blank" rel="noreferrer">
          {LABEL[item.platform]}
        </a>
      ))}
    </nav>
  )
}
