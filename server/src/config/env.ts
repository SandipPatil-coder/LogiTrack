import dotenv from 'dotenv'
import { z } from 'zod'

dotenv.config()

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  SUPABASE_URL: z.string().optional(),
  SUPABASE_PUBLISHABLE_KEY: z.string().optional(),
  SUPABASE_SECRET_KEY: z.string().optional(),
  SUPABASE_JWKS_URL: z.string().optional(),
})

const parsed = envSchema.safeParse(process.env)
if (!parsed.success) {
  throw new Error(`Invalid backend environment configuration: ${parsed.error.message}`)
}

function isRealValue(value?: string): value is string {
  return Boolean(value && value.trim().length > 10 && !value.trim().startsWith('your_'))
}

export const env = {
  ...parsed.data,
  allowedOrigins: parsed.data.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  isSupabaseAdminConfigured:
    isRealValue(parsed.data.SUPABASE_URL) &&
    isRealValue(parsed.data.SUPABASE_SECRET_KEY),
  isJwksConfigured:
    Boolean(parsed.data.SUPABASE_JWKS_URL?.startsWith('https://')) &&
    Boolean(parsed.data.SUPABASE_URL?.startsWith('https://')),
}
