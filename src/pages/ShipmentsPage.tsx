import * as React from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
  MoreHorizontal,
  Package,
  Plus,
  RefreshCw,
} from 'lucide-react'
import { Panel, PanelHeader, PanelTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  OriginMenu,
  OriginMenuContent,
  OriginMenuItem,
  OriginMenuLabel,
  OriginMenuSeparator,
  OriginMenuTrigger,
  SearchExpand,
  SkeletonHandoff,
  TapPillGlide,
  useToast,
} from '@/components/motion'
import { ShipmentStatusBadge } from '@/components/shared/StatusBadges'
import { cn, formatShortDate } from '@/lib/utils'
import { useApp } from '@/context/app-context'
import type { Shipment, ShipmentStatus } from '@/types/logistics'

type StatusFilter = 'all' | ShipmentStatus
type DateFilter = 'all' | '7d' | '14d' | '30d' | 'overdue'
type SortField = 'id' | 'bookingDate' | 'expectedDelivery' | 'status'
type SortDir = 'asc' | 'desc'

const PAGE_SIZE = 8
const MS_PER_DAY = 1000 * 60 * 60 * 24

const STATUS_RANK: Record<ShipmentStatus, number> = {
  delayed: 0,
  registered: 1,
  pending: 2,
  assigned: 3,
  dispatched: 4,
  in_transit: 5,
  at_delivery: 6,
  delivered: 7,
  cancelled: 8,
}

