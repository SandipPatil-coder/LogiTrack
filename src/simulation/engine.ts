import type {
  LatLng,
  SimulationFleetSummary,
  TrackedVehicleRecord,
  TrackedVehicleStatus,
} from './types'

const EARTH_RADIUS_KM = 6371

export function haversineKm(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(b[0] - a[0])
  const dLng = toRad(b[1] - a[1])
  const lat1 = toRad(a[0])
  const lat2 = toRad(b[0])

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2)
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)))
}

export function computeBearingDeg(from: LatLng, to: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const toDeg = (rad: number) => (rad * 180) / Math.PI
  const lat1 = toRad(from[0])
  const lat2 = toRad(to[0])
  const dLng = toRad(to[1] - from[1])
  const y = Math.sin(dLng) * Math.cos(lat2)
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng)
  return (toDeg(Math.atan2(y, x)) + 360) % 360
}

export function computeCumulativeDistances(waypoints: LatLng[]): number[] {
  if (waypoints.length === 0) return []
  const cumulative: number[] = [0]
  for (let i = 1; i < waypoints.length; i += 1) {
    cumulative.push(cumulative[i - 1] + haversineKm(waypoints[i - 1], waypoints[i]))
  }
  return cumulative
}

export interface RouteSample {
  position: LatLng
  headingDeg: number
  completedPath: LatLng[]
  remainingPath: LatLng[]
  totalDistanceKm: number
  coveredDistanceKm: number
}

/**
 * Pure arc-length polyline sampler. Guarantees a vehicle stays strictly on its
 * defined road route geometry without teleporting or cutting across unrelated coordinates.
 */
export function sampleRouteAtProgress(
  waypoints: LatLng[],
  rawProgress: number
): RouteSample {
  if (waypoints.length === 0) {
    return {
      position: [18.5204, 73.8567],
      headingDeg: 0,
      completedPath: [],
      remainingPath: [],
      totalDistanceKm: 0,
      coveredDistanceKm: 0,
    }
  }
  if (waypoints.length === 1) {
    return {
      position: waypoints[0],
      headingDeg: 0,
      completedPath: [waypoints[0]],
      remainingPath: [waypoints[0]],
      totalDistanceKm: 0,
      coveredDistanceKm: 0,
    }
  }

  const progress = Math.max(0, Math.min(1, rawProgress))
  const cumulative = computeCumulativeDistances(waypoints)
  const totalDistanceKm = cumulative[cumulative.length - 1]
  const targetKm = totalDistanceKm * progress

  if (progress <= 0 || totalDistanceKm === 0) {
    return {
      position: waypoints[0],
      headingDeg: computeBearingDeg(waypoints[0], waypoints[1]),
      completedPath: [waypoints[0]],
      remainingPath: [...waypoints],
      totalDistanceKm,
      coveredDistanceKm: 0,
    }
  }

  if (progress >= 1) {
    const lastIdx = waypoints.length - 1
    return {
      position: waypoints[lastIdx],
      headingDeg: computeBearingDeg(waypoints[lastIdx - 1], waypoints[lastIdx]),
      completedPath: [...waypoints],
      remainingPath: [waypoints[lastIdx]],
      totalDistanceKm,
      coveredDistanceKm: totalDistanceKm,
    }
  }

  for (let i = 1; i < waypoints.length; i += 1) {
    if (cumulative[i] >= targetKm) {
      const segStart = waypoints[i - 1]
      const segEnd = waypoints[i]
      const segLen = cumulative[i] - cumulative[i - 1]
      const localT = segLen > 0 ? (targetKm - cumulative[i - 1]) / segLen : 0

      const position: LatLng = [
        segStart[0] + (segEnd[0] - segStart[0]) * localT,
        segStart[1] + (segEnd[1] - segStart[1]) * localT,
      ]

      return {
        position,
        headingDeg: computeBearingDeg(segStart, segEnd),
        completedPath: [...waypoints.slice(0, i), position],
        remainingPath: [position, ...waypoints.slice(i)],
        totalDistanceKm,
        coveredDistanceKm: targetKm,
      }
    }
  }

  const lastIdx = waypoints.length - 1
  return {
    position: waypoints[lastIdx],
    headingDeg: computeBearingDeg(waypoints[lastIdx - 1], waypoints[lastIdx]),
    completedPath: [...waypoints],
    remainingPath: [waypoints[lastIdx]],
    totalDistanceKm,
    coveredDistanceKm: totalDistanceKm,
  }
}

export function deriveStatusFromProgress(params: {
  progress: number
  delayedMode: boolean
  isIdle: boolean
}): TrackedVehicleStatus {
  if (params.isIdle) return 'available'
  if (params.progress >= 1) return 'completed'
  if (params.progress >= 0.93) return 'at_delivery'
  if (params.delayedMode) return 'delayed'
  if (params.progress <= 0.06) return 'at_pickup'
  return 'in_transit'
}

