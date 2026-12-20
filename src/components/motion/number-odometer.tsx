import * as React from 'react'
import { animate, useReducedMotion } from 'framer-motion'
import { EASE_ENTERPRISE } from './motion-utils'

export interface NumberOdometerProps {
  value: number
  format?: (val: number) => string
  className?: string
}

/**
 * Number Odometer
 * Restrained counting transition that runs ONLY when `value` genuinely changes
 * after initial mount. Never counts up repeatedly on page load or re-renders.
 */
export function NumberOdometer({
  value,
  format = (v) => String(Math.round(v)),
  className,
}: NumberOdometerProps) {
  const prefersReducedMotion = useReducedMotion()
  const [displayValue, setDisplayValue] = React.useState(value)
  const prevValueRef = React.useRef(value)
  const mountedRef = React.useRef(false)

  React.useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true
      prevValueRef.current = value
      setDisplayValue(value)
      return
    }

    if (prevValueRef.current === value) return

    if (prefersReducedMotion) {
      prevValueRef.current = value
      setDisplayValue(value)
      return
    }

    const from = prevValueRef.current
    prevValueRef.current = value

    const controls = animate(from, value, {
      duration: 0.42,
      ease: EASE_ENTERPRISE,
      onUpdate: (latest) => setDisplayValue(latest),
      onComplete: () => setDisplayValue(value),
    })

    return () => controls.stop()
  }, [value, prefersReducedMotion])

  return <span className={className}>{format(displayValue)}</span>
}
