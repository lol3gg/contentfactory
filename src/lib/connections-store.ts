import { SERVICES, type ServiceDef, type ServiceId } from '../data/connections'

export interface ConnEntry {
  values: Record<string, string>
  demo: boolean
  savedAt: string | null
}
export type ConnStore = Record<ServiceId, ConnEntry>
export type ConnStatus = 'connected' | 'demo' | 'off'

const KEY = 'devology-cf-connections-v1'

export const STATUS_TEXT: Record<ConnStatus, string> = {
  connected: 'Connesso',
  demo: 'Modalità demo',
  off: 'Non connesso',
}

function defaults(): ConnStore {
  const out = {} as ConnStore
  for (const s of SERVICES) out[s.id] = { values: {}, demo: true, savedAt: null }
  return out
}

export function loadConnections(): ConnStore {
  const base = defaults()
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return base
    const parsed = JSON.parse(raw) as Partial<ConnStore>
    for (const s of SERVICES) if (parsed[s.id]) base[s.id] = { ...base[s.id], ...parsed[s.id] }
    return base
  } catch {
    return base
  }
}

export function saveConnections(store: ConnStore): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(store))
  } catch {
    // ignore
  }
}

/** Connesso = tutti i campi salvati. Nessuna chiamata esterna: la verifica live arriva col backend/OAuth. */
export function connectionStatus(def: ServiceDef, entry: ConnEntry): ConnStatus {
  const complete = def.fields.every((f) => (entry.values[f.key] ?? '').trim().length > 0)
  if (complete) return 'connected'
  return entry.demo ? 'demo' : 'off'
}
