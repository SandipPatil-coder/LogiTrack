import type { ComplianceDocument, Driver, Vehicle } from '@/types/logistics'

const MS_PER_DAY = 1000 * 60 * 60 * 24

export function validateRegistrationNumber(raw: string): string | null {
  const cleaned = raw.trim().toUpperCase()
  if (!cleaned) return 'Registration number is required.'
  if (cleaned.length < 5) return 'Enter a valid vehicle registration number.'
  if (!/^[A-Z0-9-\s]+$/.test(cleaned)) {
    return 'Registration number can only contain letters, numbers, spaces, and hyphens.'
  }
  return null
}

export function getDocumentComplianceSummary(
  documents: ComplianceDocument[],
  referenceDate: Date,
  warningDays = 30
): {
  status: 'compliant' | 'expiring_soon' | 'expired'
  expiredCount: number
  expiringSoonCount: number
  label: string
  variant: 'success' | 'warning' | 'danger'
} {
  const nowMs = referenceDate.getTime()
  let expiredCount = 0
  let expiringSoonCount = 0

  for (const doc of documents) {
    const days = Math.ceil((new Date(doc.expiryDate).getTime() - nowMs) / MS_PER_DAY)
    if (days < 0) expiredCount += 1
    else if (days <= warningDays) expiringSoonCount += 1
  }

  if (expiredCount > 0) {
    return {
      status: 'expired',
      expiredCount,
      expiringSoonCount,
      label: `${expiredCount} expired`,
      variant: 'danger',
    }
  }
  if (expiringSoonCount > 0) {
    return {
      status: 'expiring_soon',
      expiredCount,
      expiringSoonCount,
      label: `${expiringSoonCount} expiring soon`,
      variant: 'warning',
    }
  }
  return {
    status: 'compliant',
    expiredCount: 0,
    expiringSoonCount: 0,
    label: 'Compliant',
    variant: 'success',
  }
}

export function getDaysRemaining(expiryDate: string, referenceDate: Date): number {
  return Math.ceil(
    (new Date(expiryDate).getTime() - referenceDate.getTime()) / MS_PER_DAY
  )
}

/**
 * Checks whether a vehicle + driver pair can be assigned to an active trip.
 * - Hard-blocks double-booking an already assigned/maintenance vehicle.
 * - Hard-blocks unavailable/on_trip drivers unless an authorized override flag is supplied.
 * - Expired compliance documents produce WARNINGS ONLY (never auto-block until policy confirms).
 */
export function evaluateAssignmentEligibility(params: {
  vehicle: Vehicle
  driver: Driver
  referenceDate: Date
  allowDriverOverride?: boolean
}): {
  canAssign: boolean
  blockers: string[]
  warnings: string[]
} {
  const { vehicle, driver, referenceDate, allowDriverOverride = false } = params
  const blockers: string[] = []
  const warnings: string[] = []

  if (vehicle.status === 'assigned') {
    blockers.push(`Vehicle ${vehicle.registrationNumber} is already assigned to an active trip.`)
  } else if (vehicle.status === 'maintenance') {
    blockers.push(`Vehicle ${vehicle.registrationNumber} is currently under maintenance.`)
  }

  if (driver.status === 'on_trip' || driver.status === 'assigned') {
    blockers.push(`Driver ${driver.fullName} is already assigned to an active trip.`)
  } else if ((driver.status === 'off_duty' || driver.status === 'unavailable') && !allowDriverOverride) {
    blockers.push(
      `Driver ${driver.fullName} is marked ${driver.status.replace('_', ' ')} (requires authorized override).`
    )
  }

  for (const doc of vehicle.documents) {
    const days = getDaysRemaining(doc.expiryDate, referenceDate)
    if (days < 0) {
      warnings.push(
        `Vehicle ${doc.type} (${doc.number}) expired ${Math.abs(days)} day(s) ago.`
      )
    } else if (days <= 30) {
      warnings.push(`Vehicle ${doc.type} (${doc.number}) expires in ${days} day(s).`)
    }
  }

  for (const doc of driver.documents) {
    const days = getDaysRemaining(doc.expiryDate, referenceDate)
    if (days < 0) {
      warnings.push(
        `Driver ${doc.type} (${doc.number}) expired ${Math.abs(days)} day(s) ago.`
      )
    } else if (days <= 30) {
      warnings.push(`Driver ${doc.type} (${doc.number}) expires in ${days} day(s).`)
    }
  }

  return {
    canAssign: blockers.length === 0,
    blockers,
    warnings,
  }
}

export function computeDriverCounts(drivers: Driver[]) {
  let available = 0
  let assigned = 0
  let onTrip = 0
  let unavailable = 0

  for (const d of drivers) {
    if (d.status === 'available') available += 1
    else if (d.status === 'assigned') assigned += 1
    else if (d.status === 'on_trip') onTrip += 1
    else unavailable += 1
  }

  return {
    total: drivers.length,
    available,
    assigned: assigned + onTrip,
    onTrip,
    unavailable,
  }
}

export function generateNextVehicleId(existing: Vehicle[]): string {
  let max = 108
  for (const v of existing) {
    const m = v.id.match(/(\d+)$/)
    if (m) max = Math.max(max, Number(m[1]))
  }
  return `VEH-${max + 1}`
}

export function generateNextDriverId(existing: Driver[]): string {
  let max = 207
  for (const d of existing) {
    const m = d.id.match(/(\d+)$/)
    if (m) max = Math.max(max, Number(m[1]))
  }
  return `DRV-${max + 1}`
}
