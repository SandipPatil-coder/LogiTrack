import type { Shipment, ShipmentStatus, ShipmentTimelineEvent } from '@/types/logistics'

export const SHIPMENT_LIFECYCLE_STAGES: Array<{
  key: ShipmentStatus
  label: string
}> = [
  { key: 'registered', label: 'Registered' },
  { key: 'pending', label: 'Pending Allocation' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'dispatched', label: 'Dispatched' },
  { key: 'in_transit', label: 'In Transit' },
  { key: 'at_delivery', label: 'At Delivery' },
  { key: 'delivered', label: 'Delivered' },
]

export const ALLOWED_STATUS_TRANSITIONS: Record<ShipmentStatus, ShipmentStatus[]> = {
  registered: ['pending', 'assigned', 'cancelled'],
  pending: ['assigned', 'cancelled'],
  assigned: ['dispatched', 'in_transit', 'pending', 'cancelled'],
  dispatched: ['in_transit', 'delayed', 'cancelled'],
  in_transit: ['at_delivery', 'delivered', 'delayed'],
  at_delivery: ['delivered', 'delayed'],
  delayed: ['in_transit', 'at_delivery', 'delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
}

export function getAllowedNextStatuses(current: ShipmentStatus): ShipmentStatus[] {
  return ALLOWED_STATUS_TRANSITIONS[current] ?? []
}

export function isValidStatusTransition(
  from: ShipmentStatus,
  to: ShipmentStatus
): boolean {
  if (from === to) return false
  return getAllowedNextStatuses(from).includes(to)
}

export function getStatusLabel(status: ShipmentStatus): string {
  const labels: Record<ShipmentStatus, string> = {
    registered: 'Registered',
    pending: 'Pending Allocation',
    assigned: 'Assigned',
    dispatched: 'Dispatched',
    in_transit: 'In Transit',
    at_delivery: 'At Delivery',
    delivered: 'Delivered',
    delayed: 'Delayed',
    cancelled: 'Cancelled',
  }
  return labels[status]
}

export function getLifecycleStageIndex(status: ShipmentStatus): number {
  const idx = SHIPMENT_LIFECYCLE_STAGES.findIndex((s) => s.key === status)
  if (idx >= 0) return idx
  if (status === 'delayed') return 4 // Alongside In Transit
  return -1
}

export function buildInitialTimeline(shipment: Shipment): ShipmentTimelineEvent[] {
  if (shipment.timeline && shipment.timeline.length > 0) {
    return shipment.timeline
  }

  const events: ShipmentTimelineEvent[] = [
    {
      id: `TL-${shipment.id}-reg`,
      status: 'registered',
      timestamp: shipment.createdAt,
      actor: 'Operations Desk',
      note: `Booked ${shipment.origin} → ${shipment.destination}`,
    },
  ]

  if (shipment.status === 'pending') {
    events.push({
      id: `TL-${shipment.id}-pend`,
      status: 'pending',
      timestamp: shipment.createdAt,
      actor: 'Operations Desk',
      note: 'Awaiting vehicle and driver allocation',
    })
  } else if (shipment.status === 'assigned') {
    events.push({
      id: `TL-${shipment.id}-asgn`,
      status: 'assigned',
      timestamp: shipment.createdAt,
      actor: 'Operations Manager',
      note: 'Vehicle and driver allocated',
    })
  } else if (shipment.status === 'in_transit' || shipment.status === 'dispatched') {
    events.push(
      {
        id: `TL-${shipment.id}-asgn`,
        status: 'assigned',
        timestamp: shipment.createdAt,
        actor: 'Operations Manager',
      },
      {
        id: `TL-${shipment.id}-transit`,
        status: shipment.status,
        timestamp: shipment.createdAt,
        actor: 'Dispatch Control',
        note: 'En route to destination',
      }
    )
  } else if (shipment.status === 'delayed') {
    events.push(
      {
        id: `TL-${shipment.id}-asgn`,
        status: 'assigned',
        timestamp: shipment.createdAt,
        actor: 'Operations Manager',
      },
      {
        id: `TL-${shipment.id}-delay`,
        status: 'delayed',
        timestamp: shipment.expectedDelivery,
        actor: 'System Rule',
        note: shipment.delayReason ?? 'Passed expected delivery window',
      }
    )
  } else if (shipment.status === 'delivered') {
    events.push(
      {
        id: `TL-${shipment.id}-asgn`,
        status: 'assigned',
        timestamp: shipment.createdAt,
        actor: 'Operations Manager',
      },
      {
        id: `TL-${shipment.id}-del`,
        status: 'delivered',
        timestamp: shipment.deliveredAt ?? shipment.expectedDelivery,
        actor: 'Operations Desk',
        note: 'Delivery completed',
      }
    )
  }

  return events
}

export function generateNextShipmentId(existing: Shipment[]): string {
  const year = new Date().getFullYear()
  let maxSeq = 46
  for (const s of existing) {
    const match = s.id.match(/(\d+)$/)
    if (match) {
      const num = Number(match[1])
      if (Number.isFinite(num) && num > maxSeq) maxSeq = num
    }
  }
  return `SHP-${year}-${String(maxSeq + 1).padStart(3, '0')}`
}

/** Well-known hub coordinates used ONLY when rendering optional route preview lines. */
const CITY_COORDS: Record<string, [number, number]> = {
  pune: [18.5204, 73.8567],
  mumbai: [19.076, 72.8777],
  'navi mumbai': [19.033, 73.0297],
  nashik: [19.9975, 73.7898],
  nagpur: [21.1458, 79.0882],
  aurangabad: [19.8762, 75.3433],
  bengaluru: [12.9716, 77.5946],
  hyderabad: [17.385, 78.4867],
  chennai: [13.0827, 80.2707],
  coimbatore: [11.0168, 76.9558],
  surat: [21.1702, 72.8311],
  ahmedabad: [23.0225, 72.5714],
  vadodara: [22.3072, 73.1812],
  indore: [22.7196, 75.8577],
  goa: [15.4909, 73.8278],
  delhi: [28.6139, 77.209],
  jaipur: [26.9124, 75.7873],
}

export function resolveCityCoords(label: string): [number, number] | null {
  const normalized = label.toLowerCase().split(',')[0].trim()
  return CITY_COORDS[normalized] ?? null
}
