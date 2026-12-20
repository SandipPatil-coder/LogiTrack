import * as React from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Clock,
  Crosshair,
  List,
  Map as MapIcon,
  Package,
  Pause,
  Play,
  Radio,
  RotateCcw,
  X,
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
  const [searchParams, setSearchParams] = useSearchParams()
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

  const initialVehicleFromUrl = searchParams.get('vehicle')
  const [filter, setFilter] = React.useState<MapFilterKey>('all')
  const [search, setSearch] = React.useState('')
  const [selectedVehicleId, setSelectedVehicleId] = React.useState<string | null>(
    initialVehicleFromUrl
  )
  const [sidebarMode, setSidebarMode] = React.useState<'list' | 'detail'>(
    initialVehicleFromUrl ? 'detail' : 'list'
  )
  const [selectedShipment, setSelectedShipment] = React.useState<SimulatedShipmentSummary | null>(
    null
  )
  const [mobileView, setMobileView] = React.useState<'map' | 'panel'>('map')
  const [fitTrigger, setFitTrigger] = React.useState(initialVehicleFromUrl ? 1 : 0)
  const [fitMode, setFitMode] = React.useState<'fleet' | 'selected'>(
    initialVehicleFromUrl ? 'selected' : 'fleet'
  )

  const itemRefs = React.useRef<Map<string, HTMLButtonElement>>(new Map())

  // Sync deep-link ?vehicle=<id> when arriving from Dashboard preview
  React.useEffect(() => {
    const paramId = searchParams.get('vehicle')
    if (paramId && vehicles.some((v) => v.id === paramId)) {
      setSelectedVehicleId(paramId)
      setSelectedShipment(null)
      setSidebarMode('detail')
      setFitMode('selected')
      setFitTrigger((n) => n + 1)
    }
  }, [searchParams, vehicles])

  // Scroll highlighted vehicle card into view when returning to fleet list
  React.useEffect(() => {
    if (sidebarMode === 'list' && selectedVehicleId) {
      const node = itemRefs.current.get(selectedVehicleId)
      node?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
  }, [sidebarMode, selectedVehicleId])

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
    setSidebarMode('detail')
    setFitMode('selected')
    setFitTrigger((n) => n + 1)
    setMobileView('panel')
    const nextParams = new URLSearchParams(searchParams)
    nextParams.set('vehicle', id)
    setSearchParams(nextParams, { replace: true })
  }

  const handleDeselectAll = () => {
    setSelectedVehicleId(null)
    setSelectedShipment(null)
    setSidebarMode('list')
    setFitMode('fleet')
    setFitTrigger((n) => n + 1)
    const nextParams = new URLSearchParams(searchParams)
    nextParams.delete('vehicle')
    setSearchParams(nextParams, { replace: true })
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
    <div className="flex h-[calc(100vh-56px)] min-h-[620px] w-full flex-col overflow-hidden bg-canvas">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-line bg-surface px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <h1 className="text-[16px] font-semibold tracking-[-0.02em] text-ink">
            Live Operations
          </h1>

          <div className="inline-flex items-center gap-1.5 rounded-sm border border-status-warning-border bg-status-warning-bg px-2 py-0.5 text-[10.5px] font-semibold tracking-[0.03em] text-status-warning">
            <Radio className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{DEMO_TRACKING_LABEL}</span>
          </div>

          <div className="hidden items-center gap-2 text-xs text-ink-secondary xl:flex">
            <span className="tabular-nums font-medium text-ink">
              {filteredVehicles.length} / {summary.total} vehicles
            </span>
            <span aria-hidden="true">·</span>
            <Badge variant={runState === 'running' ? 'success' : 'warning'} dot>
              {runState === 'running' ? `Running ${speed}x` : 'Paused'}
            </Badge>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="h-3 w-3 text-ink-tertiary" aria-hidden="true" />
              Updated {formatFreshnessLabel(lastTickIso)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SearchExpand
            value={search}
            onChange={setSearch}
            placeholder="Reg, driver, shipment ID…"
            ariaLabel="Search simulated fleet"
            collapsedWidthClass="w-48 sm:w-56"
            expandedWidthClass="w-64 sm:w-72"
          />

          {/* Mobile Map / Fleet toggle */}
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
              onClick={() => setMobileView('panel')}
              className={cn(
                'inline-flex h-6 items-center gap-1 rounded-[4px] px-2 text-xs font-medium',
                mobileView === 'panel' ? 'bg-surface text-ink shadow-sm' : 'text-ink-secondary'
              )}
            >
              <List className="h-3 w-3" />
              {sidebarMode === 'detail' && selectedVehicle ? 'Details' : 'Fleet'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Three-Part Workspace: Map (~68-70% left) + Floating Controls + Right Fleet/Details Sidebar */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* A. Geographic Map Area */}
        <div
          className={cn(
            'relative min-h-0 min-w-0 flex-1',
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
                setSidebarMode('detail')
                setMobileView('panel')
              }
            }}
            fitTrigger={fitTrigger}
            fitMode={fitMode}
          />

          {/* Floating Simulation Control Panel (on the map) */}
          <div
            role="region"
            aria-label="Simulation controls"
            className="absolute left-3 top-3 z-[400] flex flex-wrap items-center gap-1.5 rounded-lg border border-line bg-surface/95 p-1.5 shadow-popover backdrop-blur"
          >
            {runState === 'running' ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={pauseSimulation}
                aria-label="Pause simulation"
              >
                <Pause className="h-3.5 w-3.5" />
                Pause
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={runState === 'paused' ? resumeSimulation : startSimulation}
                aria-label={runState === 'paused' ? 'Resume simulation' : 'Start simulation'}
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

            <div className="mx-0.5 h-5 w-px bg-line" aria-hidden="true" />

            <TapPillGlide
              ariaLabel="Simulation speed"
              layoutId="floating-sim-speed-pill"
              value={String(speed) as '1' | '2' | '4'}
              onChange={(val) => setSpeed(Number(val) as SimulationSpeed)}
              options={[
                { value: '1', label: '1x' },
                { value: '2', label: '2x' },
                { value: '4', label: '4x' },
              ]}
            />

            <div className="mx-0.5 h-5 w-px bg-line" aria-hidden="true" />

            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleFitFleet}
              title="Fit all visible vehicles in view"
            >
              <Crosshair className="h-3.5 w-3.5" />
              Fit Fleet
            </Button>
          </div>

          {/* Floating Selected Vehicle Quick Deselect Pill */}
          {selectedVehicle && (
            <div className="absolute right-3 top-3 z-[400] hidden items-center gap-2 rounded-md border border-line bg-surface/95 px-2.5 py-1.5 text-xs shadow-popover backdrop-blur sm:flex">
              <span className="font-mono font-semibold text-ink">
                {selectedVehicle.registrationNumber}
              </span>
              <span className="text-ink-tertiary">selected</span>
              <button
                type="button"
                onClick={handleDeselectAll}
                className="inline-flex items-center gap-1 rounded-sm border border-line bg-canvas px-1.5 py-0.5 text-[11px] font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink"
              >
                <X className="h-3 w-3" />
                View all
              </button>
            </div>
          )}

          {/* Compact Map Legend */}
          <div className="pointer-events-none absolute bottom-4 left-3 z-[400] hidden rounded-md border border-line bg-surface/95 px-3 py-2 text-[11px] text-ink shadow-popover backdrop-blur sm:block">
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-tertiary">
              Status &amp; Route Legend
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2d6f4e]" />
                In Transit / Completed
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

        {/* B & C. Right Fleet Sidebar / Selected Vehicle Details */}
        <aside
          aria-label={
            sidebarMode === 'detail' && selectedVehicle
              ? 'Selected vehicle details'
              : 'Demo fleet sidebar'
          }
          className={cn(
            'flex w-full shrink-0 flex-col border-l border-line bg-surface lg:w-[356px] xl:w-[388px]',
            mobileView === 'panel' ? 'flex' : 'hidden lg:flex'
          )}
        >
          {sidebarMode === 'detail' && selectedVehicle ? (
            selectedShipment ? (
              <ShipmentMapPanel
                vehicle={selectedVehicle}
                shipment={selectedShipment}
                onBackToVehicle={() => setSelectedShipment(null)}
                onClose={handleDeselectAll}
              />
            ) : (
              <VehicleDetailPanel
                vehicle={selectedVehicle}
                onBackToList={() => setSidebarMode('list')}
                onDeselect={handleDeselectAll}
                onFocusRoute={handleFocusRoute}
                onSelectShipment={setSelectedShipment}
              />
            )
          ) : (
            <>
              <div className="space-y-2.5 border-b border-line px-3.5 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-ink">
                    Fleet Roster ({filteredVehicles.length})
                  </span>
                  <Badge variant={runState === 'running' ? 'success' : 'warning'} dot>
                    {runState === 'running' ? `Sim ${speed}x` : 'Paused'}
                  </Badge>
                </div>

                {/* Working Fleet Filters (derived counts only) */}
                <div className="flex flex-wrap gap-1" role="tablist" aria-label="Filter fleet">
                  {(
                    [
                      { key: 'all', label: 'All Vehicles', count: summary.total },
                      { key: 'in_transit', label: 'In Transit', count: activeCount },
                      { key: 'available', label: 'Available', count: summary.available },
                      { key: 'delayed', label: 'Delayed', count: summary.delayed },
                      { key: 'completed', label: 'Completed', count: summary.completed },
                    ] as Array<{ key: MapFilterKey; label: string; count: number }>
                  ).map((tab) => {
                    const active = filter === tab.key
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setFilter(tab.key)}
                        className={cn(
                          'inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[11px] font-medium transition-colors',
                          active
                            ? 'border-brand bg-brand text-brand-foreground'
                            : 'border-line bg-canvas text-ink-secondary hover:bg-surface-subtle hover:text-ink'
                        )}
                      >
                        <span>{tab.label}</span>
                        <span className="tabular-nums opacity-85">{tab.count}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="flex-1 divide-y divide-line-subtle overflow-y-auto scrollbar-thin">
                {filteredVehicles.length === 0 ? (
                  <div className="px-4 py-10 text-center">
                    <div className="text-xs font-medium text-ink">
                      No matching vehicles
                    </div>
                    <p className="mt-1 text-[11.5px] text-ink-secondary">
                      Try clearing your search query or switching status filter.
                    </p>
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
                      Clear filters
                    </Button>
                  </div>
                ) : (
                  filteredVehicles.map((v) => {
                    const meta = VEHICLE_TRACK_META[v.status]
                    const isSelected = v.id === selectedVehicleId
                    const pct = Math.round(v.progress * 100)
                    const shipmentLabel =
                      v.shipments.length === 0
                        ? 'No active shipment'
                        : v.shipments.length === 1
                          ? v.shipments[0].shipmentId
                          : `${v.shipments[0].shipmentId} +${v.shipments.length - 1}`

                    return (
                      <button
                        key={v.id}
                        ref={(el) => {
                          if (el) itemRefs.current.set(v.id, el)
                          else itemRefs.current.delete(v.id)
                        }}
                        type="button"
                        onClick={() => handleSelectVehicle(v.id)}
                        className={cn(
                          'relative block w-full px-3.5 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-rail',
                          isSelected
                            ? 'bg-surface-subtle ring-1 ring-inset ring-line-strong'
                            : 'hover:bg-canvas/75'
                        )}
                      >
                        {isSelected && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-accent-rail"
                          />
                        )}

                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[12px] font-semibold text-ink">
                            {v.registrationNumber}
                          </span>
                          <Badge variant={meta.badgeVariant} dot>
                            {meta.label}
                          </Badge>
                        </div>

                        <div className="mt-0.5 flex items-center justify-between gap-2 text-[11.5px] text-ink-secondary">
                          <span className="truncate">{v.driverName.replace(' (Demo)', '')}</span>
                          <span className="shrink-0 font-medium text-ink tabular-nums">
                            {v.currentSpeedKmh} km/h
                          </span>
                        </div>

                        <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-ink-tertiary">
                          <span className="inline-flex min-w-0 items-center gap-1 font-mono">
                            <Package className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span className="truncate">{shipmentLabel}</span>
                          </span>
                          <span className="shrink-0 tabular-nums">
                            {formatFreshnessLabel(v.lastUpdatedIso)}
                          </span>
                        </div>

                        <div className="mt-1 truncate text-[11px] text-ink-secondary">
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
            </>
          )}
        </aside>
      </div>
    </div>
  )
}
