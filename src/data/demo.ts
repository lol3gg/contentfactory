import type { OutreachContact, VideoItem } from '../types'

/** Nessun video demo: l'unico video reale e' il video 3D Beauty Suite (src/data/beauty-3d-video.ts). */
export const DEMO_VIDEOS: VideoItem[] = []

export const DEMO_OUTREACH: OutreachContact[] = [
  {
    id: 'out-1',
    name: 'Elena Rossi — Beauty Business Coach',
    niche: 'Gestione salone & team',
    channel: 'Instagram / LinkedIn',
    status: 'da_contattare',
    notes: 'Pubblica contenuti su pricing e leadership. Fit alto per partner content. [demo]',
    demo: true,
  },
  {
    id: 'out-2',
    name: 'Studio Forma Mentis',
    niche: 'Formazione titolari centri estetici',
    channel: 'Email / Workshop',
    status: 'in_contatto',
    notes: 'Interessati a case study Beauty Suite nei corsi Q1. [demo]',
    demo: true,
  },
  {
    id: 'out-3',
    name: 'Marco Bianchi — Social per estetiste',
    niche: 'Social media per centri estetici',
    channel: 'TikTok / IG',
    status: 'interessato',
    notes: 'Chiedere co-creazione Reel su agenda e retention clienti. [demo]',
    demo: true,
  },
]
