import * as React from 'react'
import {
  SAMPLE_ACTIVITY,
  SAMPLE_DRIVERS,
  SAMPLE_REFERENCE_DATE,
  SAMPLE_SHIPMENTS,
  SAMPLE_VEHICLES,
} from '@/data/sample-data'
import { buildOperationalAlerts } from '@/lib/operations'
import type {
  ActivityEvent,
  Driver,
  OperationalAlert,
  Shipment,
  ShipmentStatus,
  UserRole,
  Vehicle,
} from '@/types/logistics'

export interface CreateShipmentInput {
  customerName: string
  origin: string
  destination: string
  cargoSummary: string
  weightTons: number
  expectedDelivery: string
  tripRevenue: number | null
}

interface AppContextValue {
  role: UserRole
  setRole: (role: UserRole) => void
  globalSearch: string
  setGlobalSearch: (query: string) => void
  compactDensity: boolean
  setCompactDensity: (compact: boolean) => void
  sidebarCollapsed: boolean
  setSidebarCollapsed: (collapsed: boolean) => void
  shipments: Shipment[]
  vehicles: Vehicle[]
  drivers: Driver[]
  activity: ActivityEvent[]
  alerts: OperationalAlert[]
  referenceDate: Date
  createShipment: (input: CreateShipmentInput) => Shipment
  updateShipmentStatus: (shipmentId: string, nextStatus: ShipmentStatus) => void
  cancelAssignment: (shipmentId: string) => void
  resetSampleData: () => void
}

const AppContext = React.createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = React.useState<UserRole>('admin')
  const [globalSearch, setGlobalSearch] = React.useState('')
  const [compactDensity, setCompactDensity] = React.useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false)

  const [shipments, setShipments] = React.useState<Shipment[]>(SAMPLE_SHIPMENTS)
  const [vehicles, setVehicles] = React.useState<Vehicle[]>(SAMPLE_VEHICLES)
  const [drivers, setDrivers] = React.useState<Driver[]>(SAMPLE_DRIVERS)
  const [activity, setActivity] = React.useState<ActivityEvent[]>(SAMPLE_ACTIVITY)

  const alerts = React.useMemo(
    () =>
      buildOperationalAlerts({
        shipments,
        vehicles,
        drivers,
        referenceDate: SAMPLE_REFERENCE_DATE,
      }),
    [shipments, vehicles, drivers]
  )

  const createShipment = React.useCallback((input: CreateShipmentInput): Shipment => {
    const nextNum = 47 + Math.floor(Math.random() * 50)
    const id = `SHP-2026-0${nextNum}`
    const created: Shipment = {
      id,
      customerName: input.customerName.trim(),
      origin: input.origin.trim(),
      destination: input.destination.trim(),
      cargoSummary: input.cargoSummary.trim() || 'General freight',
      weightTons: input.weightTons,
      status: 'pending',
      vehicleId: null,
      driverId: null,
      createdAt: SAMPLE_REFERENCE_DATE.toISOString(),
      expectedDelivery: new Date(input.expectedDelivery).toISOString(),
      deliveredAt: null,
      tripRevenue: input.tripRevenue,
      expenses: null,
    }
    setShipments((prev) => [created, ...prev])
    setActivity((prev) => [
      {
        id: `ACT-${Date.now()}`,
        type: 'shipment_created',
        actor: 'Preview User',
        actorRole: 'Current Session',
        summary: `Created pending shipment for ${created.customerName} (${created.origin} → ${created.destination})`,
        recordId: created.id,
        timestamp: SAMPLE_REFERENCE_DATE.toISOString(),
      },
      ...prev,
    ])
    return created
  }, [])

  const updateShipmentStatus = React.useCallback(
    (shipmentId: string, nextStatus: ShipmentStatus) => {
      setShipments((prev) =>
        prev.map((s) =>
          s.id === shipmentId
            ? {
                ...s,
                status: nextStatus,
                deliveredAt:
                  nextStatus === 'delivered'
                    ? SAMPLE_REFERENCE_DATE.toISOString()
                    : s.deliveredAt,
              }
            : s
        )
      )
      setActivity((prev) => [
        {
          id: `ACT-${Date.now()}`,
          type: 'status_changed',
          actor: 'Preview User',
          actorRole: 'Current Session',
          summary: `Updated ${shipmentId} status to ${nextStatus.replace('_', ' ')}`,
          recordId: shipmentId,
          timestamp: SAMPLE_REFERENCE_DATE.toISOString(),
        },
        ...prev,
      ])
    },
    []
  )

  const cancelAssignment = React.useCallback((shipmentId: string) => {
    const target = shipments.find((s) => s.id === shipmentId)
    if (!target) return

    setShipments((prev) =>
      prev.map((s) =>
        s.id === shipmentId
          ? { ...s, status: 'pending', vehicleId: null, driverId: null }
          : s
      )
    )
    if (target.vehicleId) {
      setVehicles((prev) =>
        prev.map((v) =>
          v.id === target.vehicleId && v.status === 'assigned'
            ? { ...v, status: 'available' }
            : v
        )
      )
    }
    if (target.driverId) {
      setDrivers((prev) =>
        prev.map((d) =>
          d.id === target.driverId && d.status === 'on_trip'
            ? { ...d, status: 'available', assignedVehicleId: null }
            : d
        )
      )
    }
    setActivity((prev) => [
      {
        id: `ACT-${Date.now()}`,
        type: 'status_changed',
        actor: 'Preview User',
        actorRole: 'Current Session',
        summary: `Cancelled vehicle and driver assignment on ${shipmentId}; returned to pending queue`,
        recordId: shipmentId,
        timestamp: SAMPLE_REFERENCE_DATE.toISOString(),
      },
      ...prev,
    ])
  }, [shipments])

  const resetSampleData = React.useCallback(() => {
    setShipments(SAMPLE_SHIPMENTS)
    setVehicles(SAMPLE_VEHICLES)
    setDrivers(SAMPLE_DRIVERS)
    setActivity(SAMPLE_ACTIVITY)
  }, [])

  const value = React.useMemo<AppContextValue>(
    () => ({
      role,
      setRole,
      globalSearch,
      setGlobalSearch,
      compactDensity,
      setCompactDensity,
      sidebarCollapsed,
      setSidebarCollapsed,
      shipments,
      vehicles,
      drivers,
      activity,
      alerts,
      referenceDate: SAMPLE_REFERENCE_DATE,
      createShipment,
      updateShipmentStatus,
      cancelAssignment,
      resetSampleData,
    }),
    [
      role,
      globalSearch,
      compactDensity,
      sidebarCollapsed,
      shipments,
      vehicles,
      drivers,
      activity,
      alerts,
      createShipment,
      updateShipmentStatus,
      cancelAssignment,
      resetSampleData,
    ]
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const ctx = React.useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
