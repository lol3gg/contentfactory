import type { BrandId, VideoItem } from '../types'

export interface VideoAnalytics {
  agent: string
  source: string
  comments: number
  sampleComments: { author: string; text: string; lead: boolean }[]
  views: number
  watchTimeSec: number
  completionPct: number
  saves: number
  profileCtrPct: number
  shares: number
  demoClicks: number
  trendPct: number
}

const AGENT_BY_BRAND: Record<BrandId, string> = {
  'beauty-suite': 'Agente Beauty Suite',
  'manny-flow': 'Agente Manny Flow',
  devology: 'Agente Devology',
}

/** Dati analitici dimostrativi (placeholder), deterministici per video */
const DEMO_ANALYTICS: Record<string, Omit<VideoAnalytics, 'agent'>> = {
  'vid-bs-01': {
    source: 'Brief giornaliero Grok Bot Master · analisi commenti agenda dei centri estetici',
    comments: 12,
    sampleComments: [
      { author: 'Centro Estetico Luna', text: 'Come funziona con i reminder automatici?', lead: true },
      { author: 'Giulia B. Beauty', text: 'Vorrei una demo per il mio salone', lead: true },
      { author: 'estetica.sara', text: 'Succede anche a me il lunedì…', lead: false },
    ],
    views: 1840, watchTimeSec: 11.2, completionPct: 58, saves: 96, profileCtrPct: 4.1, shares: 41, demoClicks: 9, trendPct: 18,
  },
  'vid-bs-02': {
    source: 'Test formato “scontrino animato” proposto da Grok Bot Master',
    comments: 5,
    sampleComments: [
      { author: 'Nail Studio Marea', text: 'I pacchetti li gestite anche voi?', lead: true },
      { author: 'centrobenessere.mi', text: 'Vero, i prezzi li aggiorno a caso', lead: false },
    ],
    views: 920, watchTimeSec: 7.6, completionPct: 41, saves: 38, profileCtrPct: 2.4, shares: 12, demoClicks: 3, trendPct: -9,
  },
  'vid-bs-03': {
    source: 'Piano editoriale settimanale · contenuto authority su dashboard',
    comments: 8,
    sampleComments: [
      { author: 'Beauty Lab Torino', text: 'Il KPI di ri-prenotazione come si calcola?', lead: true },
      { author: 'SkinCare House', text: 'Salvato, utile!', lead: false },
    ],
    views: 2310, watchTimeSec: 12.8, completionPct: 64, saves: 142, profileCtrPct: 4.8, shares: 67, demoClicks: 14, trendPct: 22,
  },
  'vid-bs-04': {
    source: 'Educativo automazioni · Agente Beauty Suite su reminder vs WhatsApp',
    comments: 3,
    sampleComments: [
      { author: '@salonedaurora', text: 'Quanto costa partire? Abbiamo 4 cabine.', lead: true },
      { author: '@esteticami', text: 'I reminder partono automatici anche per i pacchetti?', lead: true },
      { author: '@vale_nails', text: 'Finalmente qualcuno lo dice', lead: false },
    ],
    views: 3120, watchTimeSec: 10.4, completionPct: 44, saves: 118, profileCtrPct: 4.6, shares: 31, demoClicks: 9, trendPct: 18,
  },
  'vid-mf-01': {
    source: 'Brief giornaliero Grok Bot Master · pain point rapportini imprese edili',
    comments: 7,
    sampleComments: [
      { author: 'Edil Rossi Srl', text: 'Si può collegare alle ore dei dipendenti?', lead: true },
      { author: 'Cantiere Nord', text: 'Vorrei vedere una demo', lead: true },
    ],
    views: 1260, watchTimeSec: 9.4, completionPct: 52, saves: 54, profileCtrPct: 3.6, shares: 23, demoClicks: 7, trendPct: 11,
  },
  'vid-mf-02': {
    source: 'Serie “preventivi e scostamenti” · richiesta coordinamento Grok Bot Master',
    comments: 9,
    sampleComments: [
      { author: 'Costruzioni Bianchi', text: 'Il SAL lo fate automatico?', lead: true },
      { author: 'geom.verdi', text: 'Quanto costa per una piccola impresa?', lead: true },
    ],
    views: 1980, watchTimeSec: 12.1, completionPct: 61, saves: 118, profileCtrPct: 4.4, shares: 49, demoClicks: 12, trendPct: 31,
  },
  'vid-mf-03': {
    source: 'Contenuto educativo · documentazione fotografica cantiere',
    comments: 4,
    sampleComments: [
      { author: 'Impresa Colombo', text: 'Le foto restano collegate al rapportino?', lead: true },
      { author: 'cantiere.live', text: 'Giusto, le foto sono prova', lead: false },
    ],
    views: 1200, watchTimeSec: 8.9, completionPct: 49, saves: 47, profileCtrPct: 3.1, shares: 18, demoClicks: 4, trendPct: 2,
  },
}

export function getVideoAnalytics(video: VideoItem): VideoAnalytics {
  const base = DEMO_ANALYTICS[video.id] ?? {
    source: 'Loop giornaliero Content Factory',
    comments: 0,
    sampleComments: [],
    views: 0, watchTimeSec: 0, completionPct: 0, saves: 0, profileCtrPct: 0, shares: 0, demoClicks: 0, trendPct: 0,
  }
  return { ...base, agent: AGENT_BY_BRAND[video.brandId] }
}
