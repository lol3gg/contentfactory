import { loadWorkspaceState as loadPayload } from './workspace-store.js'

export async function loadWorkspaceState(): Promise<Record<string, unknown> | null> {
  const row = await loadPayload()
  return row?.state ?? null
}