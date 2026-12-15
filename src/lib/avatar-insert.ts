import type { AvatarClip } from '../types'

/** Clip usabili in montaggio: 25–40 secondi, con un file video. */
export function eligibleAvatarClips(clips: AvatarClip[]): AvatarClip[] {
  return clips.filter((clip) => clip.outputUrl && clip.durationSec >= 25 && clip.durationSec <= 40)
}

/**
 * Inserimento occasionale: una clip ogni 3 video, con crossfade.
 * Gli altri video restano senza avatar.
 */
export function pickAvatarInsert(videoIndex: number, clips: AvatarClip[]): AvatarClip | null {
  if (videoIndex < 0 || videoIndex % 3 !== 2) return null
  const ready = eligibleAvatarClips(clips)
  if (!ready.length) return null
  return ready[Math.floor(videoIndex / 3) % ready.length] ?? null
}
