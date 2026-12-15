import type { VideoItem } from '../types'

export const TIKTOK_ACCOUNT = '@beautysuite01'

/** Hashtag B2B italiani ricercati per beauty/centri estetici. */
export const BEAUTY_B2B_HASHTAGS = [
  '#centroestetico',
  '#estetista',
  '#esteticaavanzata',
  '#gestionecentroestetico',
  '#beautybusiness',
  '#beautyindustry',
  '#benessere',
]

const EXTRA_BY_KEYWORD: { re: RegExp; tags: string[] }[] = [
  { re: /agenda|prenot|appunt/i, tags: ['#prenotazionionline', '#agendaestetista'] },
  { re: /gift|regal|card/i, tags: ['#giftcard'] },
  { re: /reminder|no.?show|whatsapp/i, tags: ['#noshow', '#reminderclienti'] },
  { re: /3d|video|brand/i, tags: ['#beautysuite'] },
]

export const VALUE_PROP =
  'Beauty Suite per centri estetici: prenotazioni automatiche, gift card e reminder anti no-show. Più clienti, meno pensieri.'
export const CALL_TO_ACTION = '👉 Scrivi “AGENDA” in DM o vai al link in bio per vedere Beauty Suite sul tuo centro.'

export interface TikTokPackage {
  caption: string
  hashtags: string[]
  hook: string
}

function shortHook(video: VideoItem): string {
  const raw = (video.hook || video.title).replace(/\s+/g, ' ').trim()
  const base = raw.length > 120 ? raw.slice(0, 117).replace(/\s+\S*$/, '') + '…' : raw
  return '💅 ' + base
}

/** Caption TikTok (hook + proposta di valore + CTA) e hashtag B2B per @beautysuite01. */
export function buildTikTokPackage(video: VideoItem): TikTokPackage {
  const hashtags = [...BEAUTY_B2B_HASHTAGS]
  const hay = [video.title, video.hook, video.angle, video.problemB2B].join(' ')
  for (const k of EXTRA_BY_KEYWORD) {
    if (k.re.test(hay)) for (const t of k.tags) if (!hashtags.includes(t)) hashtags.push(t)
  }
  const final = hashtags.slice(0, 12)
  const hook = shortHook(video)
  const caption = [hook, '', VALUE_PROP, '', CALL_TO_ACTION, '', final.join(' ')].join('\n')
  return { caption, hashtags: final, hook }
}
