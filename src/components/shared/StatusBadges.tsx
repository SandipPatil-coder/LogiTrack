import { Badge } from '@/components/ui/badge'
import type {
  AlertSeverity,
  DriverStatus,
  ShipmentStatus,
  VehicleStatus,
} from '@/types/logistics'

const SHIPMENT_STATUS_META: Record<
  ShipmentStatus,
  { label: string; variant: 'neutral' | 'success' | 'warning' | 'danger' | 'info' }
> = {
  registered: { label: 'Registered', variant: 'neutral' },
  pending: { label: 'Pending Allocation', variant: 'neutral' },
  assigned: { label: 'Assigned', variant: 'info' },
  dispatched: { label: 'Dispatched', variant: 'info' },
  in_transit: { label: 'In Transit', variant: 'warning' },
  at_delivery: { label: 'At Delivery', variant: 'warning' },
  delivered: { label: 'Delivered', variant: 'success' },
  delayed: { label: 'Delayed', variant: 'danger' },
  cancelled: { label: 'Cancelled', variant: 'neutral' },
}

export function ShipmentStatusBadge({ status }: { status: ShipmentStatus }) {
  const meta = SHIPMENT_STATUS_META[status]
  return (
    <Badge variant={meta.variant} dot>
      {meta.label}
    </Badge>
  )
}

const VEHICLE_STATUS_META: Record<
  VehicleStatus,
  { label: string; variant: 'neutral' | 'success' | 'warning' | 'danger' | 'info' }
> = {
  available: { label: 'Available', variant: 'success' },
  assigned: { label: 'Assigned', variant: 'info' },
  maintenance: { label: 'Maintenance', variant: 'warning' },
}

export function VehicleStatusBadge({ status }: { status: VehicleStatus }) {
  const meta = VEHICLE_STATUS_META[status]
  return (
    <Badge variant={meta.variant} dot>
      {meta.label}
    </Badge>
  )
}

const DRIVER_STATUS_META: Record<
  DriverStatus,
  { label: string; variant: 'neutral' | 'success' | 'warning' | 'danger' | 'info' }
> = {
  available: { label: 'Available', variant: 'success' },
  assigned: { label: 'Assigned', variant: 'info' },
  on_trip: { label: 'On Trip', variant: 'info' },
  off_duty: { label: 'Off Duty', variant: 'neutral' },
  unavailable: { label: 'Unavailable', variant: 'danger' },
}

export function DriverStatusBadge({ status }: { status: DriverStatus }) {
  const meta = DRIVER_STATUS_META[status]
  return (
    <Badge variant={meta.variant} dot>
      {meta.label}
    </Badge>
  )
}

const ALERT_SEVERITY_META: Record<
  AlertSeverity,
  { label: string; variant: 'danger' | 'warning' | 'info' }
> = {
  critical: { label: 'Critical', variant: 'danger' },
  warning: { label: 'Warning', variant: 'warning' },
  info: { label: 'Notice', variant: 'info' },
}

export function AlertSeverityBadge({ severity }: { severity: AlertSeverity }) {
  const meta = ALERT_SEVERITY_META[severity]
  return <Badge variant={meta.variant}>{meta.label}</Badge>
}
