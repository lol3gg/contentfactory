import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { supabaseServiceRoleKey, supabaseUrl } from './server-env.js'

export function supabaseConfigured(): boolean {
  return Boolean(supabaseUrl() && supabaseServiceRoleKey())
}

let client: SupabaseClient | null = null

export function supabaseAdmin(): SupabaseClient {
  if (!supabaseConfigured()) {
    throw new Error('SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY mancanti')
  }
  if (!client) {
    client = createClient(supabaseUrl(), supabaseServiceRoleKey(), {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  }
  return client
}