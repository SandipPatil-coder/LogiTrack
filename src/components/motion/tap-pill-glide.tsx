import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'

export interface TapPillOption<T extends string> {
  value: T
  label: string
  count?: number
}

export interface TapPillGlideProps<T extends string> {
  options: TapPillOption<T>[]
  value: T
  onChange: (value: T) => void
  layoutId: string
  ariaLabel: string
  size?: 'sm' | 'md'
  className?: string
}

/**
 * D. Tap Pill Glide
 * Smooth sliding active indicator for compact segmented controls and filter selections.
 * Selected state remains unmistakable even when animations are disabled.
 */
export function TapPillGlide<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  ariaLabel,
  size = 'sm',
  className,
}: TapPillGlideProps<T>) {
  const prefersReducedMotion = useReducedMotion()

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-md border border-line bg-surface-subtle p-0.5 scrollbar-thin',
        className
      )}
    >
      {options.map((opt) => {
        const isActive = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(opt.value)}
            className={cn(
              'relative inline-flex shrink-0 items-center gap-1.5 rounded-[4px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-rail/50',
              size === 'sm' ? 'h-6 px-2 text-xs' : 'h-7 px-2.5 text-[12.5px]',
              isActive ? 'text-ink' : 'text-ink-secondary hover:text-ink'
            )}
          >
            {isActive &&
              (prefersReducedMotion ? (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-[4px] border border-line/80 bg-surface shadow-sm"
                />
              ) : (
                <motion.span
                  layoutId={layoutId}
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-[4px] border border-line/80 bg-surface shadow-sm"
                />
              ))}
            <span className="relative z-10">{opt.label}</span>
            {opt.count !== undefined && (
              <span
                className={cn(
                  'relative z-10 text-[11px] tabular-nums',
                  isActive ? 'text-ink-secondary' : 'text-ink-tertiary'
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
