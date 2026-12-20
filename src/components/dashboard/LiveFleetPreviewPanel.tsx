import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Map as MapIcon, Radio } from 'lucide-react'
import { Panel, PanelHeader, PanelTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { NumberOdometer } from '@/components/motion'
import { FleetMapCanvas } from '@/components/map/FleetMapCanvas'
import { useSimulation } from '@/simulation/simulation-context'

export function LiveFleetPreviewPanel() {
  const navigate = useNavigate()
  const { vehicles, summary, runState, speed } = useSimulation()
  const activeCount = summary.inTransit + summary.atPickup + summary.atDelivery

  return (
    <Panel className="flex h-full flex-col overflow-hidden">
      <PanelHeader className="py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <MapIcon className="h-4 w-4 text-accent-rail" aria-hidden="true" />
          <PanelTitle>Live Fleet Overview</PanelTitle>
          <span className="inline-flex items-center gap-1 rounded-sm border border-status-warning-border bg-status-warning-bg px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-status-warning">
            <Radio className="h-2.5 w-2.5" aria-hidden="true" />
            Simulated · {runState === 'running' ? `${speed}x` : 'Paused'}
          </span>
        </div>

        <Button asChild size="sm" variant="secondary">
          <Link to="/live-map">
            Open Live Operations Map
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Button>
      </PanelHeader>

      {/* Derived simulation KPI strip */}
      <dl className="grid grid-cols-3 divide-x divide-y divide-line-subtle border-b border-line-subtle bg-canvas/50 sm:grid-cols-5 sm:divide-y-0">
        <div className="px-3 py-2">
          <dt className="text-[10.5px] font-medium text-ink-secondary">Total Demo</dt>
          <dd className="text-base font-semibold text-ink tabular-nums">
            <NumberOdometer value={summary.total} />
          </dd>
        </div>
        <div className="px-3 py-2">
          <dt className="text-[10.5px] font-medium text-ink-secondary">In Transit</dt>
          <dd className="text-base font-semibold text-status-success tabular-nums">
            <NumberOdometer value={activeCount} />
          </dd>
        </div>
        <div className="px-3 py-2">
          <dt className="text-[10.5px] font-medium text-ink-secondary">Available</dt>
          <dd className="text-base font-semibold text-ink tabular-nums">
            <NumberOdometer value={summary.available} />
          </dd>
        </div>
        <div className="px-3 py-2">
          <dt className="text-[10.5px] font-medium text-ink-secondary">Delayed</dt>
          <dd className="text-base font-semibold text-status-danger tabular-nums">
            <NumberOdometer value={summary.delayed} />
          </dd>
        </div>
        <div className="col-span-2 px-3 py-2 sm:col-span-1">
          <dt className="text-[10.5px] font-medium text-ink-secondary">Completed</dt>
          <dd className="text-base font-semibold text-ink tabular-nums">
            <NumberOdometer value={summary.completed} />
          </dd>
        </div>
      </dl>

      {/* Interactive preview map canvas */}
      <div className="relative h-[280px] w-full flex-1 min-h-[260px]">
        <FleetMapCanvas
          vehicles={vehicles}
          compact
          onSelectVehicle={(vehicleId) =>
            navigate(`/live-map?vehicle=${encodeURIComponent(vehicleId)}`)
          }
        />
        <Link
          to="/live-map"
          aria-label="Expand full Live Operations Map"
          className="absolute bottom-3 right-3 z-[400] inline-flex items-center gap-1.5 rounded-md border border-line bg-surface/95 px-2.5 py-1.5 text-[11.5px] font-medium text-ink shadow-popover backdrop-blur transition-colors hover:bg-surface-subtle"
        >
          <span>Full control tower</span>
          <ArrowRight className="h-3 w-3 text-accent-rail" />
        </Link>
      </div>
    </Panel>
  )
}
