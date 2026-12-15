import type { FactoryState } from '../types'
import { restoreFactoryState, stateForPersistence } from './storage'

type WorkspacePayload = { state: FactoryState; updatedAt: number }

let adminMode: boolean | null = null

export async function workspaceUsesAdminSync(): Promise<boolean> {
  if (adminMode !== null) return adminMode
  try {
    const res = await fetch('/api/workspace/status')
    if (!res.ok) {
      adminMode = false
      return false
    }
    const data = (await res.json()) as { admin?: boolean }
    adminMode = Boolean(data.admin)
    return adminMode
  } catch {
    adminMode = false
    return false
  }
}

export async function loadFactoryStateViaWorkspaceApi(): Promise<FactoryState | null> {
  const res = await fetch('/api/workspace', { method: 'GET' })
  if (res.status === 503) return null
  if (!res.ok) throw new Error(`workspace load ${res.status}`)
  const data = (await res.json()) as WorkspacePayload | null
  if (!data?.state) return null
  return restoreFactoryState(data.state)
}

export async function pushFactoryStateViaWorkspaceApi(state: FactoryState): Promise<void> {
  const res = await fetch('/api/workspace', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ state: stateForPersistence(state) }),
  })
  if (!res.ok) throw new Error(`workspace save ${res.status}`)
}

export function subscribeFactoryStateViaWorkspaceApi(
  onRemote: (state: FactoryState | null) => void,
  onError?: (err: unknown) => void,
): (() => void) | null {
  let lastUpdated = 0
  let stopped = false

  const tick = async () => {
    if (stopped) return
    try {
      const res = await fetch('/api/workspace', { method: 'GET' })
      if (!res.ok) return
      const data = (await res.json()) as WorkspacePayload | null
      if (!data?.state) return
      if (data.updatedAt && data.updatedAt <= lastUpdated) return
      lastUpdated = data.updatedAt ?? 0
      const restored = restoreFactoryState(data.state)
      if (restored) onRemote(restored)
    } catch (err) {
      onError?.(err)
    }
  }

  void tick()
  const id = setInterval(() => void tick(), 2500)
  return () => {
    stopped = true
    clearInterval(id)
  }
}
