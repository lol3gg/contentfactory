# Vercel · sicurezza Telegram · API agente

## Variabili su Vercel (Environment Variables)

### Client (prefisso `VITE_`)

- `VITE_FIREBASE_*` — solo SDK Firebase UI (nessun segreto Telegram)

### Server (senza `VITE_`)

| Variabile | Uso |
|-----------|-----|
| `CF_AGENT_API_KEY` | Header `x-api-key` per `/api/queue/*` |
| `CF_PUBLIC_URL` | URL pubblico (webhook Telegram), es. `https://contentfactory-iota.vercel.app` |
| `TELEGRAM_CHAT_ID` | Chat Nicola |
| `TELEGRAM_BEAUTYSUITE_BOT_TOKEN` | Bot Beauty Suite |
| `TELEGRAM_MANIFLOW_BOT_TOKEN` | Bot Manny Flow |
| `TELEGRAM_DEVOLOGY_BOT_TOKEN` | Bot Devology |
| `TELEGRAM_*_USERNAME` | Opzionale, solo etichette in `/api/telegram/status` |
| `TELEGRAM_WEBHOOK_SECRET` | Secret globale webhook |
| `TELEGRAM_WEBHOOK_SECRET_BEAUTYSUITE` | Override per brand (consigliato) |
| `TELEGRAM_WEBHOOK_SECRET_MANIFLOW` | |
| `TELEGRAM_WEBHOOK_SECRET_DEVOLOGY` | |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | JSON service account (Firebase Console → Project settings → Service accounts) |
| `FIREBASE_STORAGE_BUCKET` | `content-factory-46bfc.firebasestorage.app` |
| `FIREBASE_WORKSPACE_ID` | `main` |
| `ELEVENLABS_API_KEY` | TTS ElevenLabs (Secret, mai nel client) |
| `ELEVENLABS_VOICE_ID` | Voce default: `tnSpp4vdxKPjI9w0GnoV` ([profilo voce](https://elevenlabs.io/voices/tnSpp4vdxKPjI9w0GnoV)); se assente in env usa lo stesso ID in codice |

**ElevenLabs:** `GET /api/elevenlabs/status` (pubblico, solo `configured`), `POST /api/elevenlabs/tts` e `GET /api/elevenlabs/voices` con `x-api-key: CF_AGENT_API_KEY`.

Rimuovi da Vercel tutte le `VITE_TELEGRAM_*` se ancora presenti.

## API agente

Tutte richiedono `x-api-key: <CF_AGENT_API_KEY>`.

- **POST** `/api/queue/add` — JSON o `multipart/form-data` (`brand`, `title`, `topic`/`argomento`, `video` file o `videoUrl`)
- **GET** `/api/queue?brand=beauty-suite`
- **POST** `/api/queue/status` — `{ "id", "status": "in_coda|approvato|pubblicato|annullato", "post_url"? }`

## Webhook Telegram

URL per brand: `https://<CF_PUBLIC_URL>/api/telegram/webhook/beauty-suite`

Header verificato: `X-Telegram-Bot-Api-Secret-Token`

## Comandi webhook

Da progetto (con token in `.env.local` o env):

```bash
CF_PUBLIC_URL=https://contentfactory-iota.vercel.app npm run set-telegram-webhook
```

## Sviluppo locale

```bash
npx vercel dev
```

(`npm run dev` solo Vite non espone `/api`.)

## Regole Firebase

Deploy: `firebase deploy --only firestore:rules,storage`