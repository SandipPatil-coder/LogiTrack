import * as React from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'
import { useIsTouchDevice } from './motion-utils'

export interface VelocityTiltProps {
  children: React.ReactNode
  className?: string
  maxTiltDeg?: number
}

/**
 * I. Velocity Tilt
 * Restrained velocity-sensitive micro-tilt strictly for selected overview surfaces.
 * Never use on data tables, forms, or navigation. Disabled on touch and reduced motion.
 */
export function VelocityTilt({
  children,
  className,
  maxTiltDeg = 2.2,
}: VelocityTiltProps) {
  const prefersReducedMotion = useReducedMotion()
  const isTouch = useIsTouchDevice()
  const ref = React.useRef<HTMLDivElement>(null)
  const rawRotateX = useMotionValue(0)
  const rawRotateY = useMotionValue(0)
  const rotateX = useSpring(rawRotateX, { stiffness: 260, damping: 24, mass: 0.5 })
  const rotateY = useSpring(rawRotateY, { stiffness: 260, damping: 24, mass: 0.5 })
  const disabled = Boolean(prefersReducedMotion || isTouch)

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (disabled || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const px = (event.clientX - rect.left) / rect.width - 0.5
    const py = (event.clientY - rect.top) / rect.height - 0.5
    rawRotateX.set(-py * maxTiltDeg * 2)
    rawRotateY.set(px * maxTiltDeg * 2)
  }

  const handleMouseLeave = () => {
    rawRotateX.set(0)
    rawRotateY.set(0)
  }

  if (disabled) {
    return <div className={className}>{children}</div>
  }

  return (
    <div style={{ perspective: 900 }} className={className}>
      <motion.div
        ref={ref}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className="h-full w-full"
      >
        {children}
      </motion.div>
    </div>
  )
}
