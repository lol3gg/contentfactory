import type { AgentId, AgentProfile, AgentRuntime } from '../types'

export const AGENT_PROFILES: Record<AgentId, AgentProfile> = {
  'grok-master': {
    id: 'grok-master',
    name: 'Grok Bot',
    role: 'Master',
    subtitle: 'Coordina, dirige e smista le direttive',
    accent: '#1F6FEB',
  },
  'beauty-agent': {
    id: 'beauty-agent',
    name: 'Agente Beauty Suite',
    role: 'Operativo',
    subtitle: 'Produzione e revisione Beauty Suite',
    brandId: 'beauty-suite',
    accent: '#C02A56',
  },
  'manny-agent': {
    id: 'manny-agent',
    name: 'Agente Manny Flow',
    role: 'Operativo',
    subtitle: 'Produzione e revisione Manny Flow',
    brandId: 'manny-flow',
    accent: '#F37021',
  },
  'devology-agent': {
    id: 'devology-agent',
    name: 'Agente Devology',
    role: 'Operativo',
    subtitle: 'Produzione e revisione Devology System',
    brandId: 'devology',
    accent: '#e3342a',
  },
}

export function createInitialAgentRuntimes(): Record<AgentId, AgentRuntime> {
  const now = new Date().toISOString()
  return {
    'grok-master': {
      id: 'grok-master',
      status: 'idle',
      currentActivity: 'In ascolto — pronto a coordinare la giornata',
      lastUpdate: now,
      messages: [
        {
          id: 'gm-1',
          role: 'agent',
          at: now,
          content:
            'Sono Grok Bot Master. Dimmi priorità, brand o correzioni: smisto io agli agenti Beauty Suite, Manny Flow e Devology. [demo]',
        },
      ],
    },
    'beauty-agent': {
      id: 'beauty-agent',
      status: 'working',
      currentActivity: 'Allineo hook sul video “Agenda vuota? Ecco il fix”',
      lastUpdate: now,
      messages: [
        {
          id: 'ba-1',
          role: 'agent',
          at: now,
          content:
            'Qui gestisco Beauty Suite. Posso preparare angoli B2B per titolari di centri estetici o rifare un video in coda. [demo]',
        },
      ],
    },
    'manny-agent': {
      id: 'manny-agent',
      status: 'thinking',
      currentActivity: 'Valuto ritmo settimanale Manny Flow vs target 1–2/giorno',
      lastUpdate: now,
      messages: [
        {
          id: 'ma-1',
          role: 'agent',
          at: now,
          content:
            'Agente Manny Flow pronto. Parliamo di cantieri, preventivi, ore e contenuti per imprese edili. [demo]',
        },
      ],
    },
    'devology-agent': {
      id: 'devology-agent',
      status: 'working',
      currentActivity: 'Preparo il video “Excel + WhatsApp = caos” per PMI B2B',
      lastUpdate: now,
      messages: [
        {
          id: 'da-1',
          role: 'agent',
          at: now,
          content:
            'Agente Devology pronto. Lavoro su software su misura, gestionali, web app e automazioni AI per titolari di PMI stanchi del caos Excel/WhatsApp. Parli con chi sviluppa. [demo]',
        },
      ],
    },
  }
}
