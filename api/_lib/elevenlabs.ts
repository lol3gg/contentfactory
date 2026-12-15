import { elevenlabsApiKey, elevenlabsDefaultVoiceId } from './server-env.js'

/** Speech-to-speech keeps Nicola's words and timing and swaps in his Italian voice. */
export function elevenConfigured(): boolean {
  return Boolean(elevenlabsApiKey())
}

export async function speechToSpeech(audio: Buffer, filename: string, mime: string): Promise<Buffer> {
  const apiKey = elevenlabsApiKey()
  const voiceId = elevenlabsDefaultVoiceId()
  if (!apiKey || !voiceId) throw new Error('Voce italiana non configurata')
  const form = new FormData()
  form.append('audio', new Blob([new Uint8Array(audio)], { type: mime || 'application/octet-stream' }), filename || 'source.mp4')
  form.append('model_id', 'eleven_multilingual_sts_v2')
  const res = await fetch(
    `https://api.elevenlabs.io/v1/speech-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
    { method: 'POST', headers: { 'xi-api-key': apiKey }, body: form },
  )
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(text.slice(0, 240) || `Voce HTTP ${res.status}`)
  }
  return Buffer.from(await res.arrayBuffer())
}
