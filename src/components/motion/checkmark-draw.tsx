import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { EASE_ENTERPRISE } from './motion-utils'

export interface CheckmarkDrawProps {
  className?: string
  strokeWidth?: number
}

/**
 * Checkmark Draw
 * Subtle stroke-reveal checkmark rendered strictly after an operation succeeds.
 */
export function CheckmarkDraw({ className, strokeWidth = 2.2 }: CheckmarkDrawProps) {
  const prefersReducedMotion = useReducedMotion()

  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={cn('h-3.5 w-3.5 shrink-0', className)}
    >
      <motion.path
        d="M3 8.5L6.5 12L13 4.5"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.28, ease: EASE_ENTERPRISE }
        }
      />
    </svg>
  )
}
