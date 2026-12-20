import * as React from 'react'
import { flushSync } from 'react-dom'
import {
  SAMPLE_ACTIVITY,
  SAMPLE_DRIVERS,
  SAMPLE_REFERENCE_DATE,
  SAMPLE_SHIPMENTS,
  SAMPLE_VEHICLES,
} from '@/data/sample-data'
import { runThemeWipe } from '@/components/motion'
import { buildOperationalAlerts } from '@/lib/operations'
import {
  buildInitialTimeline,
  generateNextShipmentId,
  getStatusLabel,
  isValidStatusTransition,
  resolveCityCoords,
} from '@/lib/shipments'
import { generateNextDriverId, generateNextVehicleId } from '@/lib/fleet'
import type {
  ActivityEvent,
  ComplianceDocument,
  Driver,
  MaintenanceRecord,
  OperationalAlert,
  PaymentStatus,
  Shipment,
  ShipmentPriority,
  ShipmentStatus,
  Trip,
  TripShipmentLink,
  UserRole,
  Vehicle,
} from '@/types/logistics'

export interface CreateShipmentInput {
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
  expectedDelivery: string
  tripRevenue: number | null
  paymentStatus?: PaymentStatus
}

export interface CreateVehicleInput {
  registrationNumber: string
  type: string
  manufacturer?: string
  model?: string
  manufacturingYear?: number
  capacityTons: number
  fuelType?: Vehicle['fuelType']
  registrationDate?: string
  odometerKm?: number
  nextMaintenanceDate?: string
  notes?: string
  documents?: Omit<ComplianceDocument, 'id'>[]
}

export interface CreateDriverInput {
  fullName: string
  id?: string
  phone: string
  email?: string
  address?: string
  licenseNumber: string
  licenseCategory?: string
  licenseExpiryDate?: string
  joiningDate?: string
  emergencyContact?: string
  notes?: string
}

export interface AddMaintenanceInput {
  vehicleId: string
  maintenanceType: string
  serviceDate: string
  description: string
  costAmount: number | null
  odometerKm?: number
  nextServiceDate?: string
  workshopName?: string
}

export type ThemeMode = 'light' | 'dark'

interface AppContextValue {
  role: UserRole
  setRole: (role: UserRole) => void
  theme: ThemeMode
  toggleTheme: (origin?: { x: number; y: number }) => void
  globalSearch: string
  setGlobalSearch: (query: string) => void
  compactDensity: boolean
  setCompactDensity: (compact: boolean) => void
  sidebarCollapsed: boolean
  setSidebarCollapsed: (collapsed: boolean) => void
  shipments: Shipment[]
  trips: Trip[]
  tripShipmentLinks: TripShipmentLink[]
  vehicles: Vehicle[]
  drivers: Driver[]
  maintenanceRecords: MaintenanceRecord[]
  activity: ActivityEvent[]
  alerts: OperationalAlert[]
  referenceDate: Date
  createShipment: (input: CreateShipmentInput) => Shipment
  updateShipmentStatus: (
    shipmentId: string,
    nextStatus: ShipmentStatus,
    note?: string
  ) => { ok: boolean; error?: string }
  cancelAssignment: (shipmentId: string) => void
  createVehicle: (input: CreateVehicleInput) => Vehicle
  updateVehicle: (vehicleId: string, patch: Partial<Vehicle>) => void
  createDriver: (input: CreateDriverInput) => Driver
  updateDriver: (driverId: string, patch: Partial<Driver>) => void
  addMaintenanceRecord: (input: AddMaintenanceInput) => MaintenanceRecord
  resetSampleData: () => void
}

const THEME_STORAGE_KEY = 'logitrack-theme'

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light'
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
  return stored === 'dark' ? 'dark' : 'light'
}

