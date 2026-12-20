import { Link } from 'react-router-dom'
import { ArrowRight, Truck, Users } from 'lucide-react'
import { Panel, PanelContent, PanelHeader, PanelTitle } from '@/components/ui/card'
import { VelocityTilt } from '@/components/motion'
import { computeDriverCounts } from '@/lib/fleet'
import { useApp } from '@/context/app-context'
import type { FleetCounts } from '@/types/logistics'

interface FleetOverviewPanelProps {
  fleet: FleetCounts
}

export function FleetOverviewPanel({ fleet }: FleetOverviewPanelProps) {
  const { drivers, alerts } = useApp()
  const driverCounts = computeDriverCounts(drivers)
  const docComplianceAlerts = alerts.filter(
    (a) => (a.category === 'compliance' || a.category === 'driver') && a.severity !== 'info'
  ).length

  const total = fleet.total || 1
  const assignedPct = (fleet.assigned / total) * 100
  const availablePct = (fleet.available / total) * 100
  const maintenancePct = (fleet.maintenance / total) * 100

  return (
    <VelocityTilt maxTiltDeg={1.6} className="h-full">
      <Panel className="flex h-full flex-col">
        <PanelHeader className="py-2.5">
          <div className="flex items-center gap-1.5">
            <Truck className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
            <PanelTitle>Fleet Overview</PanelTitle>
          </div>
          <Link
            to="/vehicles"
            className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary hover:text-ink"
          >
            Registry
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </PanelHeader>

        <PanelContent className="flex flex-1 flex-col justify-between space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <div className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-tertiary">
                Active Utilization
              </div>
              <div className="mt-0.5 text-2xl font-semibold tracking-[-0.02em] text-ink tabular-nums">
                {fleet.utilizationPercent !== null ? `${fleet.utilizationPercent}%` : '—'}
              </div>
              <p className="mt-0.5 text-[11px] text-ink-secondary">
                {fleet.assigned} of {fleet.available + fleet.assigned} road-ready vehicles assigned
              </p>
            </div>
            <div className="text-right">
              <div className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-tertiary">
                Total Fleet
              </div>
              <div className="mt-0.5 text-2xl font-semibold tracking-[-0.02em] text-ink tabular-nums">
                {fleet.total}
              </div>
            </div>
          </div>

          {/* Segmented fleet allocation bar */}
          <div className="space-y-2">
            <div
              className="flex h-2.5 w-full overflow-hidden rounded-sm bg-surface-subtle"
              role="img"
              aria-label={`Fleet status: ${fleet.assigned} assigned, ${fleet.available} available, ${fleet.maintenance} under maintenance`}
            >
              {assignedPct > 0 && (
                <div
                  className="bg-brand transition-all duration-300"
                  style={{ width: `${assignedPct}%` }}
                />
              )}
              {availablePct > 0 && (
                <div
                  className="bg-status-success transition-all duration-300"
                  style={{ width: `${availablePct}%` }}
                />
              )}
              {maintenancePct > 0 && (
                <div
                  className="bg-status-warning transition-all duration-300"
                  style={{ width: `${maintenancePct}%` }}
                />
              )}
            </div>

            <dl className="grid grid-cols-3 divide-x divide-line-subtle rounded-md border border-line-subtle bg-canvas/50 text-center">
              <div className="px-2 py-2">
                <dt className="flex items-center justify-center gap-1 text-[11px] text-ink-secondary">
                  <span className="h-1.5 w-1.5 rounded-full bg-status-success" aria-hidden="true" />
                  Available
                </dt>
                <dd className="mt-0.5 text-sm font-semibold text-ink tabular-nums">
                  {fleet.available}
                </dd>
              </div>
              <div className="px-2 py-2">
                <dt className="flex items-center justify-center gap-1 text-[11px] text-ink-secondary">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
                  Assigned
                </dt>
                <dd className="mt-0.5 text-sm font-semibold text-ink tabular-nums">
                  {fleet.assigned}
                </dd>
              </div>
              <div className="px-2 py-2">
                <dt className="flex items-center justify-center gap-1 text-[11px] text-ink-secondary">
                  <span className="h-1.5 w-1.5 rounded-full bg-status-warning" aria-hidden="true" />
                  Maintenance
                </dt>
                <dd className="mt-0.5 text-sm font-semibold text-ink tabular-nums">
                  {fleet.maintenance}
                </dd>
              </div>
            </dl>

            {/* Derived Driver & Compliance summary */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line-subtle bg-canvas/40 px-3 py-2 text-xs">
              <Link
                to="/drivers"
                className="inline-flex items-center gap-1.5 font-medium text-ink hover:underline"
              >
                <Users className="h-3.5 w-3.5 text-ink-tertiary" />
                <span className="tabular-nums">
                  {driverCounts.total} drivers ({driverCounts.available} available · {driverCounts.assigned} assigned)
                </span>
              </Link>
              <Link
                to="/vehicles"
                className={
                  docComplianceAlerts > 0
                    ? 'font-medium text-status-warning hover:underline tabular-nums'
                    : 'text-ink-tertiary hover:underline tabular-nums'
                }
              >
                {docComplianceAlerts} compliance alert(s)
              </Link>
            </div>
          </div>
        </PanelContent>
      </Panel>
    </VelocityTilt>
  )
}
