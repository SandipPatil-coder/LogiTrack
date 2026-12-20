export type LatLng = [number, number] // [latitude, longitude]

/**
 * Distinguishes simulated demonstration coordinates from future genuine GPS
 * hardware feeds or manual driver check-ins.
 */
export type LocationDataSource = 'simulated' | 'gps' | 'manual' | 'unavailable'

export type TrackedVehicleStatus =
  | 'at_pickup'
  | 'in_transit'
  | 'delayed'
  | 'at_delivery'
  | 'completed'
  | 'available'

export type SimulationRunState = 'running' | 'paused' | 'stopped'

export type SimulationSpeed = 1 | 2 | 4

export interface SimulatedShipmentSummary {
  shipmentId: string
  customerName: string
  cargoSummary: string
  weightTons: number
  expectedDeliveryLabel: string
  status: 'at_pickup' | 'in_transit' | 'delayed' | 'at_delivery' | 'delivered'
}

export interface SimulatedRouteDefinition {
  id: string
  name: string
  highway: string
  originName: string
  destinationName: string
  waypoints: LatLng[]
}

export interface SimulatedVehicleSeed {
  id: string
  registrationNumber: string
  vehicleType: string
  capacityTons: number
  driverId: string
  driverName: string
  driverPhone: string
  tripCode: string | null
  shipments: SimulatedShipmentSummary[]
  route: SimulatedRouteDefinition | null
  idleLocation?: { name: string; coords: LatLng }
  initialProgress: number // 0..1
  baseSpeedKmh: number
  cruiseSpeedKmh: number
  delayedMode?: boolean
  delayNote?: string
  initialStatus: TrackedVehicleStatus
}

export interface TrackedVehicleRecord {
  id: string
  registrationNumber: string
  vehicleType: string
  capacityTons: number
  driverId: string
  driverName: string
  driverPhone: string
  tripCode: string | null
  shipments: SimulatedShipmentSummary[]
  originName: string
  destinationName: string
  highway: string | null
  routeWaypoints: LatLng[]
  completedPath: LatLng[]
  remainingPath: LatLng[]
  currentPosition: LatLng | null
  locationLabel: string
  headingDeg: number
  progress: number // 0..1
  totalDistanceKm: number
  coveredDistanceKm: number
  currentSpeedKmh: number
  cruiseSpeedKmh: number
  estimatedArrivalIso: string | null
  status: TrackedVehicleStatus
  delayedMode: boolean
  delayNote?: string
  dataSource: LocationDataSource
  lastUpdatedIso: string
}

export interface SimulationFleetSummary {
  total: number
  inTransit: number
  atPickup: number
  atDelivery: number
  delayed: number
  available: number
  completed: number
}
