import * as React from 'react'
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu'
import { cn } from '@/lib/utils'

/**
 * G. Origin-Aware Menu
 * Built on Radix DropdownMenu with collision detection and CSS transform-origin
 * driven by --radix-dropdown-menu-content-transform-origin so menus expand naturally
 * from the trigger regardless of viewport edge placement.
 */
const OriginMenu = DropdownMenuPrimitive.Root
const OriginMenuTrigger = DropdownMenuPrimitive.Trigger
const OriginMenuGroup = DropdownMenuPrimitive.Group

const OriginMenuContent = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content>
>(({ className, sideOffset = 4, collisionPadding = 12, ...props }, ref) => (
  <DropdownMenuPrimitive.Portal>
    <DropdownMenuPrimitive.Content
      ref={ref}
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
      className={cn(
        'z-50 min-w-[180px] overflow-hidden rounded-md border border-line bg-surface-elevated p-1 text-ink shadow-popover origin-[var(--radix-dropdown-menu-content-transform-origin)] transition-[opacity,transform] duration-150 data-[state=closed]:scale-95 data-[state=closed]:opacity-0 data-[state=open]:scale-100 data-[state=open]:opacity-100 motion-reduce:transition-none',
        className
      )}
      {...props}
    />
  </DropdownMenuPrimitive.Portal>
))
OriginMenuContent.displayName = 'OriginMenuContent'

const OriginMenuItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item> & {
    destructive?: boolean
  }
>(({ className, destructive = false, ...props }, ref) => (
  <DropdownMenuPrimitive.Item
    ref={ref}
    className={cn(
      'relative flex cursor-pointer select-none items-center gap-2 rounded-[4px] px-2 py-1.5 text-[12.5px] outline-none transition-colors data-[disabled]:pointer-events-none data-[disabled]:opacity-40',
      destructive
        ? 'text-status-danger focus:bg-status-danger-bg focus:text-status-danger'
        : 'text-ink focus:bg-surface-subtle focus:text-ink',
      className
    )}
    {...props}
  />
))
OriginMenuItem.displayName = 'OriginMenuItem'

const OriginMenuLabel = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.Label
    ref={ref}
    className={cn('px-2 py-1 text-[11px] font-medium text-ink-tertiary', className)}
    {...props}
  />
))
OriginMenuLabel.displayName = 'OriginMenuLabel'

const OriginMenuSeparator = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.Separator
    ref={ref}
    className={cn('-mx-1 my-1 h-px bg-line-subtle', className)}
    {...props}
  />
))
OriginMenuSeparator.displayName = 'OriginMenuSeparator'

export {
  OriginMenu,
  OriginMenuTrigger,
  OriginMenuGroup,
  OriginMenuContent,
  OriginMenuItem,
  OriginMenuLabel,
  OriginMenuSeparator,
}
