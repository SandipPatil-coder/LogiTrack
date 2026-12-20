import * as React from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { DURATION, EASE_ENTERPRISE } from './motion-utils'

export interface SkeletonHandoffProps {
  loading: boolean
  skeleton: React.ReactNode
  children: React.ReactNode
  className?: string
}

/**
 * E. Skeleton Handoff
 * Smoothly cross-fades from a layout-matched skeleton placeholder to loaded content.
 */
export function SkeletonHandoff({
  loading,
  skeleton,
  children,
  className,
}: SkeletonHandoffProps) {
  const prefersReducedMotion = useReducedMotion()

  if (prefersReducedMotion) {
    return <div className={className}>{loading ? skeleton : children}</div>
  }

  return (
    <div className={className}>
      <AnimatePresence mode="wait" initial={false}>
        {loading ? (
          <motion.div
            key="skeleton"
            initial={{ opacity: 0.7 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: DURATION.fast, ease: EASE_ENTERPRISE }}
          >
            {skeleton}
          </motion.div>
        ) : (
          <motion.div
            key="content"
            initial={{ opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DURATION.base, ease: EASE_ENTERPRISE }}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
