import { supabaseAdmin, supabaseConfigured } from './supabase-server.js'
import { workspaceId } from './server-env.js'

type WorkspacePayload = { state: Record<string, unknown>; updatedAt: number }

export function workspaceServerReady(): boolean {
  return supabaseConfigured()
}

export async function loadWorkspaceState(): Promise<WorkspacePayload | null> {
  if (!supabaseConfigured()) return null
  const { data, error } = await supabaseAdmin()
    .from('cf_workspace')
    .select('state, updated_at')
    .eq('workspace_id', workspaceId())
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  return {
    state: data.state as Record<string, unknown>,
    updatedAt: new Date(data.updated_at).getTime(),
  }
}

export async function saveWorkspaceState(state: Record<string, unknown>): Promise<void> {
  if (!supabaseConfigured()) throw new Error('SUPABASE non configurato')
  const now = new Date().toISOString()
  const { error } = await supabaseAdmin().from('cf_workspace').upsert(
    {
      workspace_id: workspaceId(),
      state,
      updated_at: now,
    },
    { onConflict: 'workspace_id' },
  )
  if (error) throw error
}