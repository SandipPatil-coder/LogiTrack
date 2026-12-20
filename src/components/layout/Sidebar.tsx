import * as React from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { NAV_ITEMS, NAV_SECTIONS, type NavItem } from '@/config/navigation'
import { useApp } from '@/context/app-context'

function BrandMark({ collapsed }: { collapsed: boolean }) {
  return (
    <div className={cn('flex items-center gap-2.5', collapsed && 'justify-center')}>
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/15 bg-[#1e2a3b] text-white">
        <svg
          width="15"
          height="15"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M2.5 3.5V12.5H8"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M7 5H13.5M10.25 5V12.5"
            stroke="#8bb09a"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!collapsed && (
        <div className="min-w-0">
          <div className="truncate text-[13.5px] font-semibold tracking-[-0.015em] text-white">
            LogiTrack
          </div>
          <div className="truncate text-[10.5px] text-sidebar-muted">
            Operations Platform
          </div>
        </div>
      )}
    </div>
  )
}

function SidebarNavContent({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean
  onNavigate?: () => void
}) {
  const { role, shipments, alerts } = useApp()
  const location = useLocation()

  const pendingShipmentsCount = React.useMemo(
    () => shipments.filter((s) => s.status === 'pending').length,
    [shipments]
  )
  const criticalOrWarningAlerts = React.useMemo(
    () => alerts.filter((a) => a.severity === 'critical' || a.severity === 'warning').length,
    [alerts]
  )

  const getBadgeValue = (item: NavItem): number | null => {
    if (item.badgeKey === 'pendingShipments' && pendingShipmentsCount > 0) {
      return pendingShipmentsCount
    }
    if (item.badgeKey === 'alerts' && criticalOrWarningAlerts > 0) {
      return alerts.filter(
        (a) =>
          (a.category === 'vehicle' || a.category === 'compliance') &&
          a.severity !== 'info'
      ).length || null
    }
    return null
  }

  return (
    <TooltipPrimitive.Provider delayDuration={120}>
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-2.5 py-3 scrollbar-sidebar">
        {NAV_SECTIONS.map((section, sectionIndex) => {
          const items = NAV_ITEMS.filter(
            (item) => item.section === section.id && item.allowedRoles.includes(role)
          )
          if (items.length === 0) return null

          return (
            <div key={section.id} className={cn(sectionIndex > 0 && 'mt-5')}>
              {!collapsed ? (
                <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-sidebar-muted/80">
                  {section.label}
                </div>
              ) : (
                sectionIndex > 0 && <div className="mx-2 mb-2 h-px bg-sidebar-border" />
              )}

              <ul className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon
                  const isActive =
                    item.path === '/'
                      ? location.pathname === '/'
                      : location.pathname.startsWith(item.path)
                  const badgeValue = getBadgeValue(item)

                  const linkNode = (
                    <NavLink
                      to={item.path}
                      onClick={onNavigate}
                      className={cn(
                        'group relative flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40',
                        isActive
                          ? 'bg-sidebar-active text-white'
                          : 'text-sidebar-text/80 hover:bg-sidebar-hover hover:text-white',
                        collapsed && 'justify-center px-0 py-2'
                      )}
                    >
                      {isActive && !collapsed && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-1.5 left-0 w-[2.5px] rounded-r-full bg-[#8bb09a]"
                        />
                      )}
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0 transition-colors',
                          isActive
                            ? 'text-white'
                            : 'text-sidebar-muted group-hover:text-sidebar-text'
                        )}
                        aria-hidden="true"
                      />
                      {!collapsed && (
                        <>
                          <span className="truncate">{item.label}</span>
                          {badgeValue !== null && (
                            <span
                              className={cn(
                                'ml-auto rounded-sm px-1.5 py-0.5 text-[10.5px] font-medium leading-none tabular-nums',
                                isActive
                                  ? 'bg-white/15 text-white'
                                  : 'bg-[#1f2c3f] text-sidebar-text/85'
                              )}
                            >
                              {badgeValue}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  )

                  if (collapsed) {
                    return (
                      <li key={item.id}>
                        <TooltipPrimitive.Root>
                          <TooltipPrimitive.Trigger asChild>{linkNode}</TooltipPrimitive.Trigger>
                          <TooltipPrimitive.Portal>
                            <TooltipPrimitive.Content
                              side="right"
                              sideOffset={8}
                              className="z-50 rounded-md border border-sidebar-border bg-[#1c2738] px-2.5 py-1.5 text-xs font-medium text-white shadow-popover"
                            >
                              {item.label}
                            </TooltipPrimitive.Content>
                          </TooltipPrimitive.Portal>
                        </TooltipPrimitive.Root>
                      </li>
                    )
                  }

                  return <li key={item.id}>{linkNode}</li>
                })}
              </ul>
            </div>
          )
        })}
      </nav>
    </TooltipPrimitive.Provider>
  )
}

export function DesktopSidebar() {
  const { sidebarCollapsed, setSidebarCollapsed } = useApp()

  return (
    <aside
      className={cn(
        'hidden shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex transition-[width] duration-200 ease-out motion-reduce:transition-none',
        sidebarCollapsed ? 'w-[60px]' : 'w-[244px]'
      )}
    >
      <div
        className={cn(
          'flex h-14 shrink-0 items-center border-b border-sidebar-border px-3.5',
          sidebarCollapsed && 'justify-center px-2'
        )}
      >
        <BrandMark collapsed={sidebarCollapsed} />
      </div>

      <SidebarNavContent collapsed={sidebarCollapsed} />

      <div className="shrink-0 border-t border-sidebar-border p-2.5">
        <button
          type="button"
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          aria-label={sidebarCollapsed ? 'Expand navigation sidebar' : 'Collapse navigation sidebar'}
          className={cn(
            'flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium text-sidebar-muted transition-colors hover:bg-sidebar-hover hover:text-sidebar-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40',
            sidebarCollapsed && 'justify-center px-0'
          )}
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          ) : (
            <>
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Collapse sidebar</span>
            </>
          )}
        </button>
      </div>
    </aside>
  )
}

export function MobileSidebarDrawer({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-[#0b111d]/55 backdrop-blur-[1px] lg:hidden" />
        <DialogPrimitive.Content
          aria-label="Mobile navigation menu"
          className="fixed inset-y-0 left-0 z-50 flex w-[264px] max-w-[85vw] flex-col border-r border-sidebar-border bg-sidebar shadow-drawer focus:outline-none lg:hidden"
        >
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-sidebar-border px-4">
            <BrandMark collapsed={false} />
            <DialogPrimitive.Close
              aria-label="Close navigation menu"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-sidebar-muted hover:bg-sidebar-hover hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>
          </div>
          <SidebarNavContent collapsed={false} onNavigate={() => onOpenChange(false)} />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
