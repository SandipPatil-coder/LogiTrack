import type { NextFunction, Request, Response } from 'express'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import { env } from '../config/env.js'
import { supabaseAdmin } from '../config/supabase.js'
import { AppError } from './error-handler.js'

export type AppRole = 'admin' | 'manager' | 'office_employee' | 'driver'

export interface AuthenticatedUser {
  id: string
  email?: string
  role: AppRole
  fullName: string
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser
    }
  }
}

let cachedJwks: ReturnType<typeof createRemoteJWKSet> | null = null

function getJwks(): ReturnType<typeof createRemoteJWKSet> {
  if (!env.SUPABASE_JWKS_URL || !env.SUPABASE_JWKS_URL.startsWith('https://')) {
    throw new AppError(
      'SUPABASE_JWKS_URL is not configured on the server.',
      503,
      'AUTH_NOT_CONFIGURED'
    )
  }
  if (!cachedJwks) {
    cachedJwks = createRemoteJWKSet(new URL(env.SUPABASE_JWKS_URL))
  }
  return cachedJwks
}

export function extractBearerToken(headerValue?: string): string | null {
  if (!headerValue) return null
  const [scheme, token] = headerValue.trim().split(/\s+/)
  if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) return null
  return token
}

/**
 * Verifies the Supabase Auth JWT signature, issuer, audience, and expiry
 * against SUPABASE_JWKS_URL, then loads the user's active role from PostgreSQL.
 */
export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractBearerToken(req.headers.authorization)
    if (!token) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED')
    }

    if (!env.isJwksConfigured || !supabaseAdmin) {
      throw new AppError(
        'Backend authentication service is not configured yet.',
        503,
        'AUTH_NOT_CONFIGURED'
      )
    }

    const issuer = `${env.SUPABASE_URL!.replace(/\/+$/, '')}/auth/v1`
    const { payload } = await jwtVerify(token, getJwks(), {
      issuer,
      audience: 'authenticated',
    })

    const userId = payload.sub
    if (!userId) {
      throw new AppError('Token missing subject identifier.', 401, 'INVALID_TOKEN')
    }

    const { data: profile, error } = await supabaseAdmin
      .from('profiles')
      .select('id, role_code, full_name, is_active')
      .eq('id', userId)
      .single()

    if (error || !profile || !profile.is_active) {
      throw new AppError('Account profile is inactive or unavailable.', 403, 'FORBIDDEN')
    }

    req.user = {
      id: profile.id,
      email: typeof payload.email === 'string' ? payload.email : undefined,
      role: profile.role_code as AppRole,
      fullName: profile.full_name,
    }
    next()
  } catch (err) {
    if (err instanceof AppError) {
      next(err)
      return
    }
    next(new AppError('Invalid or expired authentication token.', 401, 'INVALID_TOKEN'))
  }
}

export function requireRole(...allowedRoles: AppRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'))
      return
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          'You do not have permission to perform this action.',
          403,
          'INSUFFICIENT_ROLE'
        )
      )
      return
    }
    next()
  }
}