export function computeSimulatedEtaIso(params: {
  remainingKm: number
  speedKmh: number
  nowMs: number
  status: TrackedVehicleStatus
}): string | null {
  if (params.status === 'available' || params.status === 'completed') return null
  const effectiveSpeed = Math.max(20, params.speedKmh)
  const hoursRemaining = params.remainingKm / effectiveSpeed
  return new Date(params.nowMs + hoursRemaining * 60 * 60 * 1000).toISOString()
}

/**
 * Advances a single tracked vehicle by `deltaSeconds * speedMultiplier`.
 * We apply a clear demo acceleration factor (1 sim-second ≈ 60 seconds of highway time
 * at 1x) so vehicles glide visibly along corridors while strictly obeying route geometry.
 */
export const SIM_DEMO_TIME_SCALE = 55

export function advanceVehicleState(
  vehicle: TrackedVehicleRecord,
  deltaSeconds: number,
  speedMultiplier: number,
  nowIso: string
): TrackedVehicleRecord {
  if (
    vehicle.status === 'available' ||
    vehicle.status === 'completed' ||
    vehicle.routeWaypoints.length < 2
  ) {
    return vehicle
  }

  const totalKm = Math.max(vehicle.totalDistanceKm, 1)
  // Smooth speed variation that stays realistic for each status
  const baseSpeed = vehicle.delayedMode
    ? Math.max(18, Math.round(vehicle.cruiseSpeedKmh * 0.42))
    : vehicle.status === 'at_pickup'
      ? Math.max(24, Math.round(vehicle.cruiseSpeedKmh * 0.55))
      : vehicle.status === 'at_delivery'
        ? Math.max(22, Math.round(vehicle.cruiseSpeedKmh * 0.45))
        : vehicle.cruiseSpeedKmh

  const simHours = (deltaSeconds * speedMultiplier * SIM_DEMO_TIME_SCALE) / 3600
  const kmStep = baseSpeed * simHours
  const nextProgress = Math.min(1, vehicle.progress + kmStep / totalKm)
  const nextStatus = deriveStatusFromProgress({
    progress: nextProgress,
    delayedMode: vehicle.delayedMode,
    isIdle: false,
  })
  const sample = sampleRouteAtProgress(vehicle.routeWaypoints, nextProgress)
  const nextSpeed = nextStatus === 'completed' ? 0 : baseSpeed
  const remainingKm = Math.max(0, sample.totalDistanceKm - sample.coveredDistanceKm)
  const nowMs = new Date(nowIso).getTime()

  return {
    ...vehicle,
    progress: nextProgress,
    currentPosition: sample.position,
    headingDeg: sample.headingDeg,
    completedPath: sample.completedPath,
    remainingPath: sample.remainingPath,
    totalDistanceKm: sample.totalDistanceKm,
    coveredDistanceKm: sample.coveredDistanceKm,
    currentSpeedKmh: nextSpeed,
    status: nextStatus,
    locationLabel:
      nextStatus === 'completed'
        ? `${vehicle.destinationName} (Arrived)`
        : nextStatus === 'at_pickup'
          ? `${vehicle.originName} (Pickup corridor)`
          : nextStatus === 'at_delivery'
            ? `${vehicle.destinationName} (Final approach)`
            : `${vehicle.highway ?? 'Corridor'} · ${Math.round(sample.coveredDistanceKm)} km covered`,
    estimatedArrivalIso: computeSimulatedEtaIso({
      remainingKm,
      speedKmh: nextSpeed,
      nowMs,
      status: nextStatus,
    }),
    shipments: vehicle.shipments.map((s) => ({
      ...s,
      status:
        nextStatus === 'completed'
          ? 'delivered'
          : nextStatus === 'at_delivery'
            ? 'at_delivery'
            : nextStatus === 'at_pickup'
              ? 'at_pickup'
              : nextStatus === 'delayed'
                ? 'delayed'
                : 'in_transit',
    })),
    lastUpdatedIso: nowIso,
  }
}

export function computeSimulationSummary(
  vehicles: TrackedVehicleRecord[]
): SimulationFleetSummary {
  const summary: SimulationFleetSummary = {
    total: vehicles.length,
    inTransit: 0,
    atPickup: 0,
    atDelivery: 0,
    delayed: 0,
    available: 0,
    completed: 0,
  }

  for (const v of vehicles) {
    if (v.status === 'in_transit') summary.inTransit += 1
    else if (v.status === 'at_pickup') summary.atPickup += 1
    else if (v.status === 'at_delivery') summary.atDelivery += 1
    else if (v.status === 'delayed') summary.delayed += 1
    else if (v.status === 'available') summary.available += 1
    else if (v.status === 'completed') summary.completed += 1
  }

  return summary
}
