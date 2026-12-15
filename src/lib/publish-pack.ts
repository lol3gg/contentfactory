import type { BrandId, PublishPackage, VideoItem } from '../types'

const NICHE: Record<BrandId, string[]> = {
  'beauty-suite': ['#centriestetici', '#gestionalesalone', '#beautysuite', '#titolaricentro', '#agendasalone'],
  'manny-flow': ['#impreseedili', '#cantiere', '#gestionaleedile', '#mannyflow', '#SAL'],
  devology: ['#softwarePMI', '#gestionalesumisura', '#automazioniAI', '#devology', '#digitalizzazione'],
}

const TREND = ['#reels', '#B2B', '#imprenditori', '#pmiitaliane', '#produttivita']

const CTA: Record<BrandId, string> = {
  'beauty-suite': 'Scrivi “AGENDA” in DM se vuoi vedere Beauty Suite sul tuo centro.',
  'manny-flow': 'Commenta “CANTIERE” se vuoi una demo Manny Flow per la tua impresa edile.',
  devology: 'Scrivi “SOFTWARE” se la tua PMI è pronta a uscire da Excel e WhatsApp.',
}

/** Pacchetto pre-pubblicazione dedicato al singolo video (hashtag, caption, cover). */
export function buildPublishPackage(video: VideoItem): PublishPackage {
  const niche = NICHE[video.brandId]
  const hashtags = [...niche.slice(0, 4), ...TREND.slice(0, 3)]
  const caption = [
    video.hook,
    '',
    video.problemB2B,
    '',
    CTA[video.brandId],
    '',
    hashtags.join(' '),
  ].join('\n')

  const coverSec = Math.min(video.durationSec - 1, Math.max(1.2, Math.round(video.durationSec * 0.28 * 10) / 10))
  const coverLabel = video.coverLabel || video.title.slice(0, 10).toUpperCase()

  return {
    hashtags,
    caption,
    coverFrameSec: coverSec,
    coverLabel,
    coverReason: `Frame più forte stimato a ${coverSec}s (tipografia cinetica / timbro editoriale). [demo]`,
    generatedAt: new Date().toISOString(),
    demo: true,
  }
}

export function ensurePublishPackage(video: VideoItem): VideoItem {
  // Regola: caption/cover/hashtag solo dopo la conferma di Nicola su Telegram (programmazione TikTok).
  if (video.videoUrl && !video.tiktokSchedule) return video
  if (video.publishPackage) return video
  const publishPackage = buildPublishPackage(video)
  return {
    ...video,
    publishPackage,
    platforms: {
      instagram: { ...video.platforms.instagram, caption: publishPackage.caption },
      tiktok: { ...video.platforms.tiktok, caption: publishPackage.caption },
      facebook: { ...video.platforms.facebook, caption: publishPackage.caption },
    },
  }
}
