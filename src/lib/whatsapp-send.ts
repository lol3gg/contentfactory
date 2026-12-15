/** Normalizza un numero IT/E.164 in cifre per wa.me (es. +39 379… → 39379…) */
export function phoneToWaDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  if (!digits) return '393791243514'
  if (digits.startsWith('39') && digits.length >= 11) return digits
  if (digits.startsWith('3') && digits.length === 10) return `39${digits}`
  return digits
}

export function buildWhatsAppSendUrl(phoneHint: string, text: string): string {
  const phone = phoneToWaDigits(phoneHint || '+39 379 124 3514')
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
}

/** Apre WhatsApp (app o web) con messaggio precompilato — l’utente conferma Invia. */
export function openWhatsAppSend(phoneHint: string, text: string): string {
  const url = buildWhatsAppSendUrl(phoneHint, text)
  window.open(url, '_blank', 'noopener,noreferrer')
  return url
}
