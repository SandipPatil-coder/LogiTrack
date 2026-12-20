import * as React from 'react'
import { useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'

export interface HoldToConfirmProps {
  label: string
  holdingLabel?: string
  completedLabel?: string
  holdDurationMs?: number
  onConfirm: () => void
  className?: string
  disabled?: boolean
}

/**
 * B. Hold to Confirm
 * Reserved strictly for destructive or irreversible operations.
 * Clearly communicates the hold duration and renders live progress fill.
 */
export function HoldToConfirm({
  label,
  holdingLabel = 'Keep holding…',
  completedLabel = 'Confirmed',
  holdDurationMs = 1100,
  onConfirm,
  className,
  disabled = false,
}: HoldToConfirmProps) {
  const prefersReducedMotion = useReducedMotion()
  const [progress, setProgress] = React.useState(0)
  const [state, setState] = React.useState<'idle' | 'holding' | 'done'>('idle')
  const frameRef = React.useRef<number | null>(null)
  const startRef = React.useRef<number | null>(null)
  const doneTimeoutRef = React.useRef<number | null>(null)

  const clearTimers = React.useCallback(() => {
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current)
      frameRef.current = null
    }
    startRef.current = null
  }, [])

  React.useEffect(() => {
    return () => {
      clearTimers()
      if (doneTimeoutRef.current !== null) window.clearTimeout(doneTimeoutRef.current)
    }
  }, [clearTimers])

  const startHold = () => {
    if (disabled || state === 'done') return
    setState('holding')
    startRef.current = performance.now()

    const step = (now: number) => {
      if (startRef.current === null) return
      const elapsed = now - startRef.current
      const pct = Math.min(1, elapsed / holdDurationMs)
      setProgress(pct)
      if (pct >= 1) {
        clearTimers()
        setState('done')
        onConfirm()
        doneTimeoutRef.current = window.setTimeout(() => {
          setState('idle')
          setProgress(0)
        }, 1200)
        return
      }
      frameRef.current = requestAnimationFrame(step)
    }

    frameRef.current = requestAnimationFrame(step)
  }

  const cancelHold = () => {
    if (state === 'done') return
    clearTimers()
    setState('idle')
    setProgress(0)
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={startHold}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault()
          startHold()
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          cancelHold()
        }
      }}
      aria-label={`${label} (hold for ${(holdDurationMs / 1000).toFixed(1)} seconds to confirm)`}
      className={cn(
        'relative inline-flex h-8 items-center justify-center overflow-hidden rounded-md border border-status-danger-border bg-surface px-3 text-[13px] font-medium text-status-danger shadow-sm transition-colors select-none touch-none hover:bg-status-danger-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-status-danger disabled:cursor-not-allowed disabled:opacity-50',
        state === 'done' && 'border-status-danger bg-status-danger text-white',
        className
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 bg-status-danger/15"
        style={{
          width: `${progress * 100}%`,
          transition:
            state === 'holding' || prefersReducedMotion ? 'none' : 'width 160ms ease-out',
        }}
      />
      <span className="relative z-10 flex items-center gap-1.5">
        {state === 'done' ? completedLabel : state === 'holding' ? holdingLabel : label}
        {state === 'idle' && (
          <span className="text-[11px] font-normal text-status-danger/75 tabular-nums">
            ({(holdDurationMs / 1000).toFixed(1)}s)
          </span>
        )}
      </span>
    </button>
  )
}
