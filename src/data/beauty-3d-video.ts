import type { VideoItem } from '../types'

/** Riferimenti al vecchio video 3D di test (rimosso dallo stato: Beauty Suite parte con 0 video). */
export const BEAUTY_3D_VIDEO_ID = 'vid-bs-3d-poc'
export const BEAUTY_3D_VIDEO_URL = '/videos/beauty-suite-video3d-poc.mp4'

/** Id dei video demo seed storici (src/data/demo.ts, ora vuoto) da rimuovere ovunque. */
export const DEMO_VIDEO_IDS = new Set([
  'vid-bs-01',
  'vid-bs-02',
  'vid-bs-03',
  'vid-bs-04',
  'vid-mf-01',
  'vid-mf-02',
  'vid-mf-03',
  'vid-dv-01',
  'vid-dv-02',
  'vid-dv-03',
])

function isLegacySeed(v: VideoItem): boolean {
  if (v.id === BEAUTY_3D_VIDEO_ID || v.videoUrl === BEAUTY_3D_VIDEO_URL) return true
  if (DEMO_VIDEO_IDS.has(v.id)) return true
  // video demo generici; i task commissionati a Grok Bot (anche se marcati demo) restano
  return v.demo === true && !v.commissionedToGrok && !v.fromGrok
}

/**
 * Tiene solo i video reali nuovi: toglie seed demo e il video 3D di test.
 * Nessun video viene aggiunto: Beauty Suite, Manny Flow e Devology partono a 0.
 */
export function keepOnlyRealVideos(videos: VideoItem[]): VideoItem[] {
  return (Array.isArray(videos) ? videos : []).filter((v) => !isLegacySeed(v))
}

/** Compat con i vecchi import. */
export const withBeauty3dVideo = keepOnlyRealVideos
