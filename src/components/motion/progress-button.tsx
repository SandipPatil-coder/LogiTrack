import * as React from 'react'
import { Loader2, AlertCircle } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Button, type ButtonProps } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { CheckmarkDraw } from './checkmark-draw'
import { DURATION, EASE_ENTERPRISE } from './motion-utils'

export type ActionState = 'idle' | 'loading' | 'success' | 'error'

export interface ProgressButtonProps extends Omit<ButtonProps, 'onClick'> {
  state?: ActionState
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void | Promise<unknown>
  loadingLabel?: string
  successLabel?: string
  errorLabel?: string
  resetDelayMs?: number
}

/**
 * F. Button to Progress
 * Idle -> Processing -> Success / Error with duplicate-submission guard.
 * Never shows success before the actual async action resolves.
 */
export function ProgressButton({
  children,
  state: controlledState,
  onClick,
  loadingLabel = 'Processing…',
  successLabel = 'Done',
  errorLabel = 'Failed',
  resetDelayMs = 1500,
  disabled,
  className,
  variant = 'default',
  ...props
}: ProgressButtonProps) {
  const prefersReducedMotion = useReducedMotion()
  const [internalState, setInternalState] = React.useState<ActionState>('idle')
  const timerRef = React.useRef<number | null>(null)
  const isControlled = controlledState !== undefined
  const currentState = isControlled ? controlledState : internalState

  React.useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    if (currentState === 'loading' || !onClick) return
    if (isControlled) {
      onClick(e)
      return
    }
    try {
      const result = onClick(e)
      if (result && typeof (result as Promise<unknown>).then === 'function') {
        setInternalState('loading')
        await result
        setInternalState('success')
        timerRef.current = window.setTimeout(() => setInternalState('idle'), resetDelayMs)
      }
    } catch {
      setInternalState('error')
      timerRef.current = window.setTimeout(() => setInternalState('idle'), resetDelayMs + 500)
    }
  }

  const effectiveVariant =
    currentState === 'error' ? 'destructive' : variant

  const content = (
    <span className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap leading-none">
      {currentState === 'loading' && (
        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
      )}
      {currentState === 'success' && <CheckmarkDraw />}
      {currentState === 'error' && (
        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
        {currentState === 'loading'
          ? loadingLabel
          : currentState === 'success'
            ? successLabel
            : currentState === 'error'
              ? errorLabel
              : children}
      </span>
    </span>
  )

  return (
    <Button
      {...props}
      variant={effectiveVariant}
      disabled={disabled || currentState === 'loading'}
      aria-busy={currentState === 'loading'}
      onClick={handleClick}
      className={cn(
        'relative overflow-hidden whitespace-nowrap transition-colors',
        currentState === 'success' &&
          'border-status-success bg-status-success text-white hover:bg-status-success',
        className
      )}
    >
      {prefersReducedMotion ? (
        content
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={currentState}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: DURATION.fast, ease: EASE_ENTERPRISE }}
            className="inline-flex items-center"
          >
            {content}
          </motion.span>
        </AnimatePresence>
      )}
    </Button>
  )
}
