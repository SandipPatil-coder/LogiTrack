import { useNavigate, useLocation } from 'react-router-dom'
import * as PopoverPrimitive from '@radix-ui/react-popover'
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Menu,
  Moon,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sun,
  UserCircle2,
} from 'lucide-react'
import { getNavItemByPath, ROLE_LABELS } from '@/config/navigation'
import { useApp } from '@/context/app-context'
import {
  OriginMenu,
  OriginMenuContent,
  OriginMenuItem,
  OriginMenuLabel,
  OriginMenuSeparator,
  OriginMenuTrigger,
  SearchExpand,
  useToast,
} from '@/components/motion'
import { AlertSeverityBadge } from '@/components/shared/StatusBadges'
import { Button } from '@/components/ui/button'
import type { UserRole } from '@/types/logistics'

const ALL_ROLES: UserRole[] = ['admin', 'operations_manager', 'dispatcher', 'accountant']

export function Header({ onOpenMobileMenu }: { onOpenMobileMenu: () => void }) {
  const location = useLocation()
  const navigate = useNavigate()
  const {
    role,
    setRole,
    theme,
    toggleTheme,
    globalSearch,
    setGlobalSearch,
    alerts,
    resetSampleData,
  } = useApp()
  const { toast } = useToast()

  const activeNav = getNavItemByPath(location.pathname)
  const criticalCount = alerts.filter((a) => a.severity === 'critical').length
  const totalBadgeCount = alerts.filter((a) => a.severity !== 'info').length

  const handleGlobalSearchSubmit = (query: string) => {
    if (query.trim() && location.pathname !== '/' && location.pathname !== '/shipments') {
      navigate('/')
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-surface/85 lg:px-6">
      {/* Left: mobile menu toggle + breadcrumb */}
      <div className="flex min-w-0 items-center gap-2.5">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </Button>

        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
          <span className="hidden text-ink-tertiary sm:inline">LogiTrack</span>
          <ChevronRight
            className="hidden h-3.5 w-3.5 shrink-0 text-ink-tertiary sm:inline"
            aria-hidden="true"
          />
          <span className="truncate font-semibold text-ink">
            {activeNav?.label ?? 'Workspace'}
          </span>
        </nav>
      </div>

      {/* Right: expandable search, notifications, role/profile menu */}
      <div className="flex shrink-0 items-center gap-2">
        <div className="hidden md:block">
          <SearchExpand
            value={globalSearch}
            onChange={setGlobalSearch}
            onSubmit={handleGlobalSearchSubmit}
            placeholder="Search ID, route, vehicle…"
            ariaLabel="Global operational search"
            collapsedWidthClass="w-48"
            expandedWidthClass="w-72"
            enableGlobalShortcut
          />
        </div>

        {/* Accessible theme switch with circular Dark Mode Wipe */}
        <Button
          type="button"
          variant="secondary"
          size="icon"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect()
            toggleTheme({
              x: rect.left + rect.width / 2,
              y: rect.top + rect.height / 2,
            })
          }}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
          )}
        </Button>

        {/* Notifications Popover */}
        <PopoverPrimitive.Root>
          <PopoverPrimitive.Trigger asChild>
            <Button
              type="button"
              variant="secondary"
              size="icon"
              aria-label={`Operational alerts (${totalBadgeCount} requiring attention)`}
              className="relative"
            >
              <Bell className="h-4 w-4 text-ink-secondary" />
              {totalBadgeCount > 0 && (
                <span
                  aria-hidden="true"
                  className={
                    criticalCount > 0
                      ? 'absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-status-danger px-1 text-[10px] font-semibold leading-none text-white tabular-nums'
                      : 'absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-status-warning px-1 text-[10px] font-semibold leading-none text-white tabular-nums'
                  }
                >
                  {totalBadgeCount}
                </span>
              )}
            </Button>
          </PopoverPrimitive.Trigger>
          <PopoverPrimitive.Portal>
            <PopoverPrimitive.Content
              align="end"
              sideOffset={6}
              collisionPadding={12}
              className="z-50 w-[340px] max-w-[calc(100vw-24px)] overflow-hidden rounded-lg border border-line bg-surface shadow-popover"
            >
              <div className="flex items-center justify-between border-b border-line-subtle px-3.5 py-2.5">
                <div>
                  <div className="text-[13px] font-semibold text-ink">Operational Alerts</div>
                  <div className="text-[11px] text-ink-secondary">
                    Rule-based checks on current sample records
                  </div>
                </div>
                <span className="rounded-sm border border-line bg-surface-subtle px-1.5 py-0.5 text-[11px] font-medium text-ink-secondary tabular-nums">
                  {alerts.length}
                </span>
              </div>

              <div className="max-h-[320px] divide-y divide-line-subtle overflow-y-auto scrollbar-thin">
                {alerts.slice(0, 6).map((alert) => (
                  <button
                    key={alert.id}
                    type="button"
                    onClick={() => navigate(alert.actionPath)}
                    className="block w-full px-3.5 py-2.5 text-left transition-colors hover:bg-surface-subtle"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-ink">
                        {alert.recordId}
                      </span>
                      <AlertSeverityBadge severity={alert.severity} />
                    </div>
                    <div className="mt-1 text-xs font-medium text-ink">{alert.title}</div>
                    <div className="mt-0.5 line-clamp-2 text-[11.5px] leading-4 text-ink-secondary">
                      {alert.reason}
                    </div>
                  </button>
                ))}
              </div>

              <div className="border-t border-line-subtle bg-canvas px-3.5 py-2 text-right">
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="text-xs font-medium text-ink hover:underline"
                >
                  View all in Command Center
                </button>
              </div>
            </PopoverPrimitive.Content>
          </PopoverPrimitive.Portal>
        </PopoverPrimitive.Root>

        {/* Divider */}
        <div className="hidden h-5 w-px bg-line sm:block" aria-hidden="true" />

        {/* Profile & role preview menu */}
        <OriginMenu>
          <OriginMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-2 rounded-md border border-transparent px-1.5 py-1 text-left transition-colors hover:border-line hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263449]"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line bg-surface-subtle text-ink-secondary">
                <UserCircle2 className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="hidden min-w-0 sm:block">
                <div className="truncate text-[12.5px] font-medium leading-4 text-ink">
                  Preview User
                </div>
                <div className="truncate text-[11px] leading-[14px] text-ink-secondary">
                  {ROLE_LABELS[role]}
                </div>
              </div>
              <ChevronDown className="hidden h-3.5 w-3.5 text-ink-tertiary sm:block" />
            </button>
          </OriginMenuTrigger>
          <OriginMenuContent align="end" className="w-56">
            <OriginMenuLabel>Preview role visibility</OriginMenuLabel>
            {ALL_ROLES.map((r) => (
              <OriginMenuItem
                key={r}
                onSelect={() => setRole(r)}
                className="justify-between"
              >
                <span className="flex items-center gap-2">
                  <ShieldCheck className="h-3.5 w-3.5 text-ink-tertiary" />
                  <span>{ROLE_LABELS[r]}</span>
                </span>
                {role === r && (
                  <span className="text-[10.5px] font-semibold text-status-success">
                    Active
                  </span>
                )}
              </OriginMenuItem>
            ))}
            <OriginMenuSeparator />
            <OriginMenuItem onSelect={() => navigate('/settings')}>
              <Settings className="h-3.5 w-3.5 text-ink-tertiary" />
              <span>Workspace settings</span>
            </OriginMenuItem>
            <OriginMenuItem
              onSelect={() => {
                resetSampleData()
                toast({
                  variant: 'success',
                  title: 'Sample records restored',
                  description: 'All preview shipments, vehicles, and alerts were reset.',
                })
              }}
            >
              <RotateCcw className="h-3.5 w-3.5 text-ink-tertiary" />
              <span>Reset sample records</span>
            </OriginMenuItem>
          </OriginMenuContent>
        </OriginMenu>
      </div>
    </header>
  )
}
