import type { AgentId } from '../types'

/**
 * Mock agent API layer — swap `sendAgentMessage` body with a real endpoint later.
 * Contract stays stable: { agentId, message } → { reply, activity }
 */
export interface AgentReply {
  reply: string
  activity: string
}

const REPLY_BANK: Record<AgentId, (message: string) => AgentReply> = {
  'grok-master': (message) => {
    const lower = message.toLowerCase()
    if (lower.includes('beauty')) {
      return {
        reply:
          'Ricevuto. Smisto all’Agente Beauty Suite: priorità su hook e checklist lead-in audio. Ti aggiorno quando il draft rientra in revisione. [demo]',
        activity: 'Direttiva inviata → Agente Beauty Suite',
      }
    }
    if (lower.includes('manny') || lower.includes('cantiere')) {
      return {
        reply:
          'Ok. Coordino Agente Manny Flow su angolo cantiere/costi. Mantengo il ritmo 1–2 verticali/giorno. [demo]',
        activity: 'Direttiva inviata → Agente Manny Flow',
      }
    }
    if (lower.includes('devology') || lower.includes('pmi') || lower.includes('automaz')) {
      return {
        reply:
          'Ricevuto. Smisto all’Agente Devology: tono diretto, software su misura e automazioni AI per PMI. Checklist 2D + lead-in 0,5s. [demo]',
        activity: 'Direttiva inviata → Agente Devology',
      }
    }
    return {
      reply:
        'Chiaro. Allineo la coda multi-brand e assegno i task agli agenti operativi. Dimmi se vuoi priorità Beauty Suite, Manny Flow o Devology oggi. [demo]',
      activity: 'Allineo priorità giornaliere multi-brand',
    }
  },
  'beauty-agent': (message) => {
    const lower = message.toLowerCase()
    if (lower.includes('rifai') || lower.includes('hook')) {
      return {
        reply:
          'Ok, rifaccio l’apertura con tipografia più aggressiva nei primi 2s e rispetto lead-in 0,5s. Torna in coda “in revisione”. [demo]',
        activity: 'Rifacimento hook Beauty Suite in corso',
      }
    }
    return {
      reply:
        'Annotato. Preparo angolo B2B per titolari di centri estetici in stile editoriale 2D (niente foto). Ti chiedo conferma prima di spingere in approvazione. [demo]',
      activity: 'Concept Beauty Suite in elaborazione',
    }
  },
  'devology-agent': (message) => {
    const lower = message.toLowerCase()
    if (lower.includes('rifai') || lower.includes('hook')) {
      return {
        reply:
          'Ok, rifaccio l’hook: tipografia cinetica più netta, scontrino Excel nei primi 2s, lead-in voce a 0,5s. Niente foto. Torna in revisione. [demo]',
        activity: 'Rifacimento hook Devology in corso',
      }
    }
    if (lower.includes('preventiv') || lower.includes('prezzo')) {
      return {
        reply:
          'Chiaro. Angolo trasparenza: analisi gratuita → preventivo scritto con prezzo e tempi. Tono diretto, come da sito Devology. [demo]',
        activity: 'Concept trust/preventivo Devology',
      }
    }
    return {
      reply:
        'Ricevuto. Preparo un verticale 2D editoriale per PMI su software su misura, gestionali e automazioni AI. Target: chi è stanco di Excel/WhatsApp. [demo]',
      activity: 'Concept Devology in elaborazione',
    }
  },
  'manny-agent': (message) => {
    const lower = message.toLowerCase()
    if (lower.includes('approva') || lower.includes('pubblica')) {
      return {
        reply:
          'Perfetto: preparo caption/hashtag per IG Reels, TikTok e FB Reels e segno lo stato piattaforma per piattaforma. [demo]',
        activity: 'Preparo distribuzione Manny Flow (3 piattaforme)',
      }
    }
    return {
      reply:
        'Capito. Lavoro su visual griglia + timbri cantiere, tono diretto al titolare edile. Aggiorno attività live appena ho il primo cut. [demo]',
      activity: 'Produzione motion Manny Flow',
    }
  },
}

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function sendAgentMessage(agentId: AgentId, message: string): Promise<AgentReply> {
  await delay(900 + Math.random() * 700)
  return REPLY_BANK[agentId](message)
}
