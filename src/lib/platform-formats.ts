import type { PlatformId, VideoItem } from '../types'
import { buildTikTokPackage, VALUE_PROP } from './tiktok-package'

/**
 * Per-Platform Format Research & Multi-Platform Preparation.
 * Specifiche best-practice per piattaforma con data di ultima verifica e helper di refresh.
 * Master di anteprima Telegram: sempre TikTok 9:16 (1080×1920).
 */
export interface FormatSpec {
  name: string
  ratio: '9:16' | '4:5' | '1:1' | '16:9'
  width: number
  height: number
  primary: boolean
}

export interface PlatformFormatProfile {
  platform: PlatformId
  label: string
  formats: FormatSpec[]
  renderPlan: 'as-is' | 'remotion-rerender' | 'smart-crop'
  renderNote: string
  coverStyle: string
  captionStyle: string
  hashtagRule: string
  lastVerifiedAt: string
  source: string
}

export const MASTER_PREVIEW = { platform: 'tiktok' as PlatformId, ratio: '9:16', width: 1080, height: 1920 }

const VERIFIED = '2026-12-13'

let PROFILES: Record<PlatformId, PlatformFormatProfile> = {
  tiktok: {
    platform: 'tiktok',
    label: 'TikTok',
    formats: [{ name: 'Verticale', ratio: '9:16', width: 1080, height: 1920, primary: true }],
    renderPlan: 'as-is',
    renderNote: 'Master 9:16 pubblicato così com’è, nessun re-render.',
    coverStyle: 'Cover 9:16 Beauty Suite (frame forte, titolo grande, logo mark in basso a destra).',
    captionStyle: 'Hook breve + proposta di valore + CTA.',
    hashtagRule: '7 hashtag B2B italiani + extra specifici del video.',
    lastVerifiedAt: VERIFIED,
    source: 'Specifiche TikTok note + verifica interna',
  },
  instagram: {
    platform: 'instagram',
    label: 'Instagram',
    formats: [
      { name: 'Reels', ratio: '9:16', width: 1080, height: 1920, primary: true },
      { name: 'Feed', ratio: '4:5', width: 1080, height: 1350, primary: false },
      { name: 'Feed quadrato', ratio: '1:1', width: 1080, height: 1080, primary: false },
    ],
    renderPlan: 'smart-crop',
    renderNote: 'Reels usa il master 9:16; Feed 4:5 / 1:1 con re-render Remotion o smart-crop centrato sul soggetto.',
    coverStyle: 'Cover Reels con titolo più corto, area centrale sicura per la griglia profilo (4:5 / 1:1).',
    captionStyle: 'Storytelling più lungo + CTA ai salvataggi ("Salva il post").',
    hashtagRule: 'Massimo 5 hashtag mirati.',
    lastVerifiedAt: VERIFIED,
    source: 'Specifiche Instagram note + verifica interna',
  },
  facebook: {
    platform: 'facebook',
    label: 'Facebook',
    formats: [
      { name: 'Reels', ratio: '9:16', width: 1080, height: 1920, primary: true },
      { name: 'Video orizzontale', ratio: '16:9', width: 1920, height: 1080, primary: false },
      { name: 'Quadrato', ratio: '1:1', width: 1080, height: 1080, primary: false },
    ],
    renderPlan: 'remotion-rerender',
    renderNote: 'Reels 9:16 dal master; 16:9 / 1:1 con re-render Remotion (sfondo sfocato + video centrato) o smart-crop.',
    coverStyle: 'Cover adattata al formato scelto, titolo leggibile anche in miniatura.',
    captionStyle: 'Tono conversazionale B2B rivolto ai titolari di centri estetici.',
    hashtagRule: '2–3 hashtag ampi.',
    lastVerifiedAt: VERIFIED,
    source: 'Specifiche Facebook note + verifica interna',
  },
}

export function getPlatformFormats(): Record<PlatformId, PlatformFormatProfile> {
  return PROFILES
}

/** Etichetta compatta per badge/tooltip nel selettore piattaforme. */
export function formatBadge(platform: PlatformId): string {
  const p = PROFILES[platform]
  return p.label.slice(0, 2).toUpperCase() + ': ' + p.formats.map((f) => f.name.replace('Verticale', '').replace('Video orizzontale', '').trim() + ' ' + f.ratio).join(' / ').replace(/\s+/g, ' ').trim()
}

/**
 * Refresh/check delle specifiche. Oggi rilegge il registro locale e aggiorna lastVerifiedAt;
 * un controllo online delle linee guida ufficiali può essere collegato qui in futuro.
 */
export async function refreshPlatformFormats(): Promise<{ checkedAt: string; profiles: Record<PlatformId, PlatformFormatProfile>; changed: boolean }> {
  const checkedAt = new Date().toISOString().slice(0, 10)
  PROFILES = Object.fromEntries(
    (Object.keys(PROFILES) as PlatformId[]).map((k) => [k, { ...PROFILES[k], lastVerifiedAt: checkedAt }]),
  ) as Record<PlatformId, PlatformFormatProfile>
  return { checkedAt, profiles: PROFILES, changed: false }
}

export interface PlatformPreparation {
  platform: PlatformId
  format: FormatSpec
  renderPlan: PlatformFormatProfile['renderPlan']
  renderNote: string
  coverStyle: string
  caption: string
  hashtags: string[]
}

/** Prepara formato, piano render/crop, cover, caption e hashtag per ogni piattaforma scelta. */
export function preparePlatforms(video: VideoItem, platforms: PlatformId[]): PlatformPreparation[] {
  const tt = buildTikTokPackage(video)
  return platforms.map((platform) => {
    const p = PROFILES[platform]
    const format = p.formats.find((f) => f.primary) ?? p.formats[0]
    if (platform === 'instagram') {
      const hashtags = ['#centroestetico', '#estetista', '#beautybusiness', '#gestionecentroestetico', '#beautysuite']
      return {
        platform, format, renderPlan: p.renderPlan, renderNote: p.renderNote, coverStyle: p.coverStyle,
        caption: [video.hook || video.title, '', VALUE_PROP, '', '💾 Salva il post e condividilo con chi gestisce il tuo centro.', '', hashtags.join(' ')].join('\n'),
        hashtags,
      }
    }
    if (platform === 'facebook') {
      const hashtags = ['#centroestetico', '#beautybusiness', '#benessere']
      return {
        platform, format, renderPlan: p.renderPlan, renderNote: p.renderNote, coverStyle: p.coverStyle,
        caption: ['Titolare di un centro estetico? ' + (video.hook || video.title), '', VALUE_PROP, '', 'Raccontaci nei commenti come gestisci oggi prenotazioni e reminder.', '', hashtags.join(' ')].join('\n'),
        hashtags,
      }
    }
    return { platform, format, renderPlan: p.renderPlan, renderNote: p.renderNote, coverStyle: p.coverStyle, caption: tt.caption, hashtags: tt.hashtags }
  })
}
