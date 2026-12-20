import * as React from 'react'
import { cn } from '@/lib/utils'

const Panel = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'rounded-lg border border-line bg-surface shadow-panel',
        className
      )}
      {...props}
    />
  )
)
Panel.displayName = 'Panel'

const PanelHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'flex flex-wrap items-center justify-between gap-2 border-b border-line-subtle px-4 py-3',
        className
      )}
      {...props}
    />
  )
)
PanelHeader.displayName = 'PanelHeader'

const PanelTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h2
      ref={ref}
      className={cn('text-[13.5px] font-semibold tracking-[-0.01em] text-ink', className)}
      {...props}
    />
  )
)
PanelTitle.displayName = 'PanelTitle'

const PanelDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <p
      ref={ref}
      className={cn('text-xs text-ink-secondary', className)}
      {...props}
    />
  )
)
PanelDescription.displayName = 'PanelDescription'

const PanelContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('p-4', className)} {...props} />
  )
)
PanelContent.displayName = 'PanelContent'

export { Panel, PanelHeader, PanelTitle, PanelDescription, PanelContent }
