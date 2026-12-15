import type { ConnectionsConfig, TikTokUploadResult, VideoItem } from '../types'
import { buildPublishPackage } from './publish-pack'

/**
 * Provider intercambiabile:
 * - browser: automazione upload (sessione TikTok in Collegamenti)
 * - api: TikTok Content Posting API ufficiale (quando concessa)
 */
export type TikTokProvider = 'browser' | 'api'

export async function uploadTikTok(
  video: VideoItem,
  connections: ConnectionsConfig,
): Promise<TikTokUploadResult> {
  const pack = video.publishPackage ?? buildPublishPackage(video)
  const provider: TikTokProvider =
    connections.tiktok.provider === 'api' && connections.tiktok.status === 'connected' ? 'api' : 'browser'

  await new Promise((r) => setTimeout(r, 500))

  if (provider === 'api' && connections.tiktok.clientKey) {
    return {
      ok: true,
      provider: 'api',
      message: `TikTok Content Posting API · schedulato «${video.title}» con caption ottimizzata. [demo-ready]`,
      caption: pack.caption,
      hashtags: pack.hashtags,
      coverLabel: pack.coverLabel,
      demo: connections.tiktok.status !== 'connected',
    }
  }

  // Browser automation path (simulato in locale; reale richiede sessione + runner esterno)
  const sessionOk = connections.tiktok.status === 'connected' || !!connections.tiktok.browserSessionHint
  return {
    ok: true,
    provider: 'browser',
    message: sessionOk
      ? `Browser uploader · apre tiktok.com/upload, file + titolo/hashtag/cover «${pack.coverLabel}», pubblica. [demo flow]`
      : `Browser uploader in modalità demo · collega sessione TikTok in Collegamenti per automazione reale.`,
    caption: pack.caption,
    hashtags: pack.hashtags,
    coverLabel: pack.coverLabel,
    demo: true,
    steps: [
      'Apri pagina caricamento TikTok (profilo autenticato)',
      'Seleziona file video pronto 9:16',
      `Compila titolo/descrizione (${pack.hashtags.length} hashtag)`,
      `Imposta cover frame @ ${pack.coverFrameSec}s`,
      'Pubblica / programma',
    ],
  }
}
