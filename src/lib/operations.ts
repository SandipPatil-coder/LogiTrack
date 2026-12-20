import type {
  Driver,
  FinancialSummary,
  FleetCounts,
  OperationalAlert,
  Shipment,
  ShipmentCounts,
  ShipmentExpense,
  Vehicle,
} from '@/types/logistics'

const MS_PER_DAY = 1000 * 60 * 60 * 24

const EXPENSE_LABELS: Record<ShipmentExpense['category'], string> = {
  fuel: 'Fuel',
  toll: 'Tolls & Permits',
  driver_allowance: 'Driver Allowance',
  loading: 'Loading / Unloading',
  other: 'Other',
}

export function computeShipmentCounts(shipments: Shipment[]): ShipmentCounts {
  const counts: ShipmentCounts = {
    total: shipments.length,
    pending: 0,
    assigned: 0,
    inTransit: 0,
    delivered: 0,
    delayed: 0,
  }

  for (const s of shipments) {
    if (s.status === 'registered' || s.status === 'pending') counts.pending += 1
    else if (s.status === 'assigned') counts.assigned += 1
    else if (s.status === 'dispatched' || s.status === 'in_transit' || s.status === 'at_delivery')
      counts.inTransit += 1
    else if (s.status === 'delivered') counts.delivered += 1
    else if (s.status === 'delayed') counts.delayed += 1
  }

  return counts
}

export function computeFleetCounts(vehicles: Vehicle[]): FleetCounts {
  const counts = {
    total: vehicles.length,
    available: 0,
    assigned: 0,
    maintenance: 0,
  }

  for (const v of vehicles) {
    if (v.status === 'available') counts.available += 1
    else if (v.status === 'assigned') counts.assigned += 1
    else if (v.status === 'maintenance') counts.maintenance += 1
  }

  const operationalFleet = counts.available + counts.assigned
  const utilizationPercent =
    operationalFleet > 0 ? Math.round((counts.assigned / operationalFleet) * 100) : null

  return { ...counts, utilizationPercent }
}

/**
 * Computes shipment financial overview without fabricating values.
 * Profit and margin are calculated strictly across trips that have BOTH
 * recorded revenue AND submitted expense logs.
 */
export function computeFinancialSummary(shipments: Shipment[]): FinancialSummary {
  const expenseTotals = new Map<ShipmentExpense['category'], number>()
  let completeCount = 0
  let missingRevenue = 0
  let missingExpenses = 0
  let completeRevenue = 0
  let completeExpenses = 0
  let anyExpenseRecorded = 0

  for (const shipment of shipments) {
    const hasRevenue = shipment.tripRevenue !== null && Number.isFinite(shipment.tripRevenue)
    const hasExpenses = shipment.expenses !== null

    if (!hasRevenue) missingRevenue += 1
    if (!hasExpenses) missingExpenses += 1

    if (hasExpenses && shipment.expenses) {
      anyExpenseRecorded += 1
      for (const exp of shipment.expenses) {
        expenseTotals.set(exp.category, (expenseTotals.get(exp.category) ?? 0) + exp.amount)
      }
    }

    if (hasRevenue && hasExpenses && shipment.tripRevenue !== null && shipment.expenses) {
      completeCount += 1
      completeRevenue += shipment.tripRevenue
      completeExpenses += shipment.expenses.reduce((sum, exp) => sum + exp.amount, 0)
    }
  }

  const expenseBreakdown = Array.from(expenseTotals.entries())
    .map(([category, amount]) => ({
      category,
      label: EXPENSE_LABELS[category],
      amount,
    }))
    .sort((a, b) => b.amount - a.amount)

  if (shipments.length === 0 || (completeCount === 0 && anyExpenseRecorded === 0)) {
    return {
      totalShipments: shipments.length,
      shipmentsWithCompleteFinancials: 0,
      shipmentsMissingRevenue: missingRevenue,
      shipmentsMissingExpenses: missingExpenses,
      recordedRevenue: null,
      recordedExpenses: null,
      profitability: null,
      marginPercent: null,
      expenseBreakdown: [],
      dataState: 'unavailable',
    }
  }

  if (completeCount === 0) {
    return {
      totalShipments: shipments.length,
      shipmentsWithCompleteFinancials: 0,
      shipmentsMissingRevenue: missingRevenue,
      shipmentsMissingExpenses: missingExpenses,
      recordedRevenue: null,
      recordedExpenses: null,
      profitability: null,
      marginPercent: null,
      expenseBreakdown,
      dataState: 'partial',
    }
  }

  const profitability = completeRevenue - completeExpenses
  const marginPercent =
    completeRevenue > 0 ? Math.round((profitability / completeRevenue) * 1000) / 10 : null

  return {
    totalShipments: shipments.length,
    shipmentsWithCompleteFinancials: completeCount,
    shipmentsMissingRevenue: missingRevenue,
    shipmentsMissingExpenses: missingExpenses,
    recordedRevenue: completeRevenue,
    recordedExpenses: completeExpenses,
    profitability,
    marginPercent,
    expenseBreakdown,
    dataState: completeCount === shipments.length ? 'complete' : 'partial',
  }
}