/** Builds normalized many-to-many Trip & TripShipmentLink records from initial shipments. */
function buildInitialTripsFromShipments(shipments: Shipment[]): {
  trips: Trip[]
  links: TripShipmentLink[]
} {
  const trips: Trip[] = []
  const links: TripShipmentLink[] = []
  let seq = 101

  for (const s of shipments) {
    if (!s.vehicleId && !s.driverId) continue
    const tripId = `TRP-${seq}`
    const tripCode = `TRP-2026-${seq}`
    seq += 1

    const tripStatus: Trip['status'] =
      s.status === 'delivered'
        ? 'completed'
        : s.status === 'cancelled'
          ? 'cancelled'
          : s.status === 'assigned'
            ? 'planned'
            : 'in_transit'

    trips.push({
      id: tripId,
      tripCode,
      vehicleId: s.vehicleId,
      driverId: s.driverId,
      origin: s.origin,
      destination: s.destination,
      status: tripStatus,
      plannedDeparture: s.scheduledPickup ?? s.createdAt,
      plannedArrival: s.expectedDelivery,
    })

    links.push({
      id: `LNK-${tripId}-${s.id}`,
      tripId,
      shipmentId: s.id,
      legOrder: 1,
      allocatedWeightTons: s.weightTons,
      legStatus:
        s.status === 'delivered'
          ? 'delivered'
          : s.status === 'assigned'
            ? 'loaded'
            : 'in_transit',
    })
  }

  return { trips, links }
}

function hydrateShipments(raw: Shipment[]): Shipment[] {
  return raw.map((s) => ({
    ...s,
    bookingDate: s.bookingDate ?? s.createdAt.slice(0, 10),
    priority: s.priority ?? 'standard',
    paymentStatus: s.paymentStatus ?? (s.tripRevenue !== null ? 'pending' : 'not_billed'),
    timeline: buildInitialTimeline(s),
    originCoords: s.originCoords ?? resolveCityCoords(s.origin) ?? undefined,
    destinationCoords: s.destinationCoords ?? resolveCityCoords(s.destination) ?? undefined,
    dataSource: s.dataSource ?? 'sample',
  }))
}

