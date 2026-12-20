import * as React from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'
import { useIsTouchDevice } from './motion-utils'

export interface MagneticButtonProps {
  children: React.ReactNode
  className?: string
  strength?: number
}

/**
 * C. Magnetic Button
 * Very restrained pointer-responsive movement for high-priority desktop actions only.
 * Automatically disabled on touch devices and when prefers-reduced-motion is enabled.
 */
export function MagneticButton({ children, className, strength = 0.16 }: MagneticButtonProps) {
  const prefersReducedMotion = useReducedMotion()
  const isTouch = useIsTouchDevice()
  const ref = React.useRef<HTMLDivElement>(null)
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const x = useSpring(rawX, { stiffness: 320, damping: 24, mass: 0.4 })
  const y = useSpring(rawY, { stiffness: 320, damping: 24, mass: 0.4 })

  const disabled = Boolean(prefersReducedMotion || isTouch)

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (disabled || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const offsetX = event.clientX - (rect.left + rect.width / 2)
    const offsetY = event.clientY - (rect.top + rect.height / 2)
    const maxOffset = 4
    rawX.set(Math.max(-maxOffset, Math.min(maxOffset, offsetX * strength)))
    rawY.set(Math.max(-maxOffset, Math.min(maxOffset, offsetY * strength)))
  }

  const handleMouseLeave = () => {
    rawX.set(0)
    rawY.set(0)
  }

  if (disabled) {
    return <div className={className}>{children}</div>
  }

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ x, y }}
      className={className}
    >
      {children}
    </motion.div>
  )
}
