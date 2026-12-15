# Firebase Firestore per Content Factory

**Vercel** ospita il sito; **Firestore** tiene lo stato condiviso (coda video, impostazioni) così PC locale, deploy e browser di Grok vedono lo stesso workspace.

## 1. Database (console)

Hai due strade (l’app sceglie automaticamente):

| Tipo | Come si attiva |
|------|----------------|
| **Realtime Database** (quello con `databaseURL` nello screenshot Firebase) | Imposta `VITE_FIREBASE_DATABASE_URL=...` in `.env` |
| **Firestore** | Non impostare `DATABASE_URL`; crea Firestore in console |

Per **Realtime Database**:

1. [Realtime Database](https://console.firebase.google.com/project/content-factory-46bfc/database/content-factory-46bfc-default-rtdb/data) già creato.
2. **Regole** → per test puoi lasciare aperta o usare `database.rules.json` nel repo (`workspaces/main`).
3. Dati sotto: `workspaces/main/state`.

Per **Firestore** (opzionale): vedi sezione Firestore in console; dati in collezione `workspaces`, doc `main`.

## 2. App web e variabili

1. **Impostazioni progetto** → **Le tue app** → aggiungi **Web** (`</>`).
2. Copia la config e incollala in `.env.local` (e su **Vercel → Environment Variables**):

```env
VITE_FIREBASE_ENABLED=true
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=content-factory-46bfc.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=content-factory-46bfc
VITE_FIREBASE_STORAGE_BUCKET=content-factory-46bfc.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_WORKSPACE_ID=main
```

3. `VITE_FIREBASE_WORKSPACE_ID` deve coincidere con `workspaceId` in `firestore.rules` (default: `main`).

## 3. Struttura dati

- Collezione: `workspaces`
- Documento: `main` (o il tuo `WORKSPACE_ID`)
- Campi: `state` (JSON factory), `updatedAt`

I **token Telegram non** vengono salvati su Firestore (come in localStorage).

## 4. Regole di sicurezza

`firestore.rules` permette solo il documento `main`. Per un sito pubblico su Vercel:

1. Passa dalla modalità test a regole con **Firebase Authentication** (email Google).
2. Oppure proteggi il sito (Vercel password / Cloudflare Access).

## 5. Deploy regole (opzionale)

```bash
npm install -g firebase-tools
firebase login
firebase use content-factory-46bfc
firebase deploy --only firestore:rules
```

## 6. Verifica

1. `npm run dev` con `.env.local` compilato.
2. Modifica qualcosa in dashboard → in console Firestore compare `workspaces/main`.
3. Apri lo stesso URL su Vercel: dopo qualche secondo lo stato si allinea.

Senza variabili Firebase l’app funziona solo con **localStorage** (come prima).