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
| `FIREBASE_DATABASE_URL` | `https://content-factory-46bfc-default-rtdb.firebaseio.com` |
| `FIREBASE_WORKSPACE_ID` | `main` |
| `ELEVENLABS_API_KEY` | TTS ElevenLabs (Secret, mai nel client) |
| `ELEVENLABS_VOICE_ID` | Voce default: `tnSpp4vdxKPjI9w0GnoV` ([profilo voce](https://elevenlabs.io/voices/tnSpp4vdxKPjI9w0GnoV)); se assente in env usa lo stesso ID in codice |

**ElevenLabs:** `GET /api/elevenlabs/status` (pubblico, solo `configured`), `POST /api/elevenlabs/tts` e `GET /api/elevenlabs/voices` con `x-api-key: CF_AGENT_API_KEY`.

| `HEYGEN_API_KEY` | Video avatar HeyGen (Secret) |

**HeyGen:** `GET /api/heygen/status` (pubblico: `configured`, `live`), `POST /api/heygen/generate`, `GET /api/heygen/video?videoId=`, `GET /api/heygen/avatars` con `x-api-key`.

**Dev locale (`npm run dev`):** le route `/api/*` sono in proxy verso `https://contentfactory-iota.vercel.app` (override con `VITE_DEV_API_PROXY`). Per API 100% locali: `npx vercel dev`.

**Firebase sync:** pubblica `database.rules.json` (RTDB). Link diretto regole: [console RTDB](https://console.firebase.google.com/project/content-factory-46bfc/database/content-factory-46bfc-default-rtdb/rules).

Rimuovi da Vercel tutte le `VITE_TELEGRAM_*` se ancora presenti.

## API agente

Tutte richiedono `x-api-key: <CF_AGENT_API_KEY>`.

- **POST** `/api/queue/add` — JSON o `multipart/form-data` (`brand`, `title`, `topic`/`argomento`, `video` file o `videoUrl`)
- **GET** `/api/queue?brand=beauty-suite`
- **POST** `/api/queue/status` — `{ "id", "status": "in_coda|approvato|pubblicato|annullato", "post_url"? }`
- **GET** `/api/brand/beauty-suite/direttive` — direttive creative Beauty Suite (markdown, sola lettura)
- **GET** `/api/brand/beauty-suite/analytics` — visualizzazioni, completamenti, condivisioni e follower dei video pubblicati
- **POST** `/api/brand/ideas` — aggiunge un’idea pianificata (`brandId`, `title`, `scheduledFor`)
- **POST** `/api/brand/settings` — aggiorna colore, font, logo e formati del brand
- **GET/POST** `/api/agent/analytics` — agente Analytics Beauty Suite (cron `0 6 * * *` UTC, oppure `x-api-key`)
- **GET** `/api/copy/config` — dice se HeyGen è configurato, senza segreti
- **GET** `/api/copy/avatars` — gruppi e look HeyGen (`GET /v3/avatars`, `GET /v3/avatars/looks`)
- **POST** `/api/copy/upload` — un file verso Firebase Storage
- **POST** `/api/copy/jobs` e **GET** `/api/copy/jobs?id=` — crea e fa avanzare il render
- **GET** `/api/copy/clips?brand=` — clip 25–40s pronte per il montaggio

### Variabili nuove

| Variabile | Uso |
|-----------|-----|
| `HEYGEN_API_KEY` | Provider Copy. Senza questa chiave la pagina mostra «non configurato». |
| `AVATAR_PROVIDER` | Default `heygen`. Altro valore = non configurato, finché non si aggiunge un adapter. |
| `CRON_SECRET` | Bearer del cron Vercel su `/api/agent/analytics`. |
| `XAI_API_KEY` o `OPENAI_API_KEY` | Opzionali. Senza, l’agente usa solo le regole. |
| `ELEVENLABS_API_KEY` / `ELEVENLABS_VOICE_ID` | Non usate nel render. HeyGen riceve `audio_url` del video originale, così parole e tempi restano quelli della ripresa. |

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