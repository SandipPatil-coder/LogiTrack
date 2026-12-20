import * as React from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MapPin, Users } from 'lucide-react'
import { Panel, PanelHeader, PanelTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SearchExpand, TapPillGlide } from '@/components/motion'
import { DriverStatusBadge } from '@/components/shared/StatusBadges'
import { useApp } from '@/context/app-context'
import type { DriverStatus } from '@/types/logistics'

type DriverFilter = 'all' | DriverStatus

export function DriversPage() {
  const [searchParams] = useSearchParams()
  const { drivers, vehicles, referenceDate } = useApp()
  const [filter, setFilter] = React.useState<DriverFilter>('all')
  const [search, setSearch] = React.useState(() => searchParams.get('search') ?? '')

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
    return drivers.filter((d) => {
      if (filter !== 'all' && d.status !== filter) return false
      if (!q) return true
      return `${d.fullName} ${d.licenseNumber} ${d.id}`.toLowerCase().includes(q)
    })
  }, [drivers, filter, search])

  const getDocHealth = (docs: typeof drivers[number]['documents']) => {
    const now = referenceDate.getTime()
    let expired = 0
    let soon = 0
    for (const doc of docs) {
      const days = Math.ceil((new Date(doc.expiryDate).getTime() - now) / (1000 * 60 * 60 * 24))
      if (days < 0) expired += 1
      else if (days <= 30) soon += 1
    }
    if (expired > 0) return { label: `${expired} expired (warn)`, variant: 'danger' as const }
    if (soon > 0) return { label: `${soon} expiring soon`, variant: 'warning' as const }
    return { label: 'Compliant', variant: 'success' as const }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-ink">
              Drivers
            </h1>
            <Badge variant="neutral">Preview roster</Badge>
          </div>
          <p className="mt-0.5 text-[13px] text-ink-secondary">
            Driver roster, availability, trip-wise vehicle assignment, and compliance warnings.
          </p>
        </div>

        <Button asChild variant="secondary">
          <Link to="/live-map">
            <MapPin className="h-3.5 w-3.5" />
            Demo Positions
          </Link>
        </Button>
      </div>

      <Panel className="overflow-hidden">
        <PanelHeader className="gap-3 py-2.5">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-ink-secondary" />
            <PanelTitle>Driver Directory</PanelTitle>
            <span className="rounded-sm border border-line bg-surface-subtle px-1.5 py-0.5 text-[11px] font-medium text-ink-secondary tabular-nums">
              {filtered.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SearchExpand
              value={search}
              onChange={setSearch}
              placeholder="Name or license…"
              ariaLabel="Search drivers"
              collapsedWidthClass="w-44"
              expandedWidthClass="w-60"
            />
            <TapPillGlide
              ariaLabel="Filter drivers by status"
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
          <table className="w-full min-w-[700px] border-collapse text-left text-[12.5px]">
            <thead className="border-b border-line bg-canvas/80 text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
              <tr>
                <th className="px-4 py-2">Driver</th>
                <th className="px-3 py-2">Contact</th>
                <th className="px-3 py-2">License Number</th>
                <th className="px-3 py-2">Assigned Vehicle</th>
                <th className="px-3 py-2">Document Status</th>
                <th className="px-4 py-2">Availability</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle bg-surface">
              {filtered.map((d) => {
                const vehicle = d.assignedVehicleId ? vehicleMap.get(d.assignedVehicleId) : null
                const docHealth = getDocHealth(d.documents)
                return (
                  <tr key={d.id} className="transition-colors hover:bg-surface-subtle/70">
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-ink">{d.fullName}</div>
                      <div className="font-mono text-[11px] text-ink-tertiary">{d.id}</div>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-xs text-ink-secondary">{d.phone}</td>
                    <td className="px-3 py-2.5 font-mono text-xs text-ink">{d.licenseNumber}</td>
                    <td className="px-3 py-2.5">
                      {vehicle ? (
                        <span className="font-mono text-xs font-medium text-ink">
                          {vehicle.registrationNumber}
                        </span>
                      ) : (
                        <span className="text-xs italic text-ink-tertiary">Unassigned</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant={docHealth.variant}>{docHealth.label}</Badge>
                    </td>
                    <td className="px-4 py-2.5">
                      <DriverStatusBadge status={d.status} />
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
