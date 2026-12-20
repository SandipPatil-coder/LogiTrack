export type UserRole = 'admin' | 'manager' | 'office_employee' | 'driver'

export type ShipmentStatus =
  | 'registered'
  | 'pending'
  | 'assigned'
  | 'dispatched'
  | 'in_transit'
  | 'at_delivery'
  | 'delivered'
  | 'delayed'
  | 'cancelled'

export type ShipmentPriority = 'standard' | 'urgent' | 'express'

export type PaymentStatus = 'pending' | 'partial' | 'paid' | 'not_billed'

export type VehicleStatus = 'available' | 'assigned' | 'maintenance'

export type DriverStatus = 'available' | 'assigned' | 'on_trip' | 'off_duty' | 'unavailable'

export type AlertSeverity = 'critical' | 'warning' | 'info'

export type AlertCategory = 'shipment' | 'vehicle' | 'driver' | 'compliance'

export type DocumentStatus = 'valid' | 'expiring_soon' | 'expired'

export interface ComplianceDocument {
  id: string
  type: string
  number: string
  issuedDate?: string
  expiryDate: string
}

export interface MaintenanceRecord {
  id: string
  vehicleId: string
  maintenanceType: string
  serviceDate: string
  description: string
  /** Cost is strictly nullable when invoice is not yet recorded (never defaulted to 0). */
  costAmount: number | null
  odometerKm?: number
  nextServiceDate?: string
  workshopName?: string
  createdAt: string
}

export interface Vehicle {
  id: string
  registrationNumber: string
  type: string
  manufacturer?: string
  model?: string
  manufacturingYear?: number
  capacityTons: number
  fuelType?: 'diesel' | 'petrol' | 'cng' | 'electric' | 'hybrid'
  registrationDate?: string
  status: VehicleStatus
  odometerKm: number
  nextMaintenanceDueKm: number
  nextMaintenanceDate: string
  notes?: string
  documents: ComplianceDocument[]
}

export interface Driver {
  id: string
  fullName: string
  phone: string
  email?: string
  address?: string
  status: DriverStatus
  licenseNumber: string
  licenseCategory?: string
  licenseExpiryDate?: string
  joiningDate?: string
  emergencyContact?: string
  notes?: string
  assignedVehicleId: string | null
  documents: ComplianceDocument[]
}

export interface ShipmentExpense {
  id: string
  category: 'fuel' | 'toll' | 'driver_allowance' | 'loading' | 'other'
  amount: number
  recordedAt: string
  note?: string
}

export interface ShipmentTimelineEvent {
  id: string
  status: ShipmentStatus
  timestamp: string
  actor: string
  note?: string
}

export interface Trip {
  id: string
  tripCode: string
  vehicleId: string | null
  driverId: string | null
  origin: string
  destination: string
  status: 'planned' | 'dispatched' | 'in_transit' | 'completed' | 'cancelled'
  plannedDeparture?: string
  plannedArrival?: string
}

/** Many-to-many link allowing multiple shipments per trip AND split deliveries across trips. */
export interface TripShipmentLink {
  id: string
  tripId: string
  shipmentId: string
  legOrder: number
  allocatedWeightTons: number | null
  legStatus: 'planned' | 'loaded' | 'in_transit' | 'delivered'
}

export interface Shipment {
  id: string
  lrNumber?: string
  bookingDate?: string
  priority?: ShipmentPriority
  customerName: string
  customerContactPerson?: string
  customerPhone?: string
  customerEmail?: string
  origin: string
  pickupAddress?: string
  pickupContactPerson?: string
  pickupPhone?: string
  scheduledPickup?: string
  destination: string
  deliveryAddress?: string
  deliveryContactPerson?: string
  deliveryPhone?: string
  cargoSummary: string
  quantity?: number
  weightTons: number
  weightUnit?: 'tons' | 'kg' | 'boxes' | 'pallets'
  specialHandling?: string
  status: ShipmentStatus
  vehicleId: string | null
  driverId: string | null
  createdAt: string
  expectedDelivery: string
  deliveredAt: string | null
  /** Revenue billed for the trip. null means billing record is not yet entered. */
  tripRevenue: number | null
  paymentStatus?: PaymentStatus
  /** Recorded trip expenses. null means expense log has not been submitted yet. */
  expenses: ShipmentExpense[] | null
  delayReason?: string
  timeline?: ShipmentTimelineEvent[]
  /** Optional known corridor coordinates for route preview; omitted when unavailable. */
  originCoords?: [number, number]
  destinationCoords?: [number, number]
  dataSource?: 'sample' | 'database'
}

export interface OperationalAlert {
  id: string
  recordId: string
  recordType: 'shipment' | 'vehicle' | 'driver'
  category: AlertCategory
  severity: AlertSeverity
  title: string
  reason: string
  dateLabel: string
  sortDate: string
  actionLabel: string
  actionPath: string
}

export interface ActivityEvent {
  id: string
  type:
    | 'shipment_created'
    | 'vehicle_assigned'
    | 'status_changed'
    | 'expense_recorded'
    | 'maintenance_updated'
  actor: string
  actorRole: string
  summary: string
  recordId: string
  timestamp: string
}

export interface FinancialSummary {
  totalShipments: number
  shipmentsWithCompleteFinancials: number
  shipmentsMissingRevenue: number
  shipmentsMissingExpenses: number
  /** Sum of revenue ONLY across shipments with complete financials (revenue + expenses). */
  recordedRevenue: number | null
  /** Sum of expenses ONLY across shipments with complete financials (revenue + expenses). */
  recordedExpenses: number | null
  /** Calculated strictly when both revenue and expense records exist for comparable trips. */
  profitability: number | null
  marginPercent: number | null
  expenseBreakdown: Array<{ category: ShipmentExpense['category']; label: string; amount: number }>
  dataState: 'complete' | 'partial' | 'unavailable'
}

export interface ShipmentCounts {
  total: number
  pending: number
  assigned: number
  inTransit: number
  delivered: number
  delayed: number
}

export interface FleetCounts {
  total: number
  available: number
  assigned: number
  maintenance: number
  utilizationPercent: number | null
}
