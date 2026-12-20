import { describe, expect, it } from 'vitest'
import {
  computeDriverCounts,
  evaluateAssignmentEligibility,
  getDocumentComplianceSummary,
  validateRegistrationNumber,
} from './fleet'
import type { Driver, Vehicle } from '@/types/logistics'

const refDate = new Date('2026-12-20T15:00:00+05:30')

const baseVehicle = (overrides: Partial<Vehicle> = {}): Vehicle => ({
  id: 'VEH-1',
  registrationNumber: 'MH-12-LT-1234',
  type: '20ft Container Truck',
  capacityTons: 12,
  status: 'available',
  odometerKm: 40000,
  nextMaintenanceDueKm: 50000,
  nextMaintenanceDate: '2027-02-01',
  documents: [],
  ...overrides,
})

const baseDriver = (overrides: Partial<Driver> = {}): Driver => ({
  id: 'DRV-1',
  fullName: 'Ramesh Test',
  phone: '+91 90XXX XXX00',
  status: 'available',
  licenseNumber: 'MH12-2020-00111',
  assignedVehicleId: null,
  documents: [],
  ...overrides,
})

describe('fleet & driver rules', () => {
  it('validates registration numbers cleanly', () => {
    expect(validateRegistrationNumber('')).not.toBeNull()
    expect(validateRegistrationNumber('MH')).not.toBeNull()
    expect(validateRegistrationNumber('MH-12-LT-4821')).toBeNull()
  })

  it('prevents double-booking assigned vehicles and unavailable drivers without override', () => {
    const busy = evaluateAssignmentEligibility({
      vehicle: baseVehicle({ status: 'assigned' }),
      driver: baseDriver({ status: 'available' }),
      referenceDate: refDate,
    })
    expect(busy.canAssign).toBe(false)
    expect(busy.blockers.length).toBe(1)

    const offDutyBlocked = evaluateAssignmentEligibility({
      vehicle: baseVehicle({ status: 'available' }),
      driver: baseDriver({ status: 'off_duty' }),
      referenceDate: refDate,
    })
    expect(offDutyBlocked.canAssign).toBe(false)

    const offDutyOverridden = evaluateAssignmentEligibility({
      vehicle: baseVehicle({ status: 'available' }),
      driver: baseDriver({ status: 'off_duty' }),
      referenceDate: refDate,
      allowDriverOverride: true,
    })
    expect(offDutyOverridden.canAssign).toBe(true)
  })

  it('warns on expired compliance documents without hard-blocking assignment', () => {
    const result = evaluateAssignmentEligibility({
      vehicle: baseVehicle({
        documents: [{ id: 'D1', type: 'Insurance', number: 'I-1', expiryDate: '2026-12-10' }],
      }),
      driver: baseDriver({
        documents: [{ id: 'D2', type: 'License', number: 'L-1', expiryDate: '2026-12-28' }],
      }),
      referenceDate: refDate,
    })
    expect(result.canAssign).toBe(true)
    expect(result.warnings).toHaveLength(2)

    const summary = getDocumentComplianceSummary(
      [{ id: 'D1', type: 'Insurance', number: 'I-1', expiryDate: '2026-12-10' }],
      refDate
    )
    expect(summary.status).toBe('expired')
  })

  it('computes driver counts accurately', () => {
    const counts = computeDriverCounts([
      baseDriver({ id: '1', status: 'available' }),
      baseDriver({ id: '2', status: 'on_trip' }),
      baseDriver({ id: '3', status: 'assigned' }),
      baseDriver({ id: '4', status: 'unavailable' }),
    ])
    expect(counts).toEqual({
      total: 4,
      available: 1,
      assigned: 2,
      onTrip: 1,
      unavailable: 1,
    })
  })
})
