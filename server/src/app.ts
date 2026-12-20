import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { env } from './config/env.js'
import { requireAuth, requireRole } from './middleware/auth.js'
import { errorHandler, notFoundHandler } from './middleware/error-handler.js'

export function createApp() {
  const app = express()

  app.use(helmet())
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || env.allowedOrigins.includes(origin)) {
          callback(null, true)
          return
        }
        callback(new Error('Origin not allowed by CORS policy'))
      },
      credentials: true,
    })
  )
  app.use(express.json({ limit: '1mb' }))

  // Public diagnostic health check — NEVER exposes key values or internal secrets.
  app.get('/api/health', (_req, res) => {
    res.json({
      service: 'logitrack-api',
      status: 'ok',
      supabaseConfigured: env.isSupabaseAdminConfigured,
      jwksConfigured: env.isJwksConfigured,
      timestamp: new Date().toISOString(),
    })
  })

  // Protected endpoint verifying end-to-end Supabase JWT + role profile loading
  app.get('/api/me', requireAuth, (req, res) => {
    res.json({ user: req.user })
  })

  // Example role-guarded endpoint confirming admin/manager authorization boundary
  app.get('/api/admin/ping', requireAuth, requireRole('admin', 'manager'), (_req, res) => {
    res.json({ status: 'authorized' })
  })

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
