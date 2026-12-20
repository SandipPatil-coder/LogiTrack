import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-sm border px-1.5 py-0.5 text-[11px] font-medium leading-4 tracking-[0.01em] whitespace-nowrap',
  {
    variants: {
      variant: {
        neutral: 'border-status-neutral-border bg-status-neutral-bg text-status-neutral',
        success: 'border-status-success-border bg-status-success-bg text-status-success',
        warning: 'border-status-warning-border bg-status-warning-bg text-status-warning',
        danger: 'border-status-danger-border bg-status-danger-bg text-status-danger',
        info: 'border-status-info-border bg-status-info-bg text-status-info',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  }
)

const dotColorMap: Record<NonNullable<VariantProps<typeof badgeVariants>['variant']>, string> = {
  neutral: 'bg-status-neutral',
  success: 'bg-status-success',
  warning: 'bg-status-warning',
  danger: 'bg-status-danger',
  info: 'bg-status-info',
}

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean
}

export function Badge({ className, variant = 'neutral', dot = false, children, ...props }: BadgeProps) {
  const safeVariant = variant ?? 'neutral'
  return (
    <span className={cn(badgeVariants({ variant: safeVariant }), className)} {...props}>
      {dot && (
        <span
          className={cn('h-1.5 w-1.5 shrink-0 rounded-full', dotColorMap[safeVariant])}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  )
}

export { badgeVariants }
