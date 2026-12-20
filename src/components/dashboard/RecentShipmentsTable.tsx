import * as React from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  MoreHorizontal,
  Truck,
} from 'lucide-react'
import { Panel, PanelHeader, PanelTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  OriginMenu,
  OriginMenuContent,
  OriginMenuItem,
  OriginMenuLabel,
  OriginMenuSeparator,
  OriginMenuTrigger,
  SearchExpand,
  TapPillGlide,
  useToast,
} from '@/components/motion'
import { ShipmentStatusBadge } from '@/components/shared/StatusBadges'
import { cn, formatShortDate } from '@/lib/utils'
import { useApp } from '@/context/app-context'
import type { Shipment } from '@/types/logistics'
import type { ShipmentFilterKey } from './ShipmentMetricsStrip'

type SortField = 'id' | 'expectedDelivery' | 'status' | 'weightTons'
type SortDir = 'asc' | 'desc'

const STATUS_SORT_ORDER: Record<Shipment['status'], number> = {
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

const PAGE_SIZE = 7

interface RecentShipmentsTableProps {
  shipments: Shipment[]
  statusFilter: ShipmentFilterKey
  onStatusFilterChange: (next: ShipmentFilterKey) => void
  onSelectShipment: (shipment: Shipment) => void
  initialSearch?: string
}

export function RecentShipmentsTable({
  shipments,
  statusFilter,
  onStatusFilterChange,
  onSelectShipment,
  initialSearch = '',
}: RecentShipmentsTableProps) {
  const {
    vehicles,
    drivers,
    globalSearch,
    compactDensity,
    updateShipmentStatus,
  } = useApp()
  const { toast } = useToast()

  const [tableSearch, setTableSearch] = React.useState(initialSearch)

  React.useEffect(() => {
    if (initialSearch) setTableSearch(initialSearch)
  }, [initialSearch])
  const [sortField, setSortField] = React.useState<SortField>('expectedDelivery')
  const [sortDir, setSortDir] = React.useState<SortDir>('desc')
  const [page, setPage] = React.useState(1)

  const vehicleMap = React.useMemo(
    () => new Map(vehicles.map((v) => [v.id, v])),
    [vehicles]
  )
  const driverMap = React.useMemo(
    () => new Map(drivers.map((d) => [d.id, d])),
    [drivers]
  )

  const effectiveQuery = (tableSearch || globalSearch).trim().toLowerCase()

  const statusCounts = React.useMemo(() => {
    const counts: Record<ShipmentFilterKey, number> = {
      all: shipments.length,
      registered: 0,
      pending: 0,
      assigned: 0,
      dispatched: 0,
      in_transit: 0,
      at_delivery: 0,
      delivered: 0,
      delayed: 0,
      cancelled: 0,
    }
    for (const s of shipments) counts[s.status] += 1
    return counts
  }, [shipments])

  const filteredAndSorted = React.useMemo(() => {
    const list = shipments.filter((s) => {
      if (statusFilter !== 'all') {
        if (statusFilter === 'pending' && s.status !== 'pending' && s.status !== 'registered') {
          return false
        } else if (
          statusFilter === 'in_transit' &&
          s.status !== 'in_transit' &&
          s.status !== 'dispatched' &&
          s.status !== 'at_delivery'
        ) {
          return false
        } else if (
          statusFilter !== 'pending' &&
          statusFilter !== 'in_transit' &&
          s.status !== statusFilter
        ) {
          return false
        }
      }
      if (!effectiveQuery) return true
      const veh = s.vehicleId ? vehicleMap.get(s.vehicleId)?.registrationNumber ?? '' : ''
      const drv = s.driverId ? driverMap.get(s.driverId)?.fullName ?? '' : ''
      const haystack = [
        s.id,
        s.customerName,
        s.origin,
        s.destination,
        s.cargoSummary,
        veh,
        drv,
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(effectiveQuery)
    })

    return [...list].sort((a, b) => {
      let cmp = 0
      if (sortField === 'id') cmp = a.id.localeCompare(b.id)
      else if (sortField === 'expectedDelivery') {
        cmp = new Date(a.expectedDelivery).getTime() - new Date(b.expectedDelivery).getTime()
      } else if (sortField === 'status') {
        cmp = STATUS_SORT_ORDER[a.status] - STATUS_SORT_ORDER[b.status]
      } else if (sortField === 'weightTons') {
        cmp = a.weightTons - b.weightTons
      }
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [shipments, statusFilter, effectiveQuery, sortField, sortDir, vehicleMap, driverMap])

  React.useEffect(() => {
    setPage(1)
  }, [statusFilter, effectiveQuery, sortField, sortDir])

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageStart = (safePage - 1) * PAGE_SIZE
  const pageRows = filteredAndSorted.slice(pageStart, pageStart + PAGE_SIZE)

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDir(field === 'expectedDelivery' ? 'desc' : 'asc')
    }
  }

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) return <ArrowUpDown className="h-3 w-3 text-ink-tertiary" />
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-ink" />
    ) : (
      <ArrowDown className="h-3 w-3 text-ink" />
    )
  }

  const cellPadY = compactDensity ? 'py-1.5' : 'py-2.5'

  return (
    <Panel className="overflow-hidden">
      <PanelHeader className="gap-3 py-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <PanelTitle>Recent Shipments</PanelTitle>
          <span className="rounded-sm border border-line bg-surface-subtle px-1.5 py-0.5 text-[11px] font-medium text-ink-secondary tabular-nums">
            {filteredAndSorted.length} shown
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SearchExpand
            value={tableSearch}
            onChange={setTableSearch}
            placeholder="Filter table…"
            ariaLabel="Filter recent shipments"
            collapsedWidthClass="w-40"
            expandedWidthClass="w-56"
          />
          <TapPillGlide
            ariaLabel="Filter shipments by status"
            layoutId="shipments-status-pill"
            value={statusFilter}
            onChange={onStatusFilterChange}
            options={[
              { value: 'all', label: 'All', count: statusCounts.all },
              { value: 'delayed', label: 'Delayed', count: statusCounts.delayed },
              {
                value: 'pending',
                label: 'Pending',
                count: statusCounts.pending + statusCounts.registered,
              },
              { value: 'assigned', label: 'Assigned', count: statusCounts.assigned },
              {
                value: 'in_transit',
                label: 'Transit',
                count:
                  statusCounts.in_transit +
                  statusCounts.dispatched +
                  statusCounts.at_delivery,
              },
              { value: 'delivered', label: 'Delivered', count: statusCounts.delivered },
            ]}
          />
        </div>
      </PanelHeader>

      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[780px] border-collapse text-left text-[12.5px]">
          <thead className="border-b border-line bg-canvas/80 text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
            <tr>
              <th scope="col" className="px-4 py-2">
                <button
                  type="button"
                  onClick={() => toggleSort('id')}
                  className="inline-flex items-center gap-1 hover:text-ink"
                >
                  Shipment ID
                  {renderSortIcon('id')}
                </button>
              </th>
              <th scope="col" className="px-3 py-2">Route</th>
              <th scope="col" className="px-3 py-2">Vehicle</th>
              <th scope="col" className="px-3 py-2">Driver</th>
              <th scope="col" className="px-3 py-2 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort('weightTons')}
                  className="inline-flex items-center gap-1 hover:text-ink"
                >
                  Load
                  {renderSortIcon('weightTons')}
                </button>
              </th>
              <th scope="col" className="px-3 py-2">
                <button
                  type="button"
                  onClick={() => toggleSort('expectedDelivery')}
                  className="inline-flex items-center gap-1 hover:text-ink"
                >
                  Expected
                  {renderSortIcon('expectedDelivery')}
                </button>
              </th>
              <th scope="col" className="px-3 py-2">
                <button
                  type="button"
                  onClick={() => toggleSort('status')}
                  className="inline-flex items-center gap-1 hover:text-ink"
                >
                  Status
                  {renderSortIcon('status')}
                </button>
              </th>
              <th scope="col" className="px-4 py-2 text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-line-subtle bg-surface">
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center">
                  <div className="text-[13px] font-medium text-ink">
                    No matching shipments found
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Adjust your status filter or search query to view records.
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="mt-3"
                    onClick={() => {
                      setTableSearch('')
                      onStatusFilterChange('all')
                    }}
                  >
                    Clear filters
                  </Button>
                </td>
              </tr>
            ) : (
              pageRows.map((shipment, idx) => {
                const vehicle = shipment.vehicleId ? vehicleMap.get(shipment.vehicleId) : null
                const driver = shipment.driverId ? driverMap.get(shipment.driverId) : null

                return (
                  <tr
                    key={shipment.id}
                    onClick={() => onSelectShipment(shipment)}
                    className={cn(
                      'cursor-pointer transition-colors hover:bg-surface-subtle/80',
                      idx % 2 === 1 && 'bg-canvas/25'
                    )}
                  >
                    <td className={cn('px-4 align-middle', cellPadY)}>
                      <div className="font-mono text-[12px] font-semibold text-ink">
                        {shipment.id}
                      </div>
                      <div className="max-w-[180px] truncate text-[11px] text-ink-tertiary">
                        {shipment.customerName.replace(' (Sample)', '')}
                      </div>
                    </td>

                    <td className={cn('px-3 align-middle whitespace-nowrap', cellPadY)}>
                      <span className="font-medium text-ink">{shipment.origin}</span>
                      <span className="mx-1.5 text-ink-tertiary">→</span>
                      <span className="font-medium text-ink">{shipment.destination}</span>
                    </td>

                    <td className={cn('px-3 align-middle whitespace-nowrap', cellPadY)}>
                      {vehicle ? (
                        <span className="font-mono text-[11.5px] text-ink">
                          {vehicle.registrationNumber}
                        </span>
                      ) : (
                        <span className="text-xs italic text-ink-tertiary">Unassigned</span>
                      )}
                    </td>

                    <td className={cn('px-3 align-middle whitespace-nowrap', cellPadY)}>
                      {driver ? (
                        <span className="text-ink">{driver.fullName}</span>
                      ) : (
                        <span className="text-xs italic text-ink-tertiary">Unassigned</span>
                      )}
                    </td>

                    <td
                      className={cn(
                        'px-3 text-right align-middle whitespace-nowrap tabular-nums text-ink-secondary',
                        cellPadY
                      )}
                    >
                      {shipment.weightTons.toFixed(1)} t
                    </td>

                    <td
                      className={cn(
                        'px-3 align-middle whitespace-nowrap tabular-nums',
                        cellPadY,
                        shipment.status === 'delayed' ? 'font-medium text-status-danger' : 'text-ink-secondary'
                      )}
                    >
                      {formatShortDate(shipment.expectedDelivery)}
                    </td>

                    <td className={cn('px-3 align-middle whitespace-nowrap', cellPadY)}>
                      <ShipmentStatusBadge status={shipment.status} />
                    </td>

                    <td
                      className={cn('px-4 text-right align-middle', cellPadY)}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <OriginMenu>
                        <OriginMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${shipment.id}`}
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </OriginMenuTrigger>
                        <OriginMenuContent align="end">
                          <OriginMenuLabel>{shipment.id}</OriginMenuLabel>
                          <OriginMenuItem onSelect={() => onSelectShipment(shipment)}>
                            <Eye className="h-3.5 w-3.5 text-ink-tertiary" />
                            <span>Inspect details</span>
                          </OriginMenuItem>
                          {(shipment.status === 'assigned' ||
                            shipment.status === 'in_transit' ||
                            shipment.status === 'delayed') && <OriginMenuSeparator />}
                          {shipment.status === 'assigned' && (
                            <OriginMenuItem
                              onSelect={() => {
                                updateShipmentStatus(shipment.id, 'in_transit')
                                toast({
                                  variant: 'info',
                                  title: `${shipment.id} marked In Transit`,
                                  description: `${shipment.origin} → ${shipment.destination}`,
                                })
                              }}
                            >
                              <Truck className="h-3.5 w-3.5 text-ink-tertiary" />
                              <span>Mark in transit</span>
                            </OriginMenuItem>
                          )}
                          {(shipment.status === 'in_transit' ||
                            shipment.status === 'delayed') && (
                            <OriginMenuItem
                              onSelect={() => {
                                updateShipmentStatus(shipment.id, 'delivered')
                                toast({
                                  variant: 'success',
                                  title: `${shipment.id} marked Delivered`,
                                  description: `${shipment.origin} → ${shipment.destination}`,
                                })
                              }}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-status-success" />
                              <span>Mark delivered</span>
                            </OriginMenuItem>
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

      {/* Pagination Footer */}
      {filteredAndSorted.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle bg-canvas/50 px-4 py-2 text-xs text-ink-secondary">
          <div className="tabular-nums">
            Showing <span className="font-medium text-ink">{pageStart + 1}</span>–
            <span className="font-medium text-ink">
              {Math.min(pageStart + PAGE_SIZE, filteredAndSorted.length)}
            </span>{' '}
            of <span className="font-medium text-ink">{filteredAndSorted.length}</span> shipments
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
  )
}
