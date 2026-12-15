import { elevenlabsApiKey } from './server-env.js'

const BASE = 'https://api.elevenlabs.io/v1'

function headers() {
  const key = elevenlabsApiKey()
  if (!key) throw new Error('ELEVENLABS_API_KEY non configurata')
  return {
    'xi-api-key': key,
    'Content-Type': 'application/json',
  }
}

export function elevenlabsConfigured(): boolean {
  return Boolean(elevenlabsApiKey())
}

export async function listVoices() {
  const res = await fetch(`${BASE}/voices`, { headers: headers() })
  if (!res.ok) throw new Error(`ElevenLabs voices: ${res.status}`)
  return res.json()
}

export async function textToSpeech(input: {
  text: string
  voiceId?: string
  modelId?: string
}): Promise<{ audio: Buffer; contentType: string }> {
  const voiceId = input.voiceId || process.env.ELEVENLABS_VOICE_ID || '21m00Tcm4TlvDq8ikWAM'
  const modelId = input.modelId || 'eleven_multilingual_v2'
  const res = await fetch(`${BASE}/text-to-speech/${voiceId}`, {
    method: 'POST',
    headers: {
      ...headers(),
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text: input.text,
      model_id: modelId,
    }),
  })
  if (!res.ok) {
    const err = await res.text().catch(() => '')
    throw new Error(`ElevenLabs TTS: ${res.status} ${err.slice(0, 200)}`)
  }
  const contentType = res.headers.get('content-type') || 'audio/mpeg'
  const audio = Buffer.from(await res.arrayBuffer())
  return { audio, contentType }
}