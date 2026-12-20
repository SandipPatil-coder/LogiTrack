import * as React from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertCircle, AlertTriangle, Info, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CheckmarkDraw } from './checkmark-draw'
import { EASE_ENTERPRISE } from './motion-utils'

export type ToastVariant = 'success' | 'warning' | 'error' | 'info'

export interface ToastInput {
  id?: string
  title: string
  description?: string
  variant?: ToastVariant
  /** Set true (or durationMs: 0) for messages that require user dismissal/attention. */
  persistent?: boolean
  durationMs?: number
  action?: {
    label: string
    onClick: () => void
  }
}

export interface ToastRecord extends ToastInput {
  id: string
  variant: ToastVariant
  createdAt: number
}

/**
 * Pure deduplication helper: suppresses identical active messages within the stack
 * and keeps at most `maxItems` visible toasts so operations never get buried.
 */
export function enqueueToast(
  current: ToastRecord[],
  incoming: ToastInput,
  maxItems = 4
): ToastRecord[] {
  const variant = incoming.variant ?? 'info'
  const signature = `${variant}::${incoming.title}::${incoming.description ?? ''}`
  const exists = current.some(
    (t) => `${t.variant}::${t.title}::${t.description ?? ''}` === signature
  )
  if (exists) return current

  const record: ToastRecord = {
    ...incoming,
    id: incoming.id ?? `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    variant,
    createdAt: Date.now(),
  }

  return [...current, record].slice(-maxItems)
}

interface ToastContextValue {
  toast: (input: ToastInput) => void
  dismissToast: (id: string) => void
}

const ToastContext = React.createContext<ToastContextValue | null>(null)

const VARIANT_META: Record<
  ToastVariant,
  { borderClass: string; iconClass: string; barClass: string }
> = {
  success: {
    borderClass: 'border-status-success-border',
    iconClass: 'text-status-success',
    barClass: 'bg-status-success',
  },
  warning: {
    borderClass: 'border-status-warning-border',
    iconClass: 'text-status-warning',
    barClass: 'bg-status-warning',
  },
  error: {
    borderClass: 'border-status-danger-border',
    iconClass: 'text-status-danger',
    barClass: 'bg-status-danger',
  },
  info: {
    borderClass: 'border-line-strong',
    iconClass: 'text-status-info',
    barClass: 'bg-status-info',
  },
}

function ToastItem({
  item,
  onDismiss,
}: {
  item: ToastRecord
  onDismiss: (id: string) => void
}) {
  const prefersReducedMotion = useReducedMotion()
  const meta = VARIANT_META[item.variant]
  const isPersistent = Boolean(item.persistent || item.durationMs === 0 || item.variant === 'error')

  React.useEffect(() => {
    if (isPersistent) return
    const delay = item.durationMs ?? 4200
    const timer = window.setTimeout(() => onDismiss(item.id), delay)
    return () => window.clearTimeout(timer)
  }, [item.id, item.durationMs, isPersistent, onDismiss])

  return (
    <motion.div
      layout={!prefersReducedMotion}
      role={item.variant === 'error' ? 'alert' : 'status'}
      aria-live={item.variant === 'error' ? 'assertive' : 'polite'}
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 }}
      transition={{ duration: 0.2, ease: EASE_ENTERPRISE }}
      className={cn(
        'pointer-events-auto relative flex w-full items-start gap-2.5 overflow-hidden rounded-md border bg-surface p-3 shadow-popover',
        meta.borderClass
      )}
    >
      <span
        aria-hidden="true"
        className={cn('absolute inset-y-0 left-0 w-[3px]', meta.barClass)}
      />

      <div className={cn('mt-0.5 pl-1 shrink-0', meta.iconClass)}>
        {item.variant === 'success' && <CheckmarkDraw className="h-4 w-4" />}
        {item.variant === 'warning' && <AlertTriangle className="h-4 w-4" aria-hidden="true" />}
        {item.variant === 'error' && <AlertCircle className="h-4 w-4" aria-hidden="true" />}
        {item.variant === 'info' && <Info className="h-4 w-4" aria-hidden="true" />}
      </div>

      <div className="min-w-0 flex-1">
        <div className="text-[12.5px] font-semibold leading-4 text-ink">{item.title}</div>
        {item.description && (
          <p className="mt-0.5 text-[11.5px] leading-4 text-ink-secondary">
            {item.description}
          </p>
        )}
        {item.action && (
          <button
            type="button"
            onClick={() => {
              item.action?.onClick()
              onDismiss(item.id)
            }}
            className="mt-1.5 text-[11.5px] font-semibold text-ink underline underline-offset-2 hover:text-ink-secondary"
          >
            {item.action.label}
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => onDismiss(item.id)}
        aria-label="Dismiss notification"
        className="shrink-0 rounded-sm p-0.5 text-ink-tertiary transition-colors hover:bg-surface-subtle hover:text-ink"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </motion.div>
  )
}

/**
 * Toast Stack
 * Accessible stacked notifications with deduplication, semantic variants,
 * automatic dismissal for non-critical notices, and persistence for errors.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastRecord[]>([])

  const toast = React.useCallback((input: ToastInput) => {
    setToasts((prev) => enqueueToast(prev, input))
  }, [])

  const dismissToast = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const value = React.useMemo<ToastContextValue>(
    () => ({ toast, dismissToast }),
    [toast, dismissToast]
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-label="Notifications"
        className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[356px] max-w-[calc(100vw-32px)] flex-col gap-2"
      >
        <AnimatePresence initial={false}>
          {toasts.map((item) => (
            <ToastItem key={item.id} item={item} onDismiss={dismissToast} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx
}
