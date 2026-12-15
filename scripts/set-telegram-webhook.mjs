#!/usr/bin/env node
/**
 * Registra i webhook Telegram per ogni brand.
 * Uso: CF_PUBLIC_URL=https://contentfactory-iota.vercel.app node scripts/set-telegram-webhook.mjs
 */
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

function loadEnvLocal() {
  const p = join(process.cwd(), '.env.local')
  if (!existsSync(p)) return
  for (const line of readFileSync(p, 'utf8').split('\n')) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
    if (!m) continue
    if (!process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, '')
  }
}

loadEnvLocal()

const base = (process.env.CF_PUBLIC_URL || process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}` || '').replace(/\/$/, '')
if (!base) {
  console.error('Imposta CF_PUBLIC_URL (es. https://contentfactory-iota.vercel.app)')
  process.exit(1)
}

const brands = [
  { id: 'beauty-suite', token: 'TELEGRAM_BEAUTYSUITE_BOT_TOKEN', secret: 'TELEGRAM_WEBHOOK_SECRET_BEAUTYSUITE' },
  { id: 'manny-flow', token: 'TELEGRAM_MANIFLOW_BOT_TOKEN', secret: 'TELEGRAM_WEBHOOK_SECRET_MANIFLOW' },
  { id: 'devology', token: 'TELEGRAM_DEVOLOGY_BOT_TOKEN', secret: 'TELEGRAM_WEBHOOK_SECRET_DEVOLOGY' },
]

const globalSecret = process.env.TELEGRAM_WEBHOOK_SECRET

for (const b of brands) {
  const token = process.env[b.token]
  const secret = process.env[b.secret] || globalSecret
  if (!token) {
    console.warn(`Skip ${b.id}: ${b.token} mancante`)
    continue
  }
  if (!secret) {
    console.warn(`Skip ${b.id}: secret webhook mancante`)
    continue
  }
  const url = `${base}/api/telegram/webhook/${b.id}`
  const res = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      url,
      secret_token: secret,
      allowed_updates: ['callback_query'],
    }),
  })
  const data = await res.json()
  console.log(b.id, url, data.ok ? 'OK' : data)
}