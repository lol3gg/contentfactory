# Content Factory · Devology System

Dashboard locale multi-brand per produzione, revisione e pubblicazione di video verticali B2B (Beauty Suite + Manny Flow), con **Sala Agenti AI** (Grok Bot Master + agenti operativi).

## Avvio

```bash
npm install
npm run dev
```

Apri l’URL mostrato da Vite (di solito `http://localhost:5173`).

## Stack

- Vite + React 19 + TypeScript
- CSS custom (Syne + DM Sans)
- Persistenza `localStorage`
- Layer mock agenti in `src/lib/agents-api.ts` (sostituibile con API reale)

## Cosa puoi fare

- Switch brand: Tutti / Beauty Suite / Manny Flow
- KPI giornalieri 1–2 video/brand
- Approva o chiedi rifacimento (note + tag)
- Tracking IG Reels / TikTok / Facebook Reels
- Checklist creativa bloccata
- Chat diretta con i 3 agenti (risposte simulate)
- Tab Outreach Coach marcata come modulo futuro

## Reset demo

In **Specifiche creative** → “Reset dati dimostrativi”, oppure cancella la chiave `devology-content-factory-v1` dal localStorage.
