import * as React from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Plus,
  Truck,
} from 'lucide-react'
import { Panel, PanelHeader, PanelTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SearchExpand, TapPillGlide } from '@/components/motion'
import { VehicleStatusBadge } from '@/components/shared/StatusBadges'
import { getDocumentComplianceSummary } from '@/lib/fleet'
import { useApp } from '@/context/app-context'
import { formatShortDate } from '@/lib/utils'
import type { VehicleStatus } from '@/types/logistics'

type VehFilter = 'all' | VehicleStatus
type SortField = 'registrationNumber' | 'capacityTons' | 'nextMaintenanceDate' | 'status'
type SortDir = 'asc' | 'desc'

const PAGE_SIZE = 8

export function VehiclesPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { vehicles, drivers, trips, referenceDate, compactDensity } = useApp()

  const [filter, setFilter] = React.useState<VehFilter>('all')
  const [typeFilter, setTypeFilter] = React.useState('all')
  const [search, setSearch] = React.useState(() => searchParams.get('search') ?? '')
  const [sortField, setSortField] = React.useState<SortField>('registrationNumber')
  const [sortDir, setSortDir] = React.useState<SortDir>('asc')
  const [page, setPage] = React.useState(1)

  React.useEffect(() => {
    const param = searchParams.get('search')
    if (param !== null) setSearch(param)
  }, [searchParams])

  const vehicleTypes = React.useMemo(
    () => Array.from(new Set(vehicles.map((v) => v.type))).sort(),
    [vehicles]
  )

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = vehicles.filter((v) => {
      if (filter !== 'all' && v.status !== filter) return false
      if (typeFilter !== 'all' && v.type !== typeFilter) return false
      if (!q) return true
      const driver = drivers.find((d) => d.assignedVehicleId === v.id)?.fullName ?? ''
      return `${v.registrationNumber} ${v.type} ${v.manufacturer ?? ''} ${v.model ?? ''} ${driver}`
        .toLowerCase()
        .includes(q)
    })

    return [...list].sort((a, b) => {
      let cmp = 0
      if (sortField === 'registrationNumber') {
        cmp = a.registrationNumber.localeCompare(b.registrationNumber)
      } else if (sortField === 'capacityTons') {
        cmp = a.capacityTons - b.capacityTons
      } else if (sortField === 'nextMaintenanceDate') {
        cmp =
          new Date(a.nextMaintenanceDate).getTime() - new Date(b.nextMaintenanceDate).getTime()
      } else {
        cmp = a.status.localeCompare(b.status)
      }
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [vehicles, drivers, filter, typeFilter, search, sortField, sortDir])

  React.useEffect(() => {
    setPage(1)
  }, [filter, typeFilter, search, sortField, sortDir])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageStart = (safePage - 1) * PAGE_SIZE
  const rows = filtered.slice(pageStart, pageStart + PAGE_SIZE)

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setSortField(field)
      setSortDir('asc')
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

  const cellPadY = compactDensity ? 'py-1.5' : 'py-2.5'

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-ink">
            Vehicles
          </h1>
          <p className="mt-0.5 text-[13px] text-ink-secondary">
            Company-owned fleet inventory, availability, assignments, maintenance, and compliance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="secondary">
            <Link to="/live-map">
              <MapPin className="h-3.5 w-3.5" />
              Live Map
            </Link>
          </Button>
          <Button asChild>
            <Link to="/vehicles/new">
              <Plus className="h-3.5 w-3.5" />
              Register Vehicle
            </Link>
          </Button>
        </div>
      </div>

      <Panel className="overflow-hidden">
        <PanelHeader className="gap-3 py-2.5">
          <div className="flex items-center gap-2">
            <Truck className="h-4 w-4 text-ink-secondary" />
            <PanelTitle>Fleet Directory</PanelTitle>
            <Badge variant="neutral">{filtered.length}</Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SearchExpand
              value={search}
              onChange={setSearch}
              placeholder="Registration, type, driver…"
              ariaLabel="Search vehicles"
              collapsedWidthClass="w-44"
              expandedWidthClass="w-60"
            />
            <select
              aria-label="Filter by vehicle type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-8 rounded-md border border-line bg-input px-2.5 text-xs text-ink shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-rail/40"
            >
              <option value="all">All types</option>
              {vehicleTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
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
          <table className="w-full min-w-[880px] border-collapse text-left text-[12.5px]">
            <thead className="border-b border-line bg-canvas/80 text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
              <tr>
                <th className="px-4 py-2">
                  <button
                    type="button"
                    onClick={() => toggleSort('registrationNumber')}
                    className="inline-flex items-center gap-1 hover:text-ink"
                  >
                    Registration {sortIcon('registrationNumber')}
                  </button>
                </th>
                <th className="px-3 py-2">Vehicle Type</th>
                <th className="px-3 py-2 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('capacityTons')}
                    className="inline-flex items-center gap-1 hover:text-ink"
                  >
                    Capacity {sortIcon('capacityTons')}
                  </button>
                </th>
                <th className="px-3 py-2">Current Driver</th>
                <th className="px-3 py-2">Current Trip</th>
                <th className="px-3 py-2">
                  <button
                    type="button"
                    onClick={() => toggleSort('nextMaintenanceDate')}
                    className="inline-flex items-center gap-1 hover:text-ink"
                  >
                    Maintenance {sortIcon('nextMaintenanceDate')}
                  </button>
                </th>
                <th className="px-3 py-2">Documents</th>
                <th className="px-4 py-2">
                  <button
                    type="button"
                    onClick={() => toggleSort('status')}
                    className="inline-flex items-center gap-1 hover:text-ink"
                  >
                    Status {sortIcon('status')}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle bg-surface">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center">
                    <div className="text-[13px] font-medium text-ink">No matching vehicles</div>
                    <p className="mt-1 text-xs text-ink-secondary">
                      Adjust your filters or register a new company vehicle.
                    </p>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="mt-3"
                      onClick={() => {
                        setFilter('all')
                        setTypeFilter('all')
                        setSearch('')
                      }}
                    >
                      Clear Filters
                    </Button>
                  </td>
                </tr>
              ) : (
                rows.map((v) => {
                  const driver = drivers.find((d) => d.assignedVehicleId === v.id)
                  const activeTrip = trips.find(
                    (t) =>
                      t.vehicleId === v.id &&
                      t.status !== 'completed' &&
                      t.status !== 'cancelled'
                  )
                  const docBadge = getDocumentComplianceSummary(v.documents, referenceDate)
                  const kmLeft = v.nextMaintenanceDueKm - v.odometerKm
                  return (
                    <tr
                      key={v.id}
                      onClick={() => navigate(`/vehicles/${encodeURIComponent(v.id)}`)}
                      className="cursor-pointer transition-colors hover:bg-surface-subtle/75"
                    >
                      <td className={`px-4 whitespace-nowrap ${cellPadY}`}>
                        <div className="font-mono text-xs font-semibold text-ink">
                          {v.registrationNumber}
                        </div>
                        <div className="font-mono text-[10.5px] text-ink-tertiary">{v.id}</div>
                      </td>
                      <td className={`px-3 text-ink ${cellPadY}`}>
                        <div>{v.type}</div>
                        {(v.manufacturer || v.model) && (
                          <div className="text-[11px] text-ink-tertiary">
                            {[v.manufacturer, v.model].filter(Boolean).join(' ')}
                          </div>
                        )}
                      </td>
                      <td className={`px-3 text-right tabular-nums text-ink-secondary ${cellPadY}`}>
                        {v.capacityTons} t
                      </td>
                      <td className={`px-3 whitespace-nowrap ${cellPadY}`}>
                        {driver ? (
                          <span className="text-ink">{driver.fullName}</span>
                        ) : (
                          <span className="text-xs italic text-ink-tertiary">Unassigned</span>
                        )}
                      </td>
                      <td className={`px-3 whitespace-nowrap ${cellPadY}`}>
                        {activeTrip ? (
                          <span className="font-mono text-[11.5px] text-ink">
                            {activeTrip.tripCode}
                          </span>
                        ) : (
                          <span className="text-xs text-ink-tertiary">—</span>
                        )}
                      </td>
                      <td className={`px-3 text-xs whitespace-nowrap ${cellPadY}`}>
                        <div className="tabular-nums text-ink">
                          {formatShortDate(v.nextMaintenanceDate)}
                        </div>
                        {kmLeft <= 500 && (
                          <div className="inline-flex items-center gap-1 text-[11px] font-medium text-status-warning">
                            <AlertTriangle className="h-3 w-3" />
                            {kmLeft <= 0 ? 'Due now' : `${kmLeft} km left`}
                          </div>
                        )}
                      </td>
                      <td className={`px-3 whitespace-nowrap ${cellPadY}`}>
                        <Badge variant={docBadge.variant}>{docBadge.label}</Badge>
                      </td>
                      <td className={`px-4 whitespace-nowrap ${cellPadY}`}>
                        <VehicleStatusBadge status={v.status} />
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {filtered.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle bg-canvas/50 px-4 py-2.5 text-xs text-ink-secondary">
            <div className="tabular-nums">
              Showing <span className="font-medium text-ink">{pageStart + 1}</span>–
              <span className="font-medium text-ink">
                {Math.min(pageStart + PAGE_SIZE, filtered.length)}
              </span>{' '}
              of <span className="font-medium text-ink">{filtered.length}</span> vehicles
            </div>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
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
                Next <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </Panel>
    </div>
  )
}
