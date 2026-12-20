import * as React from 'react'
import { buildInitialTrackedFleet } from './demo-fleet'
import { advanceVehicleState, computeSimulationSummary } from './engine'
import type {
  SimulationFleetSummary,
  SimulationRunState,
  SimulationSpeed,
  TrackedVehicleRecord,
} from './types'

const TICK_INTERVAL_MS = 2500

interface SimulationContextValue {
  vehicles: TrackedVehicleRecord[]
  summary: SimulationFleetSummary
  runState: SimulationRunState
  speed: SimulationSpeed
  tickCount: number
  lastTickIso: string
  startSimulation: () => void
  pauseSimulation: () => void
  resumeSimulation: () => void
  resetSimulation: () => void
  setSpeed: (speed: SimulationSpeed) => void
}

const SimulationContext = React.createContext<SimulationContextValue | null>(null)

/**
 * Dedicated client-side simulation provider.
 * Strictly isolated from Supabase/production tracking state so a real GPS provider
 * or driver check-in API can replace it cleanly later without changing map UI.
 */
export function SimulationProvider({ children }: { children: React.ReactNode }) {
  const [vehicles, setVehicles] = React.useState<TrackedVehicleRecord[]>(() =>
    buildInitialTrackedFleet()
  )
  const [runState, setRunState] = React.useState<SimulationRunState>('running')
  const [speed, setSpeed] = React.useState<SimulationSpeed>(1)
  const [tickCount, setTickCount] = React.useState(0)
  const [lastTickIso, setLastTickIso] = React.useState(() => new Date().toISOString())

  React.useEffect(() => {
    if (runState !== 'running') return

    const timer = window.setInterval(() => {
      const nowIso = new Date().toISOString()
      const deltaSeconds = TICK_INTERVAL_MS / 1000
      setVehicles((prev) =>
        prev.map((v) => advanceVehicleState(v, deltaSeconds, speed, nowIso))
      )
      setTickCount((c) => c + 1)
      setLastTickIso(nowIso)
    }, TICK_INTERVAL_MS)

    return () => window.clearInterval(timer)
  }, [runState, speed])

  const startSimulation = React.useCallback(() => setRunState('running'), [])
  const pauseSimulation = React.useCallback(() => setRunState('paused'), [])
  const resumeSimulation = React.useCallback(() => setRunState('running'), [])
  const resetSimulation = React.useCallback(() => {
    const nowIso = new Date().toISOString()
    setVehicles(buildInitialTrackedFleet(nowIso))
    setTickCount(0)
    setLastTickIso(nowIso)
  }, [])

  const summary = React.useMemo(() => computeSimulationSummary(vehicles), [vehicles])

  const value = React.useMemo<SimulationContextValue>(
    () => ({
      vehicles,
      summary,
      runState,
      speed,
      tickCount,
      lastTickIso,
      startSimulation,
      pauseSimulation,
      resumeSimulation,
      resetSimulation,
      setSpeed,
    }),
    [
      vehicles,
      summary,
      runState,
      speed,
      tickCount,
      lastTickIso,
      startSimulation,
      pauseSimulation,
      resumeSimulation,
      resetSimulation,
    ]
  )

  return (
    <SimulationContext.Provider value={value}>
      {children}
    </SimulationContext.Provider>
  )
}

export function useSimulation(): SimulationContextValue {
  const ctx = React.useContext(SimulationContext)
  if (!ctx) throw new Error('useSimulation must be used inside SimulationProvider')
  return ctx
}
