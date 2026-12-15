export type ServiceId = 'instagram' | 'facebook' | 'tiktok' | 'whatsapp' | 'telegram'

export interface FieldDef {
  key: string
  label: string
  secret?: boolean
  placeholder: string
}

export interface ServiceDef {
  id: ServiceId
  name: string
  purpose: string
  requirements: string[]
  steps: string[]
  fields: FieldDef[]
}

export const SERVICES: ServiceDef[] = [
  {
    id: 'instagram',
    name: 'Instagram Business API',
    purpose: 'Pubblicare automaticamente i Reels approvati e leggere le statistiche (views, reach, commenti, follower) dei brand.',
    requirements: [
      'Account Meta Business',
      'Pagina Facebook collegata a un account Instagram Business',
      'Credenziali app (App ID e App Secret) da Meta for Developers',
      'Flusso OAuth per autorizzare pubblicazione e lettura statistiche',
    ],
    steps: [
      'Passa l’account Instagram ad account Professionale/Business (Impostazioni → Account → Passa ad account professionale).',
      'Su business.facebook.com crea o apri l’account Meta Business e collega la Pagina Facebook all’account Instagram Business.',
      'Vai su developers.facebook.com → Le mie app → Crea app (tipo Business).',
      'In Impostazioni → Di base copia App ID e App Secret.',
      'Aggiungi il prodotto Instagram (Graph API) e richiedi i permessi instagram_basic, instagram_content_publish, instagram_manage_insights.',
      'Avvia il flusso OAuth (Graph API Explorer in sviluppo), autorizza l’account e copia l’OAuth Access Token (poi convertilo in long-lived).',
      'Recupera l’Instagram Business Account ID: GET /{page-id}?fields=instagram_business_account.',
      'Incolla i 4 campi qui sotto e premi Salva credenziali.',
    ],
    fields: [
      { key: 'metaAppId', label: 'Meta App ID', placeholder: '123456789012345' },
      { key: 'metaAppSecret', label: 'Meta App Secret', secret: true, placeholder: '••••••••' },
      { key: 'igBusinessId', label: 'Instagram Business Account ID', placeholder: '17841400000000000' },
      { key: 'oauthToken', label: 'OAuth Access Token', secret: true, placeholder: 'EAAG…' },
    ],
  },
  {
    id: 'facebook',
    name: 'Facebook Page API',
    purpose: 'Pubblicare i Reels sulla Pagina Facebook del brand e leggere engagement e reach.',
    requirements: [
      'Pagina Facebook',
      'App Meta con permessi Pagina (pages_manage_posts, pages_read_engagement)',
      'Page Access Token',
    ],
    steps: [
      'Apri (o crea) la Pagina Facebook del brand e annota il Page ID (Informazioni → Trasparenza della Pagina).',
      'Nella tua app su developers.facebook.com copia il Meta App ID (Impostazioni → Di base).',
      'Richiedi i permessi pages_manage_posts e pages_read_engagement (in sviluppo basta il tuo ruolo di admin).',
      'Nel Graph API Explorer scegli la Pagina, genera lo User Token e poi il Page Access Token (GET /me/accounts).',
      'Incolla Page ID, App ID e Page Access Token e premi Salva credenziali.',
    ],
    fields: [
      { key: 'pageId', label: 'Facebook Page ID', placeholder: '100000000000000' },
      { key: 'metaAppId', label: 'Meta App ID', placeholder: '123456789012345' },
      { key: 'pageToken', label: 'Page Access Token', secret: true, placeholder: 'EAAG…' },
    ],
  },
  {
    id: 'tiktok',
    name: 'TikTok (browser upload + API)',
    purpose:
      'Auto-upload via browser sul profilo autenticato di Nicola (titolo, hashtag, caption, cover). Fallback: TikTok Content Posting API ufficiale appena concessa, stesso flusso app.',
    requirements: [
      'Profilo TikTok autenticato (sessione browser) per l’uploader automatico',
      'In alternativa / futuro: account TikTok for Developers + Business',
      'Client Key / Client Secret + OAuth per Content Posting API',
      'Lettura metriche (views, like, commenti, share) da uploader o API',
    ],
    steps: [
      'Opzione A (browser): annota l’handle del profilo autenticato e un hint di sessione locale; l’uploader apre tiktok.com/upload, carica file, caption/hashtag/cover e pubblica.',
      'Opzione B (API): registrati su developers.tiktok.com e crea un’app (Manage apps → Connect an app).',
      'Collega l’account TikTok Business che pubblicherà i video.',
      'Aggiungi Login Kit e Content Posting API (scope video.publish, video.upload, user.info.stats / video.list).',
      'Copia Client Key / Client Secret, completa OAuth e copia l’Access Token.',
      'Incolla i campi qui sotto e premi Salva credenziali. Provider intercambiabile browser ↔ API senza cambiare il resto dell’app.',
    ],
    fields: [
      { key: 'browserSession', label: 'Hint sessione / profilo browser', placeholder: '@nicola · sessione locale' },
      { key: 'clientKey', label: 'TikTok Client Key (API)', placeholder: 'awxxxxxxxxxxxx' },
      { key: 'clientSecret', label: 'TikTok Client Secret (API)', secret: true, placeholder: '••••••••' },
      { key: 'oauthToken', label: 'OAuth Access Token (API)', secret: true, placeholder: 'act.…' },
    ],
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp Business API',
    purpose: 'Inviare ogni giorno a Nicola il video del brand con la domanda “Ti va bene questo video per oggi?” e ricevere la risposta Sì / No.',
    requirements: [
      'Account Meta Business',
      'Numero di telefono WhatsApp Business',
      'Webhook URL che riceve le risposte',
      'Permanent Access Token',
    ],
    steps: [
      'In Meta for Developers aggiungi alla tua app il prodotto WhatsApp e collega l’account Meta Business.',
      'Registra il numero WhatsApp Business e copia il Phone Number ID (WhatsApp → Configurazione API).',
      'Crea un System User in Business Settings e genera un Permanent Access Token con permesso whatsapp_business_messaging.',
      'Imposta il Webhook URL (HTTPS pubblico del backend) e sottoscrivi il campo messages.',
      'Inserisci il numero di Nicola (formato internazionale, es. +39…) come destinatario.',
      'Incolla i 4 campi qui sotto e premi Salva credenziali.',
    ],
    fields: [
      { key: 'phoneNumberId', label: 'WhatsApp Phone Number ID', placeholder: '109999999999999' },
      { key: 'webhookUrl', label: 'Webhook URL', placeholder: 'https://tuo-dominio.it/webhook/whatsapp' },
      { key: 'permanentToken', label: 'Permanent Access Token', secret: true, placeholder: 'EAAG…' },
      { key: 'recipient', label: 'Numero destinatario Nicola', placeholder: '+39 379 124 3514' },
    ],
  },
  {
    id: 'telegram',
    name: 'Telegram Bot API',
    purpose:
      'Canale principale di conferma giornaliera: 1 bot ufficiale per brand (@devology_cf_bot, @maniflow_cf_bot, @beautysuite_cf_bot) chiede «Ti va bene questo video per oggi?» e riceve Sì / No.',
    requirements: [
      'Tre bot creati con @BotFather (uno per Devology, Manny Flow, Beauty Suite)',
      'Chat ID privato di Nicola (condiviso)',
      'Variabili in .env.local: VITE_TELEGRAM_CHAT_ID + token/username per brand',
    ],
    steps: [
      'Verifica che .env.local contenga VITE_TELEGRAM_CHAT_ID e i tre VITE_TELEGRAM_*_BOT_TOKEN / _USERNAME.',
      'Riavvia Vite se hai appena creato/modificato .env.local.',
      'In Collegamenti → Telegram controlla badge Connesso e usa Test invio per ciascun brand.',
      'Apri Telegram conferma e invia la domanda giornaliera dal bot del brand.',
    ],
    fields: [
      { key: 'chatId', label: 'Chat ID Nicola (override opzionale)', placeholder: 'da VITE_TELEGRAM_CHAT_ID' },
    ],
  },
]
