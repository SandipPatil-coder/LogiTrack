import { describe, expect, it } from 'vitest'
import type { Request, Response } from 'express'
import { extractBearerToken, requireRole } from './auth.js'
import { AppError } from './error-handler.js'

describe('backend auth helpers', () => {
  it('extracts valid Bearer tokens and rejects malformed headers', () => {
    expect(extractBearerToken('Bearer abc.def.ghi')).toBe('abc.def.ghi')
    expect(extractBearerToken('bearer token-123')).toBe('token-123')
    expect(extractBearerToken('Basic abc')).toBeNull()
    expect(extractBearerToken('Bearer')).toBeNull()
    expect(extractBearerToken(undefined)).toBeNull()
  })

  it('allows authorized roles and rejects unauthorized roles', () => {
    const middleware = requireRole('admin', 'manager')
    let capturedError: unknown = null

    const allowedReq = {
      user: { id: 'u1', role: 'manager', fullName: 'Manager User' },
    } as Request
    middleware(allowedReq, {} as Response, (err?: unknown) => {
      capturedError = err ?? null
    })
    expect(capturedError).toBeNull()

    const deniedReq = {
      user: { id: 'u2', role: 'driver', fullName: 'Driver User' },
    } as Request
    middleware(deniedReq, {} as Response, (err?: unknown) => {
      capturedError = err ?? null
    })
    expect(capturedError).toBeInstanceOf(AppError)
    expect((capturedError as AppError).status).toBe(403)
  })
})
