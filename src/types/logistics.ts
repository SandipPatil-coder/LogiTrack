export type UserRole = 'admin' | 'operations_manager' | 'dispatcher' | 'accountant'

export type ShipmentStatus = 'pending' | 'assigned' | 'in_transit' | 'delivered' | 'delayed'

export type VehicleStatus = 'available' | 'assigned' | 'maintenance'

export type DriverStatus = 'available' | 'on_trip' | 'off_duty'

export type AlertSeverity = 'critical' | 'warning' | 'info'

export type AlertCategory = 'shipment' | 'vehicle' | 'driver' | 'compliance'

export type DocumentStatus = 'valid' | 'expiring_soon' | 'expired'

export interface ComplianceDocument {
  id: string
  type: string
  number: string
  expiryDate: string
}

export interface Vehicle {
  id: string
  registrationNumber: string
  type: string
  capacityTons: number
  status: VehicleStatus
  odometerKm: number
  nextMaintenanceDueKm: number
  nextMaintenanceDate: string
  documents: ComplianceDocument[]
}

export interface Driver {
  id: string
  fullName: string
  phone: string
  status: DriverStatus
  licenseNumber: string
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

export interface Shipment {
  id: string
  customerName: string
  origin: string
  destination: string
  cargoSummary: string
  weightTons: number
  status: ShipmentStatus
  vehicleId: string | null
  driverId: string | null
  createdAt: string
  expectedDelivery: string
  deliveredAt: string | null
  /** Revenue billed for the trip. null means billing record is not yet entered. */
  tripRevenue: number | null
  /** Recorded trip expenses. null means expense log has not been submitted yet. */
  expenses: ShipmentExpense[] | null
  delayReason?: string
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
