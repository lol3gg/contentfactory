export function publicError(error: unknown): string {
  const raw = error instanceof Error ? error.message : 'Errore provider'
  return raw
    .replace(/sk-[A-Za-z0-9_-]{8,}/g, '[redacted]')
    .replace(/xi-[A-Za-z0-9_-]{8,}/g, '[redacted]')
    .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
    .replace(/x-api-key[:\s]+\S+/gi, 'x-api-key [redacted]')
    .slice(0, 320)
}