const AppContext = React.createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = React.useState<UserRole>('admin')
  const [theme, setTheme] = React.useState<ThemeMode>(readInitialTheme)
  const [globalSearch, setGlobalSearch] = React.useState('')
  const [compactDensity, setCompactDensity] = React.useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false)

  React.useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  }, [theme])

  const toggleTheme = React.useCallback((origin?: { x: number; y: number }) => {
    runThemeWipe({
      originX: origin?.x,
      originY: origin?.y,
      applyTheme: () => {
        flushSync(() => {
          setTheme((prev) => {
            const next = prev === 'dark' ? 'light' : 'dark'
            document.documentElement.classList.toggle('dark', next === 'dark')
            return next
          })
        })
      },
    })
  }, [])

  const initialHydrated = React.useMemo(() => hydrateShipments(SAMPLE_SHIPMENTS), [])
  const initialTripData = React.useMemo(
    () => buildInitialTripsFromShipments(initialHydrated),
    [initialHydrated]
  )

  const [shipments, setShipments] = React.useState<Shipment[]>(initialHydrated)
  const [trips, setTrips] = React.useState<Trip[]>(initialTripData.trips)
  const [tripShipmentLinks, setTripShipmentLinks] = React.useState<TripShipmentLink[]>(
    initialTripData.links
  )
  const [vehicles, setVehicles] = React.useState<Vehicle[]>(SAMPLE_VEHICLES)
  const [drivers, setDrivers] = React.useState<Driver[]>(SAMPLE_DRIVERS)
  const [maintenanceRecords, setMaintenanceRecords] = React.useState<MaintenanceRecord[]>([])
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

  const createShipment = React.useCallback(
    (input: CreateShipmentInput): Shipment => {
      const id = generateNextShipmentId(shipments)
      const nowIso = SAMPLE_REFERENCE_DATE.toISOString()

      const created: Shipment = {
        id,
        lrNumber: input.lrNumber?.trim() || undefined,
        bookingDate: input.bookingDate || nowIso.slice(0, 10),
        priority: input.priority ?? 'standard',
        customerName: input.customerName.trim(),
        customerContactPerson: input.customerContactPerson?.trim() || undefined,
        customerPhone: input.customerPhone?.trim() || undefined,
        customerEmail: input.customerEmail?.trim() || undefined,
        origin: input.origin.trim(),
        pickupAddress: input.pickupAddress?.trim() || undefined,
        pickupContactPerson: input.pickupContactPerson?.trim() || undefined,
        pickupPhone: input.pickupPhone?.trim() || undefined,
        scheduledPickup: input.scheduledPickup
          ? new Date(input.scheduledPickup).toISOString()
          : undefined,
        destination: input.destination.trim(),
        deliveryAddress: input.deliveryAddress?.trim() || undefined,
        deliveryContactPerson: input.deliveryContactPerson?.trim() || undefined,
        deliveryPhone: input.deliveryPhone?.trim() || undefined,
        cargoSummary: input.cargoSummary.trim() || 'General freight',
        quantity: input.quantity,
        weightTons: input.weightTons,
        weightUnit: input.weightUnit ?? 'tons',
        specialHandling: input.specialHandling?.trim() || undefined,
        status: 'pending',
        vehicleId: null,
        driverId: null,
        createdAt: nowIso,
        expectedDelivery: new Date(input.expectedDelivery).toISOString(),
        deliveredAt: null,
        tripRevenue: input.tripRevenue,
        paymentStatus:
          input.paymentStatus ?? (input.tripRevenue !== null ? 'pending' : 'not_billed'),
        expenses: null,
        timeline: [
          {
            id: `TL-${id}-reg`,
            status: 'registered',
            timestamp: nowIso,
            actor: 'Operations Desk',
            note: `Shipment registered for ${input.customerName.trim()}`,
          },
          {
            id: `TL-${id}-pend`,
            status: 'pending',
            timestamp: nowIso,
            actor: 'Operations Desk',
            note: 'Queued for vehicle and driver allocation',
          },
        ],
        originCoords: resolveCityCoords(input.origin) ?? undefined,
        destinationCoords: resolveCityCoords(input.destination) ?? undefined,
        dataSource: 'sample',
      }

      setShipments((prev) => [created, ...prev])
      setActivity((prev) => [
        {
          id: `ACT-${Date.now()}`,
          type: 'shipment_created',
          actor: 'Operations Desk',
          actorRole: 'Current Session',
          summary: `Registered ${created.id} for ${created.customerName} (${created.origin} → ${created.destination})`,
          recordId: created.id,
          timestamp: nowIso,
        },
        ...prev,
      ])
      return created
    },
    [shipments]
  )

  const updateShipmentStatus = React.useCallback(
    (
      shipmentId: string,
      nextStatus: ShipmentStatus,
      note?: string
    ): { ok: boolean; error?: string } => {
      const target = shipments.find((s) => s.id === shipmentId)
      if (!target) return { ok: false, error: 'Shipment not found.' }

      if (!isValidStatusTransition(target.status, nextStatus)) {
        return {
          ok: false,
          error: `Cannot move from ${getStatusLabel(target.status)} to ${getStatusLabel(nextStatus)}.`,
        }
      }

      const nowIso = new Date().toISOString()
      const timelineEvent = {
        id: `TL-${shipmentId}-${Date.now()}`,
        status: nextStatus,
        timestamp: nowIso,
        actor: 'Operations Desk',
        note: note?.trim() || undefined,
      }

      setShipments((prev) =>
        prev.map((s) =>
          s.id === shipmentId
            ? {
                ...s,
                status: nextStatus,
                deliveredAt: nextStatus === 'delivered' ? nowIso : s.deliveredAt,
                delayReason:
                  nextStatus === 'delayed' ? note?.trim() || s.delayReason : s.delayReason,
                timeline: [...(s.timeline ?? buildInitialTimeline(s)), timelineEvent],
              }
            : s
        )
      )

      // Update linked trip status when completed/cancelled
      if (nextStatus === 'delivered' || nextStatus === 'cancelled') {
        const linkedTripIds = tripShipmentLinks
          .filter((l) => l.shipmentId === shipmentId)
          .map((l) => l.tripId)
        if (linkedTripIds.length > 0) {
          setTrips((prev) =>
            prev.map((t) =>
              linkedTripIds.includes(t.id)
                ? { ...t, status: nextStatus === 'delivered' ? 'completed' : 'cancelled' }
                : t
            )
          )
          setTripShipmentLinks((prev) =>
            prev.map((l) =>
              l.shipmentId === shipmentId
                ? { ...l, legStatus: nextStatus === 'delivered' ? 'delivered' : 'planned' }
                : l
            )
          )
        }
      }

      setActivity((prev) => [
        {
          id: `ACT-${Date.now()}`,
          type: 'status_changed',
          actor: 'Operations Desk',
          actorRole: 'Current Session',
          summary: `Updated ${shipmentId} status to ${getStatusLabel(nextStatus)}${note ? ` — ${note}` : ''}`,
          recordId: shipmentId,
          timestamp: nowIso,
        },
        ...prev,
      ])
      return { ok: true }
    },
    [shipments, tripShipmentLinks]
  )

  const cancelAssignment = React.useCallback(
    (shipmentId: string) => {
      const target = shipments.find((s) => s.id === shipmentId)
      if (!target) return
      const nowIso = new Date().toISOString()

      setShipments((prev) =>
        prev.map((s) =>
          s.id === shipmentId
            ? {
                ...s,
                status: 'pending',
                vehicleId: null,
                driverId: null,
                timeline: [
                  ...(s.timeline ?? buildInitialTimeline(s)),
                  {
                    id: `TL-${shipmentId}-unassign-${Date.now()}`,
                    status: 'pending',
                    timestamp: nowIso,
                    actor: 'Operations Desk',
                    note: 'Vehicle and driver assignment cancelled',
                  },
                ],
              }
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
          actor: 'Operations Desk',
          actorRole: 'Current Session',
          summary: `Cancelled vehicle and driver assignment on ${shipmentId}; returned to pending queue`,
          recordId: shipmentId,
          timestamp: nowIso,
        },
        ...prev,
      ])
    },
    [shipments]
  )

  const createVehicle = React.useCallback(
    (input: CreateVehicleInput): Vehicle => {
      const id = generateNextVehicleId(vehicles)
      const nowIso = new Date().toISOString()
      const vehicle: Vehicle = {
        id,
        registrationNumber: input.registrationNumber.trim().toUpperCase(),
        type: input.type.trim(),
        manufacturer: input.manufacturer?.trim() || undefined,
        model: input.model?.trim() || undefined,
        manufacturingYear: input.manufacturingYear,
        capacityTons: input.capacityTons,
        fuelType: input.fuelType,
        registrationDate: input.registrationDate || undefined,
        status: 'available',
        odometerKm: input.odometerKm ?? 0,
        nextMaintenanceDueKm: (input.odometerKm ?? 0) + 10000,
        nextMaintenanceDate: input.nextMaintenanceDate || '2027-03-31',
        notes: input.notes?.trim() || undefined,
        documents: (input.documents ?? []).map((d, idx) => ({
          ...d,
          id: `DOC-${id}-${idx + 1}`,
        })),
      }
      setVehicles((prev) => [vehicle, ...prev])
      setActivity((prev) => [
        {
          id: `ACT-${Date.now()}`,
          type: 'maintenance_updated',
          actor: 'Operations Desk',
          actorRole: 'Current Session',
          summary: `Registered company vehicle ${vehicle.registrationNumber} (${vehicle.type})`,
          recordId: vehicle.registrationNumber,
          timestamp: nowIso,
        },
        ...prev,
      ])
      return vehicle
    },
    [vehicles]
  )

  const updateVehicle = React.useCallback((vehicleId: string, patch: Partial<Vehicle>) => {
    setVehicles((prev) =>
      prev.map((v) => (v.id === vehicleId ? { ...v, ...patch } : v))
    )
  }, [])

  const createDriver = React.useCallback(
    (input: CreateDriverInput): Driver => {
      const id = input.id?.trim() || generateNextDriverId(drivers)
      const nowIso = new Date().toISOString()
      const docs: ComplianceDocument[] = []
      if (input.licenseExpiryDate) {
        docs.push({
          id: `DOC-${id}-LIC`,
          type: 'Commercial License',
          number: input.licenseNumber.trim().toUpperCase(),
          expiryDate: input.licenseExpiryDate,
        })
      }
      const driver: Driver = {
        id,
        fullName: input.fullName.trim(),
        phone: input.phone.trim(),
        email: input.email?.trim() || undefined,
        address: input.address?.trim() || undefined,
        status: 'available',
        licenseNumber: input.licenseNumber.trim().toUpperCase(),
        licenseCategory: input.licenseCategory?.trim() || undefined,
        licenseExpiryDate: input.licenseExpiryDate || undefined,
        joiningDate: input.joiningDate || undefined,
        emergencyContact: input.emergencyContact?.trim() || undefined,
        notes: input.notes?.trim() || undefined,
        assignedVehicleId: null,
        documents: docs,
      }
      setDrivers((prev) => [driver, ...prev])
      setActivity((prev) => [
        {
          id: `ACT-${Date.now()}`,
          type: 'maintenance_updated',
          actor: 'Operations Desk',
          actorRole: 'Current Session',
          summary: `Registered driver ${driver.fullName} (${driver.id})`,
          recordId: driver.id,
          timestamp: nowIso,
        },
        ...prev,
      ])
      return driver
    },
    [drivers]
  )

  const updateDriver = React.useCallback((driverId: string, patch: Partial<Driver>) => {
    setDrivers((prev) =>
      prev.map((d) => (d.id === driverId ? { ...d, ...patch } : d))
    )
  }, [])

  const addMaintenanceRecord = React.useCallback((input: AddMaintenanceInput): MaintenanceRecord => {
    const nowIso = new Date().toISOString()
    const record: MaintenanceRecord = {
      id: `MNT-${Date.now()}`,
      vehicleId: input.vehicleId,
      maintenanceType: input.maintenanceType.trim(),
      serviceDate: input.serviceDate,
      description: input.description.trim(),
      costAmount: input.costAmount,
      odometerKm: input.odometerKm,
      nextServiceDate: input.nextServiceDate || undefined,
      workshopName: input.workshopName?.trim() || undefined,
      createdAt: nowIso,
    }
    setMaintenanceRecords((prev) => [record, ...prev])
    if (input.nextServiceDate) {
      setVehicles((prev) =>
        prev.map((v) =>
          v.id === input.vehicleId
            ? {
                ...v,
                nextMaintenanceDate: input.nextServiceDate!,
                odometerKm:
                  input.odometerKm !== undefined && input.odometerKm > v.odometerKm
                    ? input.odometerKm
                    : v.odometerKm,
              }
            : v
        )
      )
    }
    setActivity((prev) => [
      {
        id: `ACT-${Date.now()}`,
        type: 'maintenance_updated',
        actor: 'Operations Desk',
        actorRole: 'Current Session',
        summary: `Logged ${record.maintenanceType} for ${input.vehicleId}`,
        recordId: input.vehicleId,
        timestamp: nowIso,
      },
      ...prev,
    ])
    return record
  }, [])

  const resetSampleData = React.useCallback(() => {
    const fresh = hydrateShipments(SAMPLE_SHIPMENTS)
    const freshTrips = buildInitialTripsFromShipments(fresh)
    setShipments(fresh)
    setTrips(freshTrips.trips)
    setTripShipmentLinks(freshTrips.links)
    setVehicles(SAMPLE_VEHICLES)
    setDrivers(SAMPLE_DRIVERS)
    setMaintenanceRecords([])
    setActivity(SAMPLE_ACTIVITY)
  }, [])

  const value = React.useMemo<AppContextValue>(
    () => ({
      role,
      setRole,
      theme,
      toggleTheme,
      globalSearch,
      setGlobalSearch,
      compactDensity,
      setCompactDensity,
      sidebarCollapsed,
      setSidebarCollapsed,
      shipments,
      trips,
      tripShipmentLinks,
      vehicles,
      drivers,
      maintenanceRecords,
      activity,
      alerts,
      referenceDate: SAMPLE_REFERENCE_DATE,
      createShipment,
      updateShipmentStatus,
      cancelAssignment,
      createVehicle,
      updateVehicle,
      createDriver,
      updateDriver,
      addMaintenanceRecord,
      resetSampleData,
    }),
    [
      role,
      theme,
      toggleTheme,
      globalSearch,
      compactDensity,
      sidebarCollapsed,
      shipments,
      trips,
      tripShipmentLinks,
      vehicles,
      drivers,
      maintenanceRecords,
      activity,
      alerts,
      createShipment,
      updateShipmentStatus,
      cancelAssignment,
      createVehicle,
      updateVehicle,
      createDriver,
      updateDriver,
      addMaintenanceRecord,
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