/**
 * Deterministic, rule-based operational health engine.
 * Surfaces only actionable issues with an explicit reason, severity, deadline, and route.
 */
export function buildOperationalAlerts(params: {
  shipments: Shipment[]
  vehicles: Vehicle[]
  drivers: Driver[]
  referenceDate: Date
  deadlineWarningHours?: number
  expiryWarningDays?: number
}): OperationalAlert[] {
  const {
    shipments,
    vehicles,
    drivers,
    referenceDate,
    deadlineWarningHours = 48,
    expiryWarningDays = 30,
  } = params

  const alerts: OperationalAlert[] = []
  const nowMs = referenceDate.getTime()

  // 1. Shipment alerts
  for (const shipment of shipments) {
    if (shipment.status === 'delivered' || shipment.status === 'cancelled') continue

    const dueMs = new Date(shipment.expectedDelivery).getTime()
    const hoursRemaining = (dueMs - nowMs) / (1000 * 60 * 60)

    if (shipment.status === 'delayed' || hoursRemaining < 0) {
      const overdueHours = Math.max(1, Math.round(Math.abs(hoursRemaining)))
      const overdueText =
        overdueHours >= 24
          ? `${Math.round(overdueHours / 24)}d overdue`
          : `${overdueHours}h overdue`
      alerts.push({
        id: `alert-ship-delay-${shipment.id}`,
        recordId: shipment.id,
        recordType: 'shipment',
        category: 'shipment',
        severity: 'critical',
        title: `Shipment delayed (${overdueText})`,
        reason:
          shipment.delayReason ??
          `${shipment.origin} → ${shipment.destination} passed expected delivery window.`,
        dateLabel: shipment.expectedDelivery,
        sortDate: shipment.expectedDelivery,
        actionLabel: 'Inspect shipment',
        actionPath: `/shipments?highlight=${shipment.id}`,
      })
    } else if (hoursRemaining <= deadlineWarningHours) {
      alerts.push({
        id: `alert-ship-due-${shipment.id}`,
        recordId: shipment.id,
        recordType: 'shipment',
        category: 'shipment',
        severity: 'warning',
        title: 'Approaching delivery deadline',
        reason: `Due in ${Math.max(1, Math.round(hoursRemaining))}h for ${shipment.customerName} (${shipment.origin} → ${shipment.destination}).`,
        dateLabel: shipment.expectedDelivery,
        sortDate: shipment.expectedDelivery,
        actionLabel: 'Review ETA',
        actionPath: `/shipments?highlight=${shipment.id}`,
      })
    }

    if (shipment.status === 'pending' && (!shipment.vehicleId || !shipment.driverId)) {
      alerts.push({
        id: `alert-ship-unassigned-${shipment.id}`,
        recordId: shipment.id,
        recordType: 'shipment',
        category: 'shipment',
        severity: 'warning',
        title: 'Unassigned shipment awaiting dispatch',
        reason: `Missing ${!shipment.vehicleId && !shipment.driverId ? 'vehicle and driver' : !shipment.vehicleId ? 'vehicle' : 'driver'} allocation for ${shipment.origin} → ${shipment.destination}.`,
        dateLabel: shipment.expectedDelivery,
        sortDate: shipment.expectedDelivery,
        actionLabel: 'Allocate resources',
        actionPath: `/allocation?shipment=${shipment.id}`,
      })
    }
  }

  // 2. Vehicle maintenance & compliance alerts
  for (const vehicle of vehicles) {
    const maintDateMs = new Date(vehicle.nextMaintenanceDate).getTime()
    const daysToMaint = Math.ceil((maintDateMs - nowMs) / MS_PER_DAY)
    const kmToMaint = vehicle.nextMaintenanceDueKm - vehicle.odometerKm

    if (vehicle.status === 'maintenance') {
      alerts.push({
        id: `alert-veh-maint-active-${vehicle.id}`,
        recordId: vehicle.registrationNumber,
        recordType: 'vehicle',
        category: 'vehicle',
        severity: 'info',
        title: 'Vehicle currently in maintenance',
        reason: `${vehicle.type} is unavailable for dispatch until scheduled inspection completes.`,
        dateLabel: vehicle.nextMaintenanceDate,
        sortDate: vehicle.nextMaintenanceDate,
        actionLabel: 'View maintenance',
        actionPath: `/maintenance?vehicle=${vehicle.id}`,
      })
    } else if (daysToMaint <= 7 || kmToMaint <= 500) {
      alerts.push({
        id: `alert-veh-maint-due-${vehicle.id}`,
        recordId: vehicle.registrationNumber,
        recordType: 'vehicle',
        category: 'vehicle',
        severity: daysToMaint <= 0 || kmToMaint <= 0 ? 'critical' : 'warning',
        title:
          daysToMaint <= 0 || kmToMaint <= 0
            ? 'Vehicle maintenance overdue'
            : 'Scheduled maintenance due soon',
        reason:
          kmToMaint <= 500
            ? `Odometer at ${vehicle.odometerKm.toLocaleString('en-IN')} km (${kmToMaint <= 0 ? `${Math.abs(kmToMaint)} km past` : `${kmToMaint} km until`} service threshold).`
            : `Service scheduled within ${Math.max(1, daysToMaint)} day(s).`,
        dateLabel: vehicle.nextMaintenanceDate,
        sortDate: vehicle.nextMaintenanceDate,
        actionLabel: 'Schedule service',
        actionPath: `/maintenance?vehicle=${vehicle.id}`,
      })
    }

    for (const doc of vehicle.documents) {
      const daysUntilExpiry = Math.ceil(
        (new Date(doc.expiryDate).getTime() - nowMs) / MS_PER_DAY
      )
      if (daysUntilExpiry <= expiryWarningDays) {
        alerts.push({
          id: `alert-veh-doc-${doc.id}`,
          recordId: vehicle.registrationNumber,
          recordType: 'vehicle',
          category: 'compliance',
          severity: daysUntilExpiry < 0 ? 'critical' : 'warning',
          title:
            daysUntilExpiry < 0
              ? `${doc.type} expired`
              : `${doc.type} expiring soon`,
          reason:
            daysUntilExpiry < 0
              ? `Document ${doc.number} expired ${Math.abs(daysUntilExpiry)} day(s) ago. Vehicle compliance at risk.`
              : `Document ${doc.number} expires in ${daysUntilExpiry} day(s).`,
          dateLabel: doc.expiryDate,
          sortDate: doc.expiryDate,
          actionLabel: 'Update document',
          actionPath: `/maintenance?doc=${doc.id}`,
        })
      }
    }
  }

  // 3. Driver document compliance alerts
  for (const driver of drivers) {
    for (const doc of driver.documents) {
      const daysUntilExpiry = Math.ceil(
        (new Date(doc.expiryDate).getTime() - nowMs) / MS_PER_DAY
      )
      if (daysUntilExpiry <= expiryWarningDays) {
        alerts.push({
          id: `alert-drv-doc-${doc.id}`,
          recordId: driver.id,
          recordType: 'driver',
          category: 'driver',
          severity: daysUntilExpiry < 0 ? 'critical' : 'warning',
          title:
            daysUntilExpiry < 0
              ? `Driver ${doc.type.toLowerCase()} expired`
              : `Driver ${doc.type.toLowerCase()} expiring soon`,
          reason:
            daysUntilExpiry < 0
              ? `${driver.fullName}'s ${doc.type} (${doc.number}) expired ${Math.abs(daysUntilExpiry)} day(s) ago.`
              : `${driver.fullName}'s ${doc.type} (${doc.number}) expires in ${daysUntilExpiry} day(s).`,
          dateLabel: doc.expiryDate,
          sortDate: doc.expiryDate,
          actionLabel: 'Review driver',
          actionPath: `/drivers?highlight=${driver.id}`,
        })
      }
    }
  }

  const severityRank = { critical: 0, warning: 1, info: 2 }
  return alerts.sort((a, b) => {
    const rankDiff = severityRank[a.severity] - severityRank[b.severity]
    if (rankDiff !== 0) return rankDiff
    return new Date(a.sortDate).getTime() - new Date(b.sortDate).getTime()
  })
}

export function computeOnTimeRate(shipments: Shipment[]): {
  onTime: number
  late: number
  percent: number | null
} {
  const delivered = shipments.filter((s) => s.status === 'delivered' && s.deliveredAt)
  if (delivered.length === 0) {
    return { onTime: 0, late: 0, percent: null }
  }
  let onTime = 0
  let late = 0
  for (const s of delivered) {
    if (new Date(s.deliveredAt!).getTime() <= new Date(s.expectedDelivery).getTime()) {
      onTime += 1
    } else {
      late += 1
    }
  }
  return {
    onTime,
    late,
    percent: Math.round((onTime / delivered.length) * 100),
  }
}

export function filterShipmentsByPeriod(
  shipments: Shipment[],
  period: '7d' | '14d' | '30d' | 'all',
  referenceDate: Date
): Shipment[] {
  if (period === 'all') return shipments
  const days = period === '7d' ? 7 : period === '14d' ? 14 : 30
  const cutoffMs = referenceDate.getTime() - days * MS_PER_DAY
  return shipments.filter((s) => new Date(s.createdAt).getTime() >= cutoffMs)
}
