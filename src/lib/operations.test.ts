import { describe, expect, it } from 'vitest'
import {
  buildOperationalAlerts,
  computeFinancialSummary,
  computeFleetCounts,
  computeOnTimeRate,
  computeShipmentCounts,
} from './operations'
import type { Driver, Shipment, Vehicle } from '@/types/logistics'

const refDate = new Date('2026-12-20T15:00:00+05:30')

const mockShipment = (overrides: Partial<Shipment>): Shipment => ({
  id: 'SHP-1',
  customerName: 'Test Co',
  origin: 'Pune',
  destination: 'Mumbai',
  cargoSummary: 'Boxes',
  weightTons: 4,
  status: 'in_transit',
  vehicleId: 'VEH-1',
  driverId: 'DRV-1',
  createdAt: '2026-12-19T08:00:00+05:30',
  expectedDelivery: '2026-12-25T18:00:00+05:30',
  deliveredAt: null,
  tripRevenue: 10000,
  expenses: [{ id: 'E1', category: 'fuel', amount: 4000, recordedAt: '2026-12-19T09:00:00+05:30' }],
  ...overrides,
})

describe('operations business rules', () => {
  it('counts shipments accurately by status', () => {
    const counts = computeShipmentCounts([
      mockShipment({ id: '1', status: 'pending' }),
      mockShipment({ id: '2', status: 'assigned' }),
      mockShipment({ id: '3', status: 'in_transit' }),
      mockShipment({ id: '4', status: 'delivered' }),
      mockShipment({ id: '5', status: 'delayed' }),
      mockShipment({ id: '6', status: 'delivered' }),
    ])
    expect(counts).toEqual({
      total: 6,
      pending: 1,
      assigned: 1,
      inTransit: 1,
      delivered: 2,
      delayed: 1,
    })
  })

  it('computes fleet utilization excluding maintenance vehicles', () => {
    const vehicles: Vehicle[] = [
      { id: '1', registrationNumber: 'V1', type: 'T', capacityTons: 10, status: 'assigned', odometerKm: 100, nextMaintenanceDueKm: 1000, nextMaintenanceDate: '2027-05-01', documents: [] },
      { id: '2', registrationNumber: 'V2', type: 'T', capacityTons: 10, status: 'available', odometerKm: 100, nextMaintenanceDueKm: 1000, nextMaintenanceDate: '2027-05-01', documents: [] },
      { id: '3', registrationNumber: 'V3', type: 'T', capacityTons: 10, status: 'maintenance', odometerKm: 100, nextMaintenanceDueKm: 1000, nextMaintenanceDate: '2027-05-01', documents: [] },
    ]
    expect(computeFleetCounts(vehicles)).toEqual({
      total: 3,
      available: 1,
      assigned: 1,
      maintenance: 1,
      utilizationPercent: 50,
    })
  })

  it('never calculates profitability when required financial records are missing', () => {
    const summary = computeFinancialSummary([
      mockShipment({ id: '1', tripRevenue: null, expenses: null }),
      mockShipment({ id: '2', tripRevenue: 20000, expenses: null }),
    ])
    expect(summary.dataState).toBe('unavailable')
    expect(summary.profitability).toBeNull()
    expect(summary.marginPercent).toBeNull()
    expect(summary.shipmentsMissingRevenue).toBe(1)
    expect(summary.shipmentsMissingExpenses).toBe(2)
  })

  it('calculates profitability strictly from complete records and flags partial state', () => {
    const summary = computeFinancialSummary([
      mockShipment({
        id: '1',
        tripRevenue: 50000,
        expenses: [
          { id: 'E1', category: 'fuel', amount: 15000, recordedAt: '2026-12-19T09:00:00+05:30' },
          { id: 'E2', category: 'toll', amount: 5000, recordedAt: '2026-12-19T10:00:00+05:30' },
        ],
      }),
      mockShipment({ id: '2', tripRevenue: 99000, expenses: null }),
    ])
    expect(summary.dataState).toBe('partial')
    expect(summary.shipmentsWithCompleteFinancials).toBe(1)
    expect(summary.recordedRevenue).toBe(50000)
    expect(summary.recordedExpenses).toBe(20000)
    expect(summary.profitability).toBe(30000)
    expect(summary.marginPercent).toBe(60)
  })

  it('generates prioritized alerts for overdue shipments, unassigned trips, and expired documents', () => {
    const vehicles: Vehicle[] = [
      {
        id: 'V1',
        registrationNumber: 'MH-12-AA-1111',
        type: '20ft Truck',
        capacityTons: 10,
        status: 'available',
        odometerKm: 50000,
        nextMaintenanceDueKm: 60000,
        nextMaintenanceDate: '2027-03-01',
        documents: [{ id: 'DV1', type: 'Insurance', number: 'I-1', expiryDate: '2026-12-15' }],
      },
    ]
    const drivers: Driver[] = [
      {
        id: 'D1',
        fullName: 'Driver One',
        phone: '999',
        status: 'available',
        licenseNumber: 'L-1',
        assignedVehicleId: null,
        documents: [{ id: 'DD1', type: 'Medical Certificate', number: 'M-1', expiryDate: '2026-12-28' }],
      },
    ]
    const shipments: Shipment[] = [
      mockShipment({
        id: 'S-LATE',
        status: 'delayed',
        expectedDelivery: '2026-12-19T10:00:00+05:30',
        delayReason: 'Breakdown on NH-48',
      }),
      mockShipment({
        id: 'S-UNASSIGNED',
        status: 'pending',
        vehicleId: null,
        driverId: null,
      }),
    ]

    const alerts = buildOperationalAlerts({
      shipments,
      vehicles,
      drivers,
      referenceDate: refDate,
    })

    expect(alerts.some((a) => a.recordId === 'S-LATE' && a.severity === 'critical')).toBe(true)
    expect(alerts.some((a) => a.recordId === 'MH-12-AA-1111' && a.severity === 'critical')).toBe(true)
    expect(alerts.some((a) => a.recordId === 'S-UNASSIGNED' && a.severity === 'warning')).toBe(true)
    expect(alerts.some((a) => a.recordId === 'D1' && a.severity === 'warning')).toBe(true)
    expect(alerts[0].severity).toBe('critical')
  })

  it('computes on-time delivery rate only across delivered shipments', () => {
    const rate = computeOnTimeRate([
      mockShipment({
        id: '1',
        status: 'delivered',
        expectedDelivery: '2026-12-15T18:00:00+05:30',
        deliveredAt: '2026-12-15T14:00:00+05:30',
      }),
      mockShipment({
        id: '2',
        status: 'delivered',
        expectedDelivery: '2026-12-15T18:00:00+05:30',
        deliveredAt: '2026-12-15T20:00:00+05:30',
      }),
      mockShipment({ id: '3', status: 'in_transit', deliveredAt: null }),
    ])
    expect(rate).toEqual({ onTime: 1, late: 1, percent: 50 })
  })
})
