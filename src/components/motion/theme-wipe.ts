/**
 * Dark Mode Wipe
 * Triggers a smooth circular clip-path wipe from the theme toggle trigger using the
 * native View Transitions API. Falls back immediately when unsupported or when
 * prefers-reduced-motion is enabled (zero flashing or delay).
 */
type ViewTransitionDoc = Document & {
  startViewTransition?: (update: () => void) => {
    ready: Promise<void>
  }
}

export function runThemeWipe(params: {
  originX?: number
  originY?: number
  applyTheme: () => void
}): void {
  const { originX, originY, applyTheme } = params
  const doc = document as ViewTransitionDoc

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (reducedMotion || !doc.startViewTransition) {
    applyTheme()
    return
  }

  const x = originX ?? window.innerWidth - 48
  const y = originY ?? 28
  const maxRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  )

  const transition = doc.startViewTransition(() => {
    applyTheme()
  })

  transition.ready
    .then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${maxRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 360,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      )
    })
    .catch(() => {
      // Fallback safely if the browser cancels the transition
    })
}
