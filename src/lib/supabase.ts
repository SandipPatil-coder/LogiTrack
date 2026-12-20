import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as
  | string
  | undefined

const hasValidUrl = Boolean(supabaseUrl && supabaseUrl.startsWith('https://'))
const hasValidKey = Boolean(
  supabasePublishableKey &&
    !supabasePublishableKey.startsWith('your_') &&
    supabasePublishableKey.length > 10
)

/**
 * True only when real frontend Supabase credentials are provided via `.env.local`.
 * Never hardcode or commit real keys in source files.
 */
export const isSupabaseConfigured = hasValidUrl && hasValidKey

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabasePublishableKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null

export async function getAccessToken(): Promise<string | null> {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  return data.session?.access_token ?? null
}
