import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, MapPin, Package, Truck, User, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { SimulatedShipmentSummary, TrackedVehicleRecord } from '@/simulation/types'
import { formatFreshnessLabel } from './map-helpers'

interface ShipmentMapPanelProps {
  vehicle: TrackedVehicleRecord
  shipment: SimulatedShipmentSummary
  onBackToVehicle: () => void
  onClose: () => void
}

const SHIPMENT_SIM_BADGE: Record<
  SimulatedShipmentSummary['status'],
  { label: string; variant: 'success' | 'warning' | 'danger' | 'info' }
> = {
  at_pickup: { label: 'At Pickup', variant: 'info' },
  in_transit: { label: 'In Transit', variant: 'success' },
  delayed: { label: 'Delayed', variant: 'danger' },
  at_delivery: { label: 'At Delivery', variant: 'warning' },
  delivered: { label: 'Delivered', variant: 'success' },
}

export function ShipmentMapPanel({
  vehicle,
  shipment,
  onBackToVehicle,
  onClose,
}: ShipmentMapPanelProps) {
  const badge = SHIPMENT_SIM_BADGE[shipment.status]

  return (
    <div
      aria-label={`Shipment details for ${shipment.shipmentId}`}
      className="flex h-full w-full flex-col bg-surface"
    >
      <div className="flex items-start justify-between gap-2 border-b border-line px-4 py-3.5">
        <div className="min-w-0">
          <button
            type="button"
            onClick={onBackToVehicle}
            className="mb-1 inline-flex items-center gap-1 text-[11px] font-medium text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-3 w-3" />
            Back to {vehicle.registrationNumber}
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[13.5px] font-semibold text-ink">
              {shipment.shipmentId}
            </span>
            <Badge variant={badge.variant} dot>
              {badge.label}
            </Badge>
          </div>
          <div className="mt-0.5 text-xs text-ink-secondary">{shipment.customerName}</div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close shipment panel"
          className="rounded-md p-1 text-ink-tertiary hover:bg-surface-subtle hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3.5 scrollbar-thin">
        <div className="flex items-center justify-between gap-2 rounded-md border border-line bg-canvas/60 px-2.5 py-1.5 text-[11px] text-ink-secondary">
          <span>Estimated corridor position (unverified)</span>
          <span className="tabular-nums text-ink-tertiary">
            {formatFreshnessLabel(vehicle.lastUpdatedIso)}
          </span>
        </div>

        <dl className="divide-y divide-line-subtle rounded-md border border-line bg-canvas/50 text-[12.5px]">
          <div className="flex items-center justify-between gap-2 px-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-ink-secondary">
              <MapPin className="h-3.5 w-3.5 text-status-success" />
              Pickup
            </dt>
            <dd className="font-medium text-ink">{vehicle.originName}</dd>
          </div>
          <div className="flex items-center justify-between gap-2 px-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-ink-secondary">
              <MapPin className="h-3.5 w-3.5 text-ink" />
              Delivery
            </dt>
            <dd className="font-medium text-ink">{vehicle.destinationName}</dd>
          </div>
          <div className="flex items-center justify-between gap-2 px-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-ink-secondary">
              <Package className="h-3.5 w-3.5 text-ink-tertiary" />
              Cargo
            </dt>
            <dd className="text-right text-xs font-medium text-ink">
              {shipment.cargoSummary} · {shipment.weightTons} t
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2 px-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-ink-secondary">
              <Truck className="h-3.5 w-3.5 text-ink-tertiary" />
              Vehicle
            </dt>
            <dd className="font-mono text-xs font-semibold text-ink">
              {vehicle.registrationNumber}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2 px-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-ink-secondary">
              <User className="h-3.5 w-3.5 text-ink-tertiary" />
              Driver
            </dt>
            <dd className="font-medium text-ink">{vehicle.driverName}</dd>
          </div>
        </dl>

        <div className="rounded-md border border-line bg-surface p-3 space-y-1.5 text-xs">
          <div className="font-semibold text-ink">Latest Recorded Update</div>
          <div className="text-ink-secondary">
            {vehicle.delayNote ?? vehicle.locationLabel}
          </div>
          <div className="text-[11px] text-ink-tertiary tabular-nums">
            Expected: {shipment.expectedDeliveryLabel} · Updated {formatFreshnessLabel(vehicle.lastUpdatedIso)}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-line bg-canvas/60 px-4 py-3">
        <Button asChild size="sm" className="w-full">
          <Link to={`/shipments/${encodeURIComponent(shipment.shipmentId)}`}>
            Open Shipment Details
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>
    </div>
  )
}
