export async function elevenlabsStatus(): Promise<{ configured: boolean; defaultVoiceId: string | null }> {
  const res = await fetch('/api/elevenlabs/status')
  if (!res.ok) return { configured: false, defaultVoiceId: null }
  return (await res.json()) as { configured: boolean; defaultVoiceId: string | null }
}

/** Solo agente (header x-api-key) — il browser della dashboard non chiama TTS direttamente. */
export async function elevenlabsTtsForAgent(
  apiKey: string,
  text: string,
  voiceId?: string,
): Promise<Blob | null> {
  const res = await fetch('/api/elevenlabs/tts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
    },
    body: JSON.stringify({ text, voiceId }),
  })
  if (!res.ok) return null
  return res.blob()
}