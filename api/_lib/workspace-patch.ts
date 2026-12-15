import { loadWorkspaceState, saveWorkspaceState, workspaceServerReady } from './workspace-store.js'

export async function patchWorkspaceState(
  mutate: (state: Record<string, unknown>) => void,
): Promise<Record<string, unknown>> {
  if (!workspaceServerReady()) throw new Error('Supabase non configurato')
  const row = await loadWorkspaceState()
  const current = row?.state ?? {}
  const next = { ...current }
  mutate(next)
  await saveWorkspaceState(next)
  return next
}