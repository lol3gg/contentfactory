import { DEFAULT_CHECKLIST } from './brands'
import { emptyAnalytics } from '../lib/video-factory'
import type { VideoItem } from '../types'

/**
 * Video reale generato da Grok Bot per il test end-to-end (13/12/2026):
 * 3D editorial motion graphics 9:16 1080×1920, 30 fps, ~30,7 s, lead-in audio 0,5 s, faststart, nessun badge handle.
 * È l'UNICO video che entra in "In coda" per Beauty Suite (il vecchio 3D POC resta escluso).
 */
export const BEAUTY_NOSHOW_VIDEO_ID = 'vid-bs-noshow-3d'
export const BEAUTY_NOSHOW_VIDEO_URL = '/videos/beauty-suite-noshow-3d.mp4'
export const BEAUTY_NOSHOW_TOPIC = 'Come ridurre i no-show dei clienti nel tuo centro estetico'

export function beautyNoShowVideo(): VideoItem {
  const hook = 'Quante clienti non si presentano ogni settimana?'
  return {
    id: BEAUTY_NOSHOW_VIDEO_ID,
    brandId: 'beauty-suite',
    agentId: 'beauty-agent',
    title: BEAUTY_NOSHOW_TOPIC,
    hook,
    durationSec: 31,
    status: 'in_review',
    whyCreated:
      'Tema B2B ad alto dolore per le titolari: ogni no-show è una cabina vuota, un’ora pagata e un incasso perso. Il video mostra promemoria WhatsApp/SMS automatici 24h e 2h prima, link di conferma con acconto e lista d’attesa che riempie il posto.',
    angle: 'Pain → Fix',
    problemB2B: 'Appuntamenti saltati (no-show) e buchi in agenda',
    format: '3D editorial motion graphics 9:16 · 1080×1920 · 30 fps',
    recentNumbers: 'TikTok @beautysuite01: 9 follower · 132 seguiti · 59 mi piace',
    checklist: { ...DEFAULT_CHECKLIST, editorialMotion: true, noHandleBadge: true, audioLeadIn: true },
    platforms: {
      instagram: { status: 'to_publish', datetime: null, caption: '' },
      tiktok: { status: 'to_publish', datetime: null, caption: '' },
      facebook: { status: 'to_publish', datetime: null, caption: '' },
    },
    revisions: [],
    analytics: emptyAnalytics(),
    createdAt: '2026-12-13T14:35:00.000Z',
    coverLabel: 'NO-SHOW',
    demo: false,
    fromGrok: true,
    commissionedToGrok: true,
    videoUrl: BEAUTY_NOSHOW_VIDEO_URL,
  }
}

/** Aggiunge il video no-show (una sola volta) se non è già nello stato. */
export function withBeautyNoShowVideo(videos: VideoItem[]): VideoItem[] {
  const list = Array.isArray(videos) ? videos : []
  return list.some((v) => v.id === BEAUTY_NOSHOW_VIDEO_ID) ? list : [beautyNoShowVideo(), ...list]
}
