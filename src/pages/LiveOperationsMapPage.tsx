import * as React from 'react'
import {
  Crosshair,
  List,
  Map as MapIcon,
  Pause,
  Play,
  Radio,
  RotateCcw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { SearchExpand, TapPillGlide } from '@/components/motion'
import { FleetMapCanvas } from '@/components/map/FleetMapCanvas'
import { VehicleDetailPanel } from '@/components/map/VehicleDetailPanel'
import { ShipmentMapPanel } from '@/components/map/ShipmentMapPanel'
import { formatFreshnessLabel, VEHICLE_TRACK_META } from '@/components/map/map-helpers'
import { DEMO_TRACKING_LABEL } from '@/simulation/demo-fleet'
import { useSimulation } from '@/simulation/simulation-context'
import type {
  SimulatedShipmentSummary,
  SimulationSpeed,
} from '@/simulation/types'
import { cn } from '@/lib/utils'

type MapFilterKey = 'all' | 'in_transit' | 'available' | 'delayed' | 'completed'

export function LiveOperationsMapPage() {
  const {
    vehicles,
    summary,
    runState,
    speed,
    lastTickIso,
    startSimulation,
    pauseSimulation,
    resumeSimulation,
    resetSimulation,
    setSpeed,
  } = useSimulation()

  const [filter, setFilter] = React.useState<MapFilterKey>('all')
  const [search, setSearch] = React.useState('')
  const [selectedVehicleId, setSelectedVehicleId] = React.useState<string | null>('SIM-VEH-01')
  const [selectedShipment, setSelectedShipment] = React.useState<SimulatedShipmentSummary | null>(
    null
  )
  const [mobileView, setMobileView] = React.useState<'map' | 'list'>('map')
  const [fitTrigger, setFitTrigger] = React.useState(0)
  const [fitMode, setFitMode] = React.useState<'fleet' | 'selected'>('fleet')

  const filteredVehicles = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return vehicles.filter((v) => {
      if (filter === 'in_transit') {
        if (!['in_transit', 'at_pickup', 'at_delivery'].includes(v.status)) return false
      } else if (filter !== 'all' && v.status !== filter) {
        return false
      }

      if (!q) return true
      const haystack = [
        v.registrationNumber,
        v.driverName,
        v.tripCode ?? '',
        v.originName,
        v.destinationName,
        ...v.shipments.map((s) => `${s.shipmentId} ${s.customerName}`),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [vehicles, filter, search])

  const selectedVehicle = React.useMemo(
    () => vehicles.find((v) => v.id === selectedVehicleId) ?? null,
    [vehicles, selectedVehicleId]
  )

  const handleSelectVehicle = (id: string) => {
    setSelectedVehicleId(id)
    setSelectedShipment(null)
    setFitMode('selected')
    setFitTrigger((n) => n + 1)
    setMobileView('map')
  }

  const handleFitFleet = () => {
    setFitMode('fleet')
    setFitTrigger((n) => n + 1)
  }

  const handleFocusRoute = () => {
    setFitMode('selected')
    setFitTrigger((n) => n + 1)
  }

  const activeCount = summary.inTransit + summary.atPickup + summary.atDelivery

  return (
    <div className="flex h-[calc(100vh-56px)] min-h-[600px] w-full flex-col overflow-hidden bg-canvas">
      {/* Explicit Demo Banner + Simulation Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-line bg-surface px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-sm border border-status-warning-border bg-status-warning-bg px-2 py-1 text-[11px] font-semibold tracking-[0.03em] text-status-warning">
            <Radio className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{DEMO_TRACKING_LABEL}</span>
          </div>
          <span className="hidden text-xs text-ink-secondary xl:inline tabular-nums">
            Last tick: {formatFreshnessLabel(lastTickIso)} · Not connected to live GPS hardware
          </span>
        </div>

        {/* Simulation Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-md border border-line bg-surface-subtle p-0.5">
            {runState === 'running' ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={pauseSimulation}
                className="border-0 shadow-none"
              >
                <Pause className="h-3.5 w-3.5" />
                Pause
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={runState === 'paused' ? resumeSimulation : startSimulation}
              >
                <Play className="h-3.5 w-3.5" />
                {runState === 'paused' ? 'Resume' : 'Start'}
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                resetSimulation()
                setSelectedShipment(null)
              }}
              aria-label="Reset simulation"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          </div>

          <TapPillGlide
            ariaLabel="Simulation speed"
            layoutId="sim-speed-pill"
            value={String(speed) as '1' | '2' | '4'}
            onChange={(val) => setSpeed(Number(val) as SimulationSpeed)}
            options={[
              { value: '1', label: '1x' },
              { value: '2', label: '2x' },
              { value: '4', label: '4x' },
            ]}
          />

          <Button type="button" variant="secondary" size="sm" onClick={handleFitFleet}>
            <Crosshair className="h-3.5 w-3.5" />
            Fit Fleet
          </Button>

          {/* Mobile list/map switch */}
          <div className="inline-flex rounded-md border border-line bg-surface-subtle p-0.5 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileView('map')}
              className={cn(
                'inline-flex h-6 items-center gap-1 rounded-[4px] px-2 text-xs font-medium',
                mobileView === 'map' ? 'bg-surface text-ink shadow-sm' : 'text-ink-secondary'
              )}
            >
              <MapIcon className="h-3 w-3" />
              Map
            </button>
            <button
              type="button"
              onClick={() => setMobileView('list')}
              className={cn(
                'inline-flex h-6 items-center gap-1 rounded-[4px] px-2 text-xs font-medium',
                mobileView === 'list' ? 'bg-surface text-ink shadow-sm' : 'text-ink-secondary'
              )}
            >
              <List className="h-3 w-3" />
              Fleet
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Left Fleet List Sidebar */}
        <aside
          className={cn(
            'flex w-full flex-col border-r border-line bg-surface lg:w-[320px] xl:w-[344px] shrink-0',
            mobileView === 'list' ? 'flex' : 'hidden lg:flex'
          )}
        >
          <div className="space-y-2.5 border-b border-line px-3.5 py-3">
            <div className="flex items-center justify-between">
              <h1 className="text-[14px] font-semibold tracking-[-0.015em] text-ink">
                Demo Fleet Roster
              </h1>
              <Badge variant={runState === 'running' ? 'success' : 'warning'} dot>
                {runState === 'running' ? `Running ${speed}x` : 'Paused'}
              </Badge>
            </div>

            <SearchExpand
              value={search}
              onChange={setSearch}
              placeholder="Driver, reg, shipment ID…"
              ariaLabel="Search simulated fleet"
              collapsedWidthClass="w-full"
              expandedWidthClass="w-full"
            />

            <div className="flex flex-wrap gap-1">
              {(
                [
                  { key: 'all', label: 'All', count: summary.total },
                  { key: 'in_transit', label: 'Active', count: activeCount },
                  { key: 'delayed', label: 'Delayed', count: summary.delayed },
                  { key: 'available', label: 'Available', count: summary.available },
                  { key: 'completed', label: 'Done', count: summary.completed },
                ] as Array<{ key: MapFilterKey; label: string; count: number }>
              ).map((tab) => {
                const active = filter === tab.key
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilter(tab.key)}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[11px] font-medium transition-colors',
                      active
                        ? 'border-brand bg-brand text-brand-foreground'
                        : 'border-line bg-canvas text-ink-secondary hover:bg-surface-subtle hover:text-ink'
                    )}
                  >
                    <span>{tab.label}</span>
                    <span className="tabular-nums opacity-80">{tab.count}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex-1 divide-y divide-line-subtle overflow-y-auto scrollbar-thin">
            {filteredVehicles.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-ink-secondary">
                No demo vehicles match your filter.
              </div>
            ) : (
              filteredVehicles.map((v) => {
                const meta = VEHICLE_TRACK_META[v.status]
                const isSelected = v.id === selectedVehicleId
                const pct = Math.round(v.progress * 100)
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => handleSelectVehicle(v.id)}
                    className={cn(
                      'block w-full px-3.5 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-rail',
                      isSelected ? 'bg-surface-subtle ring-1 ring-inset ring-line-strong' : 'hover:bg-canvas/80'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[12px] font-semibold text-ink">
                        {v.registrationNumber}
                      </span>
                      <Badge variant={meta.badgeVariant} dot>
                        {meta.label}
                      </Badge>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between text-[11.5px] text-ink-secondary">
                      <span className="truncate">{v.driverName.replace(' (Demo)', '')}</span>
                      <span className="shrink-0 tabular-nums font-medium text-ink">
                        {v.currentSpeedKmh} km/h
                      </span>
                    </div>
                    <div className="mt-1 truncate text-[11px] text-ink-tertiary">
                      {v.routeWaypoints.length >= 2
                        ? `${v.originName} → ${v.destinationName}`
                        : v.locationLabel}
                    </div>
                    {v.routeWaypoints.length >= 2 && (
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-sm bg-line-subtle">
                          <div
                            className="h-full rounded-sm transition-all duration-500"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: meta.completedColor,
                            }}
                          />
                        </div>
                        <span className="w-8 text-right font-mono text-[10px] text-ink-tertiary tabular-nums">
                          {pct}%
                        </span>
                      </div>
                    )}
                  </button>
                )
              })
            )}
          </div>
        </aside>

        {/* Center Map Area */}
        <div
          className={cn(
            'relative min-h-0 flex-1',
            mobileView === 'map' ? 'block' : 'hidden lg:block'
          )}
        >
          <FleetMapCanvas
            vehicles={filteredVehicles}
            selectedVehicleId={selectedVehicleId}
            onSelectVehicle={handleSelectVehicle}
            onSelectShipmentFromPin={(vehId) => {
              const target = vehicles.find((v) => v.id === vehId)
              if (target && target.shipments[0]) {
                setSelectedVehicleId(vehId)
                setSelectedShipment(target.shipments[0])
              }
            }}
            fitTrigger={fitTrigger}
            fitMode={fitMode}
          />

          {/* Compact Map Legend */}
          <div className="pointer-events-none absolute bottom-4 left-4 z-[400] hidden rounded-md border border-line bg-surface/95 px-3 py-2 text-[11px] text-ink shadow-popover backdrop-blur sm:block">
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-tertiary">
              Status Legend
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2d6f4e]" />
                In Transit / Done
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#3f5f7a]" />
                At Pickup
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#b47418]" />
                At Delivery
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#b13c3c]" />
                Delayed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#5f6c7b]" />
                Available
              </span>
            </div>
          </div>
        </div>

        {/* Right Detail Inspector Panel (Desktop docked, mobile overlay) */}
        {selectedVehicle && (
          <div className="fixed inset-x-0 bottom-0 z-30 max-h-[65vh] overflow-y-auto shadow-drawer lg:static lg:max-h-none lg:shadow-none">
            {selectedShipment ? (
              <ShipmentMapPanel
                vehicle={selectedVehicle}
                shipment={selectedShipment}
                onBackToVehicle={() => setSelectedShipment(null)}
                onClose={() => {
                  setSelectedShipment(null)
                  setSelectedVehicleId(null)
                }}
              />
            ) : (
              <VehicleDetailPanel
                vehicle={selectedVehicle}
                onClose={() => setSelectedVehicleId(null)}
                onFocusRoute={handleFocusRoute}
                onSelectShipment={setSelectedShipment}
              />
            )}
          </div>
        )}
      </div>
    </div>
  )
}
