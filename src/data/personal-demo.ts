import type { PersonalPlatformMetrics, PersonalProfileState, PersonalSpokenVideo, PlatformId } from '../types'

const caption = (title: string) =>
  `${title}\n\nNicola · behind the scenes Devology\n\n#founder #buildinpublic #demo`

function platformState(
  status: 'to_publish' | 'scheduled' | 'published',
  datetime: string | null,
  title: string,
) {
  return { status, datetime, caption: caption(title) }
}

export const DEMO_PERSONAL_VIDEOS: PersonalSpokenVideo[] = [
  {
    id: 'pers-01',
    title: 'Perché ho lasciato i template e costruisco software su misura',
    topicNote: 'Parlato in camera · founder story Devology, tono diretto, niente infografica brand.',
    durationSec: 48,
    status: 'draft',
    platforms: {
      instagram: platformState('to_publish', null, 'Perché software su misura'),
      tiktok: platformState('to_publish', null, 'Perché software su misura'),
      facebook: platformState('to_publish', null, 'Perché software su misura'),
    },
    createdAt: '2026-12-13T10:00:00.000Z',
    recordedAt: null,
    demo: true,
  },
  {
    id: 'pers-02',
    title: '3 errori che vedo nelle PMI che usano ancora Excel',
    topicNote: 'Talking-head · esempi concreti da clienti (senza nomi). Pubblicazione manuale.',
    durationSec: 55,
    status: 'ready_manual',
    platforms: {
      instagram: platformState('to_publish', null, '3 errori Excel PMI'),
      tiktok: platformState('to_publish', null, '3 errori Excel PMI'),
      facebook: platformState('to_publish', null, '3 errori Excel PMI'),
    },
    createdAt: '2026-12-12T16:20:00.000Z',
    recordedAt: '2026-12-12T16:05:00.000Z',
    demo: true,
  },
  {
    id: 'pers-03',
    title: 'Come rispondo ai preventivi in 24 ore (senza fare lo sconto)',
    topicNote: 'Video personale già pubblicato · analitiche separate dai brand.',
    durationSec: 42,
    status: 'published_manual',
    platforms: {
      instagram: platformState('published', '2026-12-10T19:00:00.000Z', 'Preventivi in 24h'),
      tiktok: platformState('published', '2026-12-10T19:15:00.000Z', 'Preventivi in 24h'),
      facebook: platformState('published', '2026-12-10T19:30:00.000Z', 'Preventivi in 24h'),
    },
    createdAt: '2026-12-10T11:00:00.000Z',
    recordedAt: '2026-12-10T10:40:00.000Z',
    demo: true,
  },
]

function metrics(
  platform: PlatformId,
  views: number,
  reach: number,
  comments: number,
  followers: number,
  growth: number,
): PersonalPlatformMetrics {
  return {
    platform,
    views,
    reach,
    comments,
    followers,
    followerGrowth: growth,
    followerGrowthPct: Math.round((growth / Math.max(1, followers - growth)) * 1000) / 10,
    lastSync: '2026-12-13T09:00:00.000Z',
    demo: true,
  }
}

export function createDefaultPersonalProfile(): PersonalProfileState {
  return {
    displayName: 'Nicola',
    handleHints: {
      instagram: '@nicola.devology [personale · demo]',
      tiktok: '@nicola.devology [personale · demo]',
      facebook: 'Nicola · profilo personale [demo]',
    },
    connections: {
      instagram: {
        platform: 'instagram',
        status: 'demo',
        accountLabel: '@nicola.devology [personale · demo]',
        lastSync: '2026-12-13T09:00:00.000Z',
        apiKeyHint: '',
      },
      tiktok: {
        platform: 'tiktok',
        status: 'demo',
        accountLabel: '@nicola.devology [personale · demo]',
        lastSync: '2026-12-13T09:00:00.000Z',
        apiKeyHint: '',
      },
      facebook: {
        platform: 'facebook',
        status: 'demo',
        accountLabel: 'Nicola · profilo personale [demo]',
        lastSync: '2026-12-13T09:00:00.000Z',
        apiKeyHint: '',
      },
    },
    videos: DEMO_PERSONAL_VIDEOS,
    metrics: {
      instagram: metrics('instagram', 18420, 12100, 146, 3820, 48),
      tiktok: metrics('tiktok', 41200, 28900, 312, 5100, 96),
      facebook: metrics('facebook', 9800, 6400, 74, 2100, 18),
    },
    selectedVideoId: DEMO_PERSONAL_VIDEOS[0]?.id ?? null,
    view: 'videos',
  }
}
