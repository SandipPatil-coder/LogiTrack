import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { env } from './env.js'

/**
 * Trusted server-side Supabase client initialized with SUPABASE_SECRET_KEY.
 * Strictly NEVER import this file into frontend code or expose the key in logs/responses.
 */
export const supabaseAdmin: SupabaseClient | null = env.isSupabaseAdminConfigured
  ? createClient(env.SUPABASE_URL!, env.SUPABASE_SECRET_KEY!, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null

export function requireSupabaseAdmin(): SupabaseClient {
  if (!supabaseAdmin) {
    throw new Error(
      'Supabase backend credentials are not configured yet. Copy server/.env.example to server/.env and set real keys.'
    )
  }
  return supabaseAdmin
}
