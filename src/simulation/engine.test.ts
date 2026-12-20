import { describe, expect, it } from 'vitest'
import {
  advanceVehicleState,
  computeSimulationSummary,
  sampleRouteAtProgress,
} from './engine'
import { buildInitialTrackedFleet } from './demo-fleet'
import type { LatLng } from './types'

describe('simulation geometry & state engine', () => {
  const corridor: LatLng[] = [
    [18.5, 73.8],
    [17.6, 74.0],
    [16.7, 74.2],
  ]

  it('samples route endpoints and midpoint cleanly without leaving the polyline', () => {
    const start = sampleRouteAtProgress(corridor, 0)
    expect(start.position).toEqual(corridor[0])
    expect(start.coveredDistanceKm).toBe(0)

    const mid = sampleRouteAtProgress(corridor, 0.5)
    expect(mid.completedPath.length).toBeGreaterThanOrEqual(2)
    expect(mid.remainingPath.length).toBeGreaterThanOrEqual(2)
    expect(mid.position[0]).toBeLessThan(corridor[0][0])
    expect(mid.position[0]).toBeGreaterThan(corridor[2][0])

    const end = sampleRouteAtProgress(corridor, 1)
    expect(end.position).toEqual(corridor[2])
    expect(end.remainingPath).toHaveLength(1)
  })

  it('advances moving vehicles smoothly along route and stops completed/available units', () => {
    const fleet = buildInitialTrackedFleet('2026-12-20T10:00:00.000Z')
    const moving = fleet.find((v) => v.status === 'in_transit')!
    const completed = fleet.find((v) => v.status === 'completed')!
    const available = fleet.find((v) => v.status === 'available')!

    const nextMoving = advanceVehicleState(moving, 2.5, 2, '2026-12-20T10:00:02.500Z')
    expect(nextMoving.progress).toBeGreaterThan(moving.progress)
    expect(nextMoving.progress).toBeLessThanOrEqual(1)

    const nextCompleted = advanceVehicleState(completed, 2.5, 4, '2026-12-20T10:00:02.500Z')
    expect(nextCompleted.progress).toBe(1)
    expect(nextCompleted.currentSpeedKmh).toBe(0)

    const nextAvailable = advanceVehicleState(available, 2.5, 4, '2026-12-20T10:00:02.500Z')
    expect(nextAvailable.currentPosition).toEqual(available.currentPosition)
    expect(nextAvailable.status).toBe('available')
  })

  it('computes accurate fleet summary counts directly from simulation state', () => {
    const fleet = buildInitialTrackedFleet('2026-12-20T10:00:00.000Z')
    const summary = computeSimulationSummary(fleet)
    expect(summary.total).toBe(fleet.length)
    expect(
      summary.inTransit +
        summary.atPickup +
        summary.atDelivery +
        summary.delayed +
        summary.available +
        summary.completed
    ).toBe(fleet.length)
    expect(summary.delayed).toBeGreaterThan(0)
    expect(summary.available).toBeGreaterThan(0)
  })
})
