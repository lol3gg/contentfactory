import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const dist = join(process.cwd(), 'dist', 'assets')
const files = readdirSync(dist).filter((f) => f.endsWith('.js'))
const banned = [
  /\d{8,10}:[A-Za-z0-9_-]{30,}/,
  /api\.telegram\.org\/bot/,
  /VITE_TELEGRAM_.*BOT_TOKEN/,
  /sk_[a-f0-9]{20,}/i,
  /xi-api-key/i,
  /api\.elevenlabs\.io/,
  /api\.heygen\.com/,
]

let failed = false
for (const file of files) {
  const content = readFileSync(join(dist, file), 'utf8')
  for (const re of banned) {
    if (re.test(content)) {
      console.error(`FAIL ${file}: trovato pattern vietato ${re}`)
      failed = true
    }
  }
}

if (failed) process.exit(1)
console.log('OK: nessun token Telegram nel bundle client')