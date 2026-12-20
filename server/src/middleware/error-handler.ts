import type { NextFunction, Request, Response } from 'express'

export class AppError extends Error {
  status: number
  code: string

  constructor(message: string, status = 500, code = 'INTERNAL_ERROR') {
    super(message)
    this.name = 'AppError'
    this.status = status
    this.code = code
  }
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({
    error: 'NOT_FOUND',
    message: 'Requested API endpoint does not exist.',
  })
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.status).json({
      error: err.code,
      message: err.message,
    })
    return
  }

  const isProd = process.env.NODE_ENV === 'production'
  const message =
    !isProd && err instanceof Error ? err.message : 'An unexpected server error occurred.'

  res.status(500).json({
    error: 'INTERNAL_ERROR',
    message,
  })
}
