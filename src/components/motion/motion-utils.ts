import * as React from 'react'

/** Shared, restrained enterprise easing curve (linear-meets-crisp deceleration) */
export const EASE_ENTERPRISE = [0.22, 1, 0.36, 1] as const

export const DURATION = {
  fast: 0.14,
  base: 0.2,
  slow: 0.28,
} as const

/** Detects touch/coarse pointer devices so pointer-only effects (Magnetic, Tilt) stay off. */
export function useIsTouchDevice(): boolean {
  const [isTouch, setIsTouch] = React.useState(false)

  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const query = window.matchMedia('(pointer: coarse)')
    const update = () => setIsTouch(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  return isTouch
}
