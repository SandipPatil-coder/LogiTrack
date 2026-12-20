import * as React from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Plus,
  Users,
} from 'lucide-react'
import { Panel, PanelHeader, PanelTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SearchExpand, TapPillGlide } from '@/components/motion'
import { DriverStatusBadge } from '@/components/shared/StatusBadges'
import { getDocumentComplianceSummary } from '@/lib/fleet'
import { useApp } from '@/context/app-context'
import type { DriverStatus } from '@/types/logistics'

type DriverFilter = 'all' | DriverStatus
type SortField = 'fullName' | 'id' | 'status'
type SortDir = 'asc' | 'desc'

const PAGE_SIZE = 8

export function DriversPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { drivers, vehicles, referenceDate, compactDensity } = useApp()

  const [filter, setFilter] = React.useState<DriverFilter>('all')
  const [search, setSearch] = React.useState(() => searchParams.get('search') ?? '')
  const [sortField, setSortField] = React.useState<SortField>('fullName')
  const [sortDir, setSortDir] = React.useState<SortDir>('asc')
  const [page, setPage] = React.useState(1)

  React.useEffect(() => {
    const param = searchParams.get('search')
    if (param !== null) setSearch(param)
  }, [searchParams])

  const vehicleMap = React.useMemo(
    () => new Map(vehicles.map((v) => [v.id, v])),
    [vehicles]
  )

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = drivers.filter((d) => {
      if (filter !== 'all' && d.status !== filter) return false
      if (!q) return true
      return `${d.fullName} ${d.licenseNumber} ${d.id} ${d.phone}`
        .toLowerCase()
        .includes(q)
    })

    return [...list].sort((a, b) => {
      const cmp =
        sortField === 'fullName'
          ? a.fullName.localeCompare(b.fullName)
          : sortField === 'id'
            ? a.id.localeCompare(b.id)
            : a.status.localeCompare(b.status)
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [drivers, filter, search, sortField, sortDir])

  React.useEffect(() => {
    setPage(1)
  }, [filter, search, sortField, sortDir])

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
            Drivers
          </h1>
          <p className="mt-0.5 text-[13px] text-ink-secondary">
            Driver roster, trip-wise assignments, availability, and licence compliance.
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
            <Link to="/drivers/new">
              <Plus className="h-3.5 w-3.5" />
              Register Driver
            </Link>
          </Button>
        </div>
      </div>

      <Panel className="overflow-hidden">
        <PanelHeader className="gap-3 py-2.5">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-ink-secondary" />
            <PanelTitle>Driver Directory</PanelTitle>
            <Badge variant="neutral">{filtered.length}</Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SearchExpand
              value={search}
              onChange={setSearch}
              placeholder="Name, ID, or licence…"
              ariaLabel="Search drivers"
              collapsedWidthClass="w-44"
              expandedWidthClass="w-60"
            />
            <TapPillGlide
              ariaLabel="Filter drivers by availability"
              layoutId="drivers-status-pill"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'All', count: drivers.length },
                { value: 'available', label: 'Available' },
                { value: 'on_trip', label: 'On Trip' },
                { value: 'off_duty', label: 'Off Duty' },
              ]}
            />
          </div>
        </PanelHeader>

        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full min-w-[760px] border-collapse text-left text-[12.5px]">
            <thead className="border-b border-line bg-canvas/80 text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
              <tr>
                <th className="px-4 py-2">
                  <button
                    type="button"
                    onClick={() => toggleSort('fullName')}
                    className="inline-flex items-center gap-1 hover:text-ink"
                  >
                    Driver {sortIcon('fullName')}
                  </button>
                </th>
                <th className="px-3 py-2">
                  <button
                    type="button"
                    onClick={() => toggleSort('id')}
                    className="inline-flex items-center gap-1 hover:text-ink"
                  >
                    Driver ID {sortIcon('id')}
                  </button>
                </th>
                <th className="px-3 py-2">Contact</th>
                <th className="px-3 py-2">Licence</th>
                <th className="px-3 py-2">Assigned Vehicle</th>
                <th className="px-3 py-2">Documents</th>
                <th className="px-4 py-2">
                  <button
                    type="button"
                    onClick={() => toggleSort('status')}
                    className="inline-flex items-center gap-1 hover:text-ink"
                  >
                    Availability {sortIcon('status')}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle bg-surface">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <div className="text-[13px] font-medium text-ink">No matching drivers</div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="mt-3"
                      onClick={() => {
                        setFilter('all')
                        setSearch('')
                      }}
                    >
                      Clear Filters
                    </Button>
                  </td>
                </tr>
              ) : (
                rows.map((d) => {
                  const vehicle = d.assignedVehicleId ? vehicleMap.get(d.assignedVehicleId) : null
                  const docBadge = getDocumentComplianceSummary(d.documents, referenceDate)
                  return (
                    <tr
                      key={d.id}
                      onClick={() => navigate(`/drivers/${encodeURIComponent(d.id)}`)}
                      className="cursor-pointer transition-colors hover:bg-surface-subtle/75"
                    >
                      <td className={`px-4 font-medium text-ink ${cellPadY}`}>
                        {d.fullName}
                      </td>
                      <td className={`px-3 font-mono text-xs text-ink-secondary ${cellPadY}`}>
                        {d.id}
                      </td>
                      <td className={`px-3 font-mono text-xs text-ink-secondary ${cellPadY}`}>
                        {d.phone}
                      </td>
                      <td className={`px-3 font-mono text-xs text-ink ${cellPadY}`}>
                        {d.licenseNumber}
                      </td>
                      <td className={`px-3 whitespace-nowrap ${cellPadY}`}>
                        {vehicle ? (
                          <span className="font-mono text-xs font-medium text-ink">
                            {vehicle.registrationNumber}
                          </span>
                        ) : (
                          <span className="text-xs italic text-ink-tertiary">Unassigned</span>
                        )}
                      </td>
                      <td className={`px-3 whitespace-nowrap ${cellPadY}`}>
                        <Badge variant={docBadge.variant}>{docBadge.label}</Badge>
                      </td>
                      <td className={`px-4 whitespace-nowrap ${cellPadY}`}>
                        <DriverStatusBadge status={d.status} />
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
              of <span className="font-medium text-ink">{filtered.length}</span> drivers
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
