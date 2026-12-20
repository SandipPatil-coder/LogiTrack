import * as React from 'react'
import * as SwitchPrimitive from '@radix-ui/react-switch'
import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'

export interface ToggleSquashProps
  extends React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root> {
  label?: string
}

/**
 * A. Toggle Squash
 * Subtle squash-and-release thumb motion on toggle without delaying the actual state change.
 */
export const ToggleSquash = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitive.Root>,
  ToggleSquashProps
>(({ className, checked, defaultChecked, onCheckedChange, label, ...props }, ref) => {
  const prefersReducedMotion = useReducedMotion()
  const [isPressed, setIsPressed] = React.useState(false)
  const [internalChecked, setInternalChecked] = React.useState(defaultChecked ?? false)
  const isControlled = checked !== undefined
  const active = isControlled ? checked : internalChecked

  const handleCheckedChange = (next: boolean) => {
    if (!isControlled) setInternalChecked(next)
    onCheckedChange?.(next)
  }

  return (
    <SwitchPrimitive.Root
      ref={ref}
      checked={active}
      onCheckedChange={handleCheckedChange}
      onPointerDown={() => setIsPressed(true)}
      onPointerUp={() => setIsPressed(false)}
      onPointerLeave={() => setIsPressed(false)}
      onPointerCancel={() => setIsPressed(false)}
      aria-label={label}
      className={cn(
        'peer relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-rail focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:opacity-50',
        active ? 'bg-brand' : 'bg-line-strong',
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb asChild>
        <motion.span
          layout={!prefersReducedMotion}
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  width: isPressed ? 20 : 16,
                  x: active ? (isPressed ? 13 : 17) : 1,
                }
          }
          transition={{
            type: 'spring',
            stiffness: 600,
            damping: 32,
          }}
          className="pointer-events-none block h-4 rounded-full bg-white dark:bg-[#0f1623] shadow-sm"
          style={
            prefersReducedMotion
              ? {
                  width: 16,
                  transform: `translateX(${active ? 17 : 1}px)`,
                }
              : undefined
          }
        />
      </SwitchPrimitive.Thumb>
    </SwitchPrimitive.Root>
  )
})
ToggleSquash.displayName = 'ToggleSquash'
