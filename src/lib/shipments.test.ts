import { describe, expect, it } from 'vitest'
import {
  generateNextShipmentId,
  getAllowedNextStatuses,
  isValidStatusTransition,
  resolveCityCoords,
} from './shipments'
import type { Shipment } from '@/types/logistics'

const baseShipment: Shipment = {
  id: 'SHP-2026-046',
  customerName: 'Acme Logistics',
  origin: 'Pune, MH',
  destination: 'Hyderabad, TS',
  cargoSummary: 'Steel coils',
  weightTons: 10,
  status: 'pending',
  vehicleId: null,
  driverId: null,
  createdAt: '2026-12-20T09:00:00Z',
  expectedDelivery: '2026-12-22T18:00:00Z',
  deliveredAt: null,
  tripRevenue: null,
  expenses: null,
}

describe('shipment lifecycle & validation', () => {
  it('enforces valid lifecycle status transitions', () => {
    expect(isValidStatusTransition('registered', 'pending')).toBe(true)
    expect(isValidStatusTransition('pending', 'assigned')).toBe(true)
    expect(isValidStatusTransition('in_transit', 'delivered')).toBe(true)
    expect(isValidStatusTransition('delivered', 'in_transit')).toBe(false)
    expect(isValidStatusTransition('cancelled', 'assigned')).toBe(false)
    expect(getAllowedNextStatuses('delivered')).toEqual([])
  })

  it('generates deterministic sequential shipment IDs without collisions', () => {
    const nextId = generateNextShipmentId([baseShipment])
    expect(nextId).toMatch(/^SHP-\d{4}-047$/)
  })

  it('resolves known hub coordinates and returns null for unknown cities', () => {
    expect(resolveCityCoords('Pune, MH')).toEqual([18.5204, 73.8567])
    expect(resolveCityCoords('Unknown Hamlet')).toBeNull()
  })
})
