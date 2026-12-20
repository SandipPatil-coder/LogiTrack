import * as React from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AlertTriangle, MapPin, Truck } from 'lucide-react'
import { Panel, PanelHeader, PanelTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SearchExpand, TapPillGlide } from '@/components/motion'
import { VehicleStatusBadge } from '@/components/shared/StatusBadges'
import { useApp } from '@/context/app-context'
import { formatShortDate } from '@/lib/utils'
import type { VehicleStatus } from '@/types/logistics'

type VehFilter = 'all' | VehicleStatus

export function VehiclesPage() {
  const [searchParams] = useSearchParams()
  const { vehicles, drivers, referenceDate } = useApp()
  const [filter, setFilter] = React.useState<VehFilter>('all')
  const [search, setSearch] = React.useState(() => searchParams.get('search') ?? '')

  React.useEffect(() => {
    const param = searchParams.get('search')
    if (param !== null) setSearch(param)
  }, [searchParams])

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return vehicles.filter((v) => {
      if (filter !== 'all' && v.status !== filter) return false
      if (!q) return true
      return `${v.registrationNumber} ${v.type}`.toLowerCase().includes(q)
    })
  }, [vehicles, filter, search])

  const getDriverName = (vehicleId: string) =>
    drivers.find((d) => d.assignedVehicleId === vehicleId)?.fullName ?? 'Unassigned'

  const getWorstDocState = (docs: typeof vehicles[number]['documents']) => {
    const now = referenceDate.getTime()
    let expired = 0
    let soon = 0
    for (const d of docs) {
      const days = Math.ceil((new Date(d.expiryDate).getTime() - now) / (1000 * 60 * 60 * 24))
      if (days < 0) expired += 1
      else if (days <= 30) soon += 1
    }
    if (expired > 0) return { label: `${expired} expired`, variant: 'danger' as const }
    if (soon > 0) return { label: `${soon} expiring soon`, variant: 'warning' as const }
    return { label: 'Compliant', variant: 'success' as const }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-ink">
              Vehicles
            </h1>
            <Badge variant="neutral">Preview fleet registry</Badge>
          </div>
          <p className="mt-0.5 text-[13px] text-ink-secondary">
            Company-owned fleet inventory, availability, odometer thresholds, and document compliance status.
          </p>
        </div>

        <Button asChild variant="secondary">
          <Link to="/live-map">
            <MapPin className="h-3.5 w-3.5" />
            Track Demo Fleet
          </Link>
        </Button>
      </div>

      <Panel className="overflow-hidden">
        <PanelHeader className="gap-3 py-2.5">
          <div className="flex items-center gap-2">
            <Truck className="h-4 w-4 text-ink-secondary" />
            <PanelTitle>Fleet Directory</PanelTitle>
            <span className="rounded-sm border border-line bg-surface-subtle px-1.5 py-0.5 text-[11px] font-medium text-ink-secondary tabular-nums">
              {filtered.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SearchExpand
              value={search}
              onChange={setSearch}
              placeholder="Registration or type…"
              ariaLabel="Search vehicles"
              collapsedWidthClass="w-44"
              expandedWidthClass="w-60"
            />
            <TapPillGlide
              ariaLabel="Filter vehicles by status"
              layoutId="vehicles-status-pill"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'All', count: vehicles.length },
                { value: 'available', label: 'Available' },
                { value: 'assigned', label: 'Assigned' },
                { value: 'maintenance', label: 'Maintenance' },
              ]}
            />
          </div>
        </PanelHeader>

        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full min-w-[780px] border-collapse text-left text-[12.5px]">
            <thead className="border-b border-line bg-canvas/80 text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
              <tr>
                <th className="px-4 py-2">Registration</th>
                <th className="px-3 py-2">Vehicle Type</th>
                <th className="px-3 py-2 text-right">Capacity</th>
                <th className="px-3 py-2">Assigned Driver</th>
                <th className="px-3 py-2 text-right">Odometer</th>
                <th className="px-3 py-2">Next Service</th>
                <th className="px-3 py-2">Documents</th>
                <th className="px-4 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle bg-surface">
              {filtered.map((v) => {
                const docBadge = getWorstDocState(v.documents)
                const kmLeft = v.nextMaintenanceDueKm - v.odometerKm
                return (
                  <tr key={v.id} className="transition-colors hover:bg-surface-subtle/70">
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold text-ink">
                      {v.registrationNumber}
                    </td>
                    <td className="px-3 py-2.5 text-ink">{v.type}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-ink-secondary">
                      {v.capacityTons} t
                    </td>
                    <td className="px-3 py-2.5 text-ink">{getDriverName(v.id)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-ink-secondary">
                      {v.odometerKm.toLocaleString('en-IN')} km
                    </td>
                    <td className="px-3 py-2.5 text-xs">
                      <div className="tabular-nums text-ink">{formatShortDate(v.nextMaintenanceDate)}</div>
                      {kmLeft <= 500 && (
                        <div className="inline-flex items-center gap-1 text-[11px] font-medium text-status-warning">
                          <AlertTriangle className="h-3 w-3" />
                          {kmLeft <= 0 ? 'Overdue' : `${kmLeft} km left`}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant={docBadge.variant}>{docBadge.label}</Badge>
                    </td>
                    <td className="px-4 py-2.5">
                      <VehicleStatusBadge status={v.status} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  )
}
