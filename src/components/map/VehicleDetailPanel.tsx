import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Clock,
  Crosshair,
  Gauge,
  MapPin,
  Package,
  Phone,
  Truck,
  User,
  X,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { SimulatedShipmentSummary, TrackedVehicleRecord } from '@/simulation/types'
import { formatFreshnessLabel, VEHICLE_TRACK_META } from './map-helpers'
import { formatShortDateTime } from '@/lib/utils'

interface VehicleDetailPanelProps {
  vehicle: TrackedVehicleRecord
  onBackToList: () => void
  onDeselect: () => void
  onFocusRoute: () => void
  onSelectShipment: (shipment: SimulatedShipmentSummary) => void
}

export function VehicleDetailPanel({
  vehicle,
  onBackToList,
  onDeselect,
  onFocusRoute,
  onSelectShipment,
}: VehicleDetailPanelProps) {
  const meta = VEHICLE_TRACK_META[vehicle.status]
  const progressPct = Math.round(vehicle.progress * 100)
  const cleanDriverName = vehicle.driverName.replace(' (Demo)', '')
  const primaryShipment = vehicle.shipments[0] ?? null

  return (
    <div
      aria-label={`Details for vehicle ${vehicle.registrationNumber}`}
      className="flex h-full w-full flex-col bg-surface"
    >
      {/* Top navigation & close */}
      <div className="flex items-center justify-between gap-2 border-b border-line-subtle bg-canvas/50 px-3.5 py-2">
        <button
          type="button"
          onClick={onBackToList}
          className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Fleet List
        </button>
        <button
          type="button"
          onClick={onDeselect}
          aria-label="Deselect vehicle and fit full fleet"
          title="Deselect and view full fleet"
          className="inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-[11px] font-medium text-ink-tertiary hover:bg-surface-subtle hover:text-ink"
        >
          <span>View All</span>
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Header */}
      <div className="border-b border-line px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[14px] font-semibold text-ink">
            {vehicle.registrationNumber}
          </span>
          <Badge variant={meta.badgeVariant} dot>
            {meta.label}
          </Badge>
        </div>
        <div className="mt-0.5 flex items-center justify-between text-xs text-ink-secondary">
          <span>{vehicle.vehicleType}</span>
          <span className="tabular-nums">{vehicle.capacityTons} t cap.</span>
        </div>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3.5 scrollbar-thin">
        {/* Source metadata (honest without noisy banners — never claims GPS verification) */}
        <div className="flex items-center justify-between gap-2 rounded-md border border-line bg-canvas/60 px-2.5 py-1.5 text-[11px] text-ink-secondary">
          <span>
            {vehicle.dataSource === 'gps'
              ? 'Position source: GPS device'
              : vehicle.dataSource === 'manual'
                ? 'Position source: Manual check-in'
                : 'Estimated corridor position (unverified)'}
          </span>
          <span className="tabular-nums text-ink-tertiary">
            {formatFreshnessLabel(vehicle.lastUpdatedIso)}
          </span>
        </div>

        {vehicle.delayNote && (
          <div className="flex items-start gap-2 rounded-md border border-status-danger-border bg-status-danger-bg px-3 py-2 text-xs text-ink">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-danger" />
            <div>
              <div className="font-semibold text-status-danger">Delay Explanation</div>
              <div className="mt-0.5">{vehicle.delayNote}</div>
            </div>
          </div>
        )}

        {/* Speed & progress */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-md border border-line bg-canvas/60 px-3 py-2">
            <div className="flex items-center gap-1 text-[11px] text-ink-tertiary">
              <Gauge className="h-3 w-3" />
              Current Speed
            </div>
            <div className="mt-0.5 text-base font-semibold text-ink tabular-nums">
              {vehicle.currentSpeedKmh}{' '}
              <span className="text-xs font-normal text-ink-secondary">km/h</span>
            </div>
          </div>
          <div className="rounded-md border border-line bg-canvas/60 px-3 py-2">
            <div className="flex items-center gap-1 text-[11px] text-ink-tertiary">
              <Truck className="h-3 w-3" />
              Route Progress
            </div>
            <div className="mt-0.5 text-base font-semibold text-ink tabular-nums">
              {vehicle.routeWaypoints.length >= 2 ? `${progressPct}%` : 'Idle'}
            </div>
          </div>
        </div>

        {vehicle.routeWaypoints.length >= 2 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11.5px]">
              <span className="font-medium text-ink">{vehicle.originName}</span>
              <span className="font-medium text-ink">{vehicle.destinationName}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-sm bg-surface-subtle">
              <div
                className="h-full rounded-sm transition-all duration-500"
                style={{
                  width: `${progressPct}%`,
                  backgroundColor: meta.completedColor,
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-ink-secondary tabular-nums">
              <span>
                {Math.round(vehicle.coveredDistanceKm)} / {Math.round(vehicle.totalDistanceKm)} km
              </span>
              <span>{vehicle.highway}</span>
            </div>
          </div>
        )}

        {/* Driver & trip details */}
        <section className="space-y-2 border-t border-line-subtle pt-3">
          <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.07em] text-ink-tertiary">
            Driver &amp; Trip Telemetry
          </h3>
          <dl className="space-y-2 text-[12.5px]">
            <div className="flex items-center justify-between gap-2">
              <dt className="flex items-center gap-1.5 text-ink-secondary">
                <User className="h-3.5 w-3.5 text-ink-tertiary" />
                Driver
              </dt>
              <dd className="font-medium text-ink">{vehicle.driverName}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="flex items-center gap-1.5 text-ink-secondary">
                <Phone className="h-3.5 w-3.5 text-ink-tertiary" />
                Contact
              </dt>
              <dd className="font-mono text-xs text-ink-secondary">{vehicle.driverPhone}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="flex items-center gap-1.5 text-ink-secondary">
                <MapPin className="h-3.5 w-3.5 text-ink-tertiary" />
                Location
              </dt>
              <dd className="max-w-[190px] truncate text-right text-xs font-medium text-ink">
                {vehicle.locationLabel}
              </dd>
            </div>
            {vehicle.currentPosition && (
              <div className="flex items-center justify-between gap-2">
                <dt className="text-xs text-ink-tertiary">Coordinates</dt>
                <dd className="font-mono text-[11px] text-ink-secondary tabular-nums">
                  {vehicle.currentPosition[0].toFixed(4)}, {vehicle.currentPosition[1].toFixed(4)}
                </dd>
              </div>
            )}
                <div className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-1.5 text-ink-secondary">
                    <Clock className="h-3.5 w-3.5 text-ink-tertiary" />
                    Estimated Arrival
                  </dt>
              <dd className="text-xs font-medium text-ink tabular-nums">
                {vehicle.estimatedArrivalIso
                  ? formatShortDateTime(vehicle.estimatedArrivalIso)
                  : vehicle.status === 'completed'
                    ? 'Arrived'
                    : 'Not on trip'}
              </dd>
            </div>
          </dl>
        </section>

        {/* Associated Shipments */}
        <section className="space-y-2 border-t border-line-subtle pt-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.07em] text-ink-tertiary">
              Assigned Shipments ({vehicle.shipments.length})
            </h3>
            {vehicle.tripCode && (
              <span className="font-mono text-[10.5px] text-ink-tertiary">{vehicle.tripCode}</span>
            )}
          </div>

          {vehicle.shipments.length === 0 ? (
            <div className="rounded-md border border-dashed border-line px-3 py-3 text-xs text-ink-secondary">
              No active shipments assigned. Vehicle is available for dispatch.
            </div>
          ) : (
            <div className="space-y-1.5">
              {vehicle.shipments.map((shp) => (
                <button
                  key={shp.shipmentId}
                  type="button"
                  onClick={() => onSelectShipment(shp)}
                  className="flex w-full items-start justify-between gap-2 rounded-md border border-line bg-canvas/50 px-3 py-2 text-left transition-colors hover:border-line-strong hover:bg-surface-subtle"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Package className="h-3.5 w-3.5 shrink-0 text-ink-tertiary" />
                      <span className="font-mono text-xs font-semibold text-ink">
                        {shp.shipmentId}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[11.5px] text-ink-secondary">
                      {shp.customerName}
                    </div>
                    <div className="text-[11px] text-ink-tertiary tabular-nums">
                      {shp.weightTons} t · {shp.expectedDeliveryLabel}
                    </div>
                  </div>
                  <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-ink-tertiary" />
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Required working navigation & map actions */}
      <div className="grid grid-cols-2 gap-1.5 border-t border-line bg-canvas/60 px-3.5 py-3">
        <Button type="button" variant="secondary" size="sm" onClick={onFocusRoute}>
          <Crosshair className="h-3.5 w-3.5" />
          Fit Route on Map
        </Button>
        <Button asChild variant="secondary" size="sm">
          <Link to={`/vehicles?search=${encodeURIComponent(vehicle.registrationNumber)}`}>
            <Truck className="h-3.5 w-3.5" />
            View Vehicle
          </Link>
        </Button>
        <Button asChild variant="secondary" size="sm">
          <Link to={`/drivers?search=${encodeURIComponent(cleanDriverName)}`}>
            <User className="h-3.5 w-3.5" />
            View Driver
          </Link>
        </Button>
        {primaryShipment ? (
          <Button asChild size="sm">
            <Link to={`/shipments/${encodeURIComponent(primaryShipment.shipmentId)}`}>
              <Package className="h-3.5 w-3.5" />
              View Shipment
            </Link>
          </Button>
        ) : (
          <Button asChild size="sm" variant="secondary">
            <Link to="/shipments">
              <Package className="h-3.5 w-3.5" />
              Shipments
            </Link>
          </Button>
        )}
      </div>
    </div>
  )
}