export function ShipmentsPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const {
    shipments,
    vehicles,
    drivers,
    referenceDate,
    compactDensity,
    updateShipmentStatus,
  } = useApp()
  const { toast } = useToast()

  const [search, setSearch] = React.useState(() => searchParams.get('search') ?? '')
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>('all')
  const [dateFilter, setDateFilter] = React.useState<DateFilter>('all')
  const [sortField, setSortField] = React.useState<SortField>('expectedDelivery')
  const [sortDir, setSortDir] = React.useState<SortDir>('desc')
  const [page, setPage] = React.useState(1)
  const [loading, setLoading] = React.useState(false)
  const [loadError, setLoadError] = React.useState<string | null>(null)

  React.useEffect(() => {
    const param = searchParams.get('search')
    if (param !== null) setSearch(param)
  }, [searchParams])

  const vehicleMap = React.useMemo(
    () => new Map(vehicles.map((v) => [v.id, v])),
    [vehicles]
  )
  const driverMap = React.useMemo(
    () => new Map(drivers.map((d) => [d.id, d])),
    [drivers]
  )

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    const nowMs = referenceDate.getTime()

    const list = shipments.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false

      if (dateFilter === 'overdue') {
        if (s.status === 'delivered' || s.status === 'cancelled') return false
        if (new Date(s.expectedDelivery).getTime() >= nowMs) return false
      } else if (dateFilter !== 'all') {
        const days = dateFilter === '7d' ? 7 : dateFilter === '14d' ? 14 : 30
        if (new Date(s.createdAt).getTime() < nowMs - days * MS_PER_DAY) return false
      }

      if (!q) return true
      const veh = s.vehicleId ? vehicleMap.get(s.vehicleId)?.registrationNumber ?? '' : ''
      const drv = s.driverId ? driverMap.get(s.driverId)?.fullName ?? '' : ''
      return [s.id, s.lrNumber ?? '', s.customerName, s.origin, s.destination, veh, drv]
        .join(' ')
        .toLowerCase()
        .includes(q)
    })

    return [...list].sort((a, b) => {
      let cmp = 0
      if (sortField === 'id') cmp = a.id.localeCompare(b.id)
      else if (sortField === 'bookingDate') {
        cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      } else if (sortField === 'expectedDelivery') {
        cmp = new Date(a.expectedDelivery).getTime() - new Date(b.expectedDelivery).getTime()
      } else if (sortField === 'status') {
        cmp = STATUS_RANK[a.status] - STATUS_RANK[b.status]
      }
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [shipments, statusFilter, dateFilter, search, sortField, sortDir, referenceDate, vehicleMap, driverMap])

  React.useEffect(() => {
    setPage(1)
  }, [statusFilter, dateFilter, search, sortField, sortDir])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageStart = (safePage - 1) * PAGE_SIZE
  const rows = filtered.slice(pageStart, pageStart + PAGE_SIZE)

  const counts = React.useMemo(() => {
    const c = { all: shipments.length, pending: 0, assigned: 0, in_transit: 0, delayed: 0, delivered: 0 }
    for (const s of shipments) {
      if (s.status === 'pending' || s.status === 'registered') c.pending += 1
      else if (s.status === 'assigned') c.assigned += 1
      else if (s.status === 'in_transit' || s.status === 'dispatched' || s.status === 'at_delivery') c.in_transit += 1
      else if (s.status === 'delayed') c.delayed += 1
      else if (s.status === 'delivered') c.delivered += 1
    }
    return c
  }, [shipments])

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setSortField(field)
      setSortDir(field === 'expectedDelivery' || field === 'bookingDate' ? 'desc' : 'asc')
    }
  }

  const sortIcon = (field: SortField) => {
    if (sortField !== field) return <ArrowUpDown className="h-3 w-3 text-ink-tertiary" />
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-ink" />
    ) : (
      <ArrowDown className="h-3 w-3 text-ink" />
    )
  }

  const handleRefresh = async () => {
    setLoadError(null)
    setLoading(true)
    await new Promise((r) => window.setTimeout(r, 380))
    setLoading(false)
  }

  const handleQuickStatus = (shipment: Shipment, next: ShipmentStatus) => {
    const res = updateShipmentStatus(shipment.id, next)
    if (res.ok) {
      toast({
        variant: 'success',
        title: `${shipment.id} updated`,
        description: `Status moved to ${next.replace('_', ' ')}.`,
      })
    } else {
      toast({ variant: 'error', title: 'Invalid transition', description: res.error })
    }
  }

  const cellPadY = compactDensity ? 'py-1.5' : 'py-2.5'

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-ink">
            Shipments
          </h1>
          <p className="mt-0.5 text-[13px] text-ink-secondary">
            Register, track, and manage shipments from booking through final delivery.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="secondary" onClick={handleRefresh} disabled={loading}>
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
            Refresh
          </Button>
          <Button asChild variant="secondary">
            <Link to="/live-map">
              <MapPin className="h-3.5 w-3.5" />
              Live Map
            </Link>
          </Button>
          <Button asChild>
            <Link to="/shipments/new">
              <Plus className="h-3.5 w-3.5" />
              Create Shipment
            </Link>
          </Button>
        </div>
      </div>

      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-status-danger-border bg-status-danger-bg px-4 py-3 text-xs text-status-danger"
        >
          <span>{loadError}</span>
          <Button type="button" variant="secondary" size="sm" onClick={handleRefresh}>
            Retry
          </Button>
        </div>
      )}

      <Panel className="overflow-hidden">
        {/* Toolbar */}
        <PanelHeader className="gap-3 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <Package className="h-4 w-4 text-ink-secondary" />
            <PanelTitle>Shipment Directory</PanelTitle>
            <Badge variant="neutral">{filtered.length} records</Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SearchExpand
              value={search}
              onChange={setSearch}
              placeholder="ID, LR, customer, route…"
              ariaLabel="Search shipments"
              collapsedWidthClass="w-48"
              expandedWidthClass="w-64"
            />
            <TapPillGlide
              ariaLabel="Date range filter"
              layoutId="shipments-date-pill"
              value={dateFilter}
              onChange={setDateFilter}
              options={[
                { value: 'all', label: 'All Dates' },
                { value: '7d', label: '7D' },
                { value: '14d', label: '14D' },
                { value: '30d', label: '30D' },
                { value: 'overdue', label: 'Overdue' },
              ]}
            />
          </div>
        </PanelHeader>

        {/* Status filter bar */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-line-subtle bg-canvas/40 px-4 py-2">
          {(
            [
              { key: 'all', label: 'All', count: counts.all },
              { key: 'pending', label: 'Pending', count: counts.pending },
              { key: 'assigned', label: 'Assigned', count: counts.assigned },
              { key: 'in_transit', label: 'In Transit', count: counts.in_transit },
              { key: 'delayed', label: 'Delayed', count: counts.delayed },
              { key: 'delivered', label: 'Delivered', count: counts.delivered },
            ] as Array<{ key: StatusFilter; label: string; count: number }>
          ).map((item) => {
            const active = statusFilter === item.key
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setStatusFilter(item.key)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs font-medium transition-colors',
                  active
                    ? 'border-brand bg-brand text-brand-foreground'
                    : 'border-line bg-surface text-ink-secondary hover:bg-surface-subtle hover:text-ink'
                )}
              >
                <span>{item.label}</span>
                <span className="tabular-nums opacity-85">{item.count}</span>
              </button>
            )
          })}
        </div>

        <SkeletonHandoff
          loading={loading}
          skeleton={
            <div className="divide-y divide-line-subtle p-4 space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full" />
              ))}
            </div>
          }
        >
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[920px] border-collapse text-left text-[12.5px]">
              <thead className="border-b border-line bg-canvas/80 text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
                <tr>
                  <th className="px-4 py-2">
                    <button
                      type="button"
                      onClick={() => toggleSort('id')}
                      className="inline-flex items-center gap-1 hover:text-ink"
                    >
                      Shipment ID {sortIcon('id')}
                    </button>
                  </th>
                  <th className="px-3 py-2">Customer</th>
                  <th className="px-3 py-2">Origin → Destination</th>
                  <th className="px-3 py-2">Vehicle</th>
                  <th className="px-3 py-2">Driver</th>
                  <th className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => toggleSort('bookingDate')}
                      className="inline-flex items-center gap-1 hover:text-ink"
                    >
                      Booked {sortIcon('bookingDate')}
                    </button>
                  </th>
                  <th className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => toggleSort('expectedDelivery')}
                      className="inline-flex items-center gap-1 hover:text-ink"
                    >
                      Expected {sortIcon('expectedDelivery')}
                    </button>
                  </th>
                  <th className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => toggleSort('status')}
                      className="inline-flex items-center gap-1 hover:text-ink"
                    >
                      Status {sortIcon('status')}
                    </button>
                  </th>
                  <th className="px-4 py-2 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-line-subtle bg-surface">
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-12 text-center">
                      <div className="text-[13px] font-medium text-ink">
                        No shipments match your current filters
                      </div>
                      <p className="mt-1 text-xs text-ink-secondary">
                        Clear active filters or register a new shipment.
                      </p>
                      <div className="mt-3 flex items-center justify-center gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setSearch('')
                            setStatusFilter('all')
                            setDateFilter('all')
                          }}
                        >
                          Clear Filters
                        </Button>
                        <Button asChild size="sm">
                          <Link to="/shipments/new">Create Shipment</Link>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  rows.map((s) => {
                    const vehicle = s.vehicleId ? vehicleMap.get(s.vehicleId) : null
                    const driver = s.driverId ? driverMap.get(s.driverId) : null

                    return (
                      <tr
                        key={s.id}
                        onClick={() => navigate(`/shipments/${encodeURIComponent(s.id)}`)}
                        className="cursor-pointer transition-colors hover:bg-surface-subtle/75"
                      >
                        <td className={cn('px-4 whitespace-nowrap', cellPadY)}>
                          <div className="font-mono text-xs font-semibold text-ink">
                            {s.id}
                          </div>
                          {s.lrNumber && (
                            <div className="font-mono text-[10.5px] text-ink-tertiary">
                              LR: {s.lrNumber}
                            </div>
                          )}
                        </td>

                        <td className={cn('px-3 max-w-[180px]', cellPadY)}>
                          <div className="truncate font-medium text-ink">
                            {s.customerName.replace(' (Sample)', '')}
                          </div>
                          {s.priority && s.priority !== 'standard' && (
                            <span className="text-[10.5px] font-semibold uppercase tracking-[0.04em] text-status-warning">
                              {s.priority}
                            </span>
                          )}
                        </td>

                        <td className={cn('px-3 whitespace-nowrap text-ink', cellPadY)}>
                          <span>{s.origin}</span>
                          <span className="mx-1.5 text-ink-tertiary">→</span>
                          <span>{s.destination}</span>
                        </td>

                        <td className={cn('px-3 whitespace-nowrap', cellPadY)}>
                          {vehicle ? (
                            <span className="font-mono text-[11.5px] text-ink">
                              {vehicle.registrationNumber}
                            </span>
                          ) : (
                            <span className="text-xs italic text-ink-tertiary">Unassigned</span>
                          )}
                        </td>

                        <td className={cn('px-3 whitespace-nowrap', cellPadY)}>
                          {driver ? (
                            <span className="text-ink">{driver.fullName}</span>
                          ) : (
                            <span className="text-xs italic text-ink-tertiary">Unassigned</span>
                          )}
                        </td>

                        <td className={cn('px-3 whitespace-nowrap tabular-nums text-ink-secondary', cellPadY)}>
                          {formatShortDate(s.bookingDate ?? s.createdAt)}
                        </td>

                        <td
                          className={cn(
                            'px-3 whitespace-nowrap tabular-nums',
                            cellPadY,
                            s.status === 'delayed'
                              ? 'font-medium text-status-danger'
                              : 'text-ink-secondary'
                          )}
                        >
                          {formatShortDate(s.expectedDelivery)}
                        </td>

                        <td className={cn('px-3 whitespace-nowrap', cellPadY)}>
                          <ShipmentStatusBadge status={s.status} />
                        </td>

                        <td
                          className={cn('px-4 text-right whitespace-nowrap', cellPadY)}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <OriginMenu>
                            <OriginMenuTrigger asChild>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Actions for ${s.id}`}
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </OriginMenuTrigger>
                            <OriginMenuContent align="end">
                              <OriginMenuLabel>{s.id}</OriginMenuLabel>
                              <OriginMenuItem
                                onSelect={() => navigate(`/shipments/${encodeURIComponent(s.id)}`)}
                              >
                                <ExternalLink className="h-3.5 w-3.5 text-ink-tertiary" />
                                <span>View details</span>
                              </OriginMenuItem>
                              {vehicle && (
                                <OriginMenuItem
                                  onSelect={() =>
                                    navigate(`/live-map?shipment=${encodeURIComponent(s.id)}`)
                                  }
                                >
                                  <MapPin className="h-3.5 w-3.5 text-ink-tertiary" />
                                  <span>Locate on map</span>
                                </OriginMenuItem>
                              )}
                              {(s.status === 'in_transit' || s.status === 'delayed' || s.status === 'at_delivery') && (
                                <>
                                  <OriginMenuSeparator />
                                  <OriginMenuItem
                                    onSelect={() => handleQuickStatus(s, 'delivered')}
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5 text-status-success" />
                                    <span>Mark delivered</span>
                                  </OriginMenuItem>
                                </>
                              )}
                            </OriginMenuContent>
                          </OriginMenu>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </SkeletonHandoff>

        {filtered.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle bg-canvas/50 px-4 py-2.5 text-xs text-ink-secondary">
            <div className="tabular-nums">
              Showing <span className="font-medium text-ink">{pageStart + 1}</span>–
              <span className="font-medium text-ink">
                {Math.min(pageStart + PAGE_SIZE, filtered.length)}
              </span>{' '}
              of <span className="font-medium text-ink">{filtered.length}</span> shipments
            </div>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </Button>
              <span className="px-2 tabular-nums text-ink">
                {safePage} / {totalPages}
              </span>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </Panel>
    </div>
  )
}
