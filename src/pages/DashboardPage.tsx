import * as React from 'react'
import { Info, Plus, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  MagneticButton,
  ProgressButton,
  SkeletonHandoff,
  TapPillGlide,
  useToast,
  type ActionState,
} from '@/components/motion'
import {
  computeFinancialSummary,
  computeFleetCounts,
  computeOnTimeRate,
  computeShipmentCounts,
  filterShipmentsByPeriod,
} from '@/lib/operations'
import { SAMPLE_DATA_NOTICE } from '@/data/sample-data'
import { formatShortDate } from '@/lib/utils'
import { useApp } from '@/context/app-context'
import { LiveFleetPreviewPanel } from '@/components/dashboard/LiveFleetPreviewPanel'
import { OperationalHealthPanel } from '@/components/dashboard/OperationalHealthPanel'
import {
  ShipmentMetricsStrip,
  type ShipmentFilterKey,
} from '@/components/dashboard/ShipmentMetricsStrip'
import { FleetOverviewPanel } from '@/components/dashboard/FleetOverviewPanel'
import { RecentShipmentsTable } from '@/components/dashboard/RecentShipmentsTable'
import { PerformanceFinancialRow } from '@/components/dashboard/PerformanceFinancialRow'
import { RecentActivityPanel } from '@/components/dashboard/RecentActivityPanel'
import { DashboardSkeleton } from '@/components/dashboard/DashboardSkeletons'
import { CreateShipmentDialog } from '@/components/dashboard/CreateShipmentDialog'
import { ShipmentDetailDrawer } from '@/components/dashboard/ShipmentDetailDrawer'
import type { Shipment } from '@/types/logistics'

type ReportingPeriod = '7d' | '14d' | '30d' | 'all'

export function DashboardPage() {
  const { shipments, vehicles, activity, alerts, referenceDate } = useApp()
  const { toast } = useToast()

  const [period, setPeriod] = React.useState<ReportingPeriod>('all')
  const [statusFilter, setStatusFilter] = React.useState<ShipmentFilterKey>('all')
  const [isRefreshing, setIsRefreshing] = React.useState(false)
  const [refreshState, setRefreshState] = React.useState<ActionState>('idle')
  const [createOpen, setCreateOpen] = React.useState(false)
  const [selectedShipmentId, setSelectedShipmentId] = React.useState<string | null>(null)

  const periodShipments = React.useMemo(
    () => filterShipmentsByPeriod(shipments, period, referenceDate),
    [shipments, period, referenceDate]
  )

  const shipmentCounts = React.useMemo(
    () => computeShipmentCounts(periodShipments),
    [periodShipments]
  )

  const fleetCounts = React.useMemo(
    () => computeFleetCounts(vehicles),
    [vehicles]
  )

  const onTimeRate = React.useMemo(
    () => computeOnTimeRate(periodShipments),
    [periodShipments]
  )

  const financials = React.useMemo(
    () => computeFinancialSummary(periodShipments),
    [periodShipments]
  )

  const selectedShipment: Shipment | null = React.useMemo(
    () => shipments.find((s) => s.id === selectedShipmentId) ?? null,
    [shipments, selectedShipmentId]
  )

  const handleRefresh = async () => {
    if (refreshState === 'loading') return
    setRefreshState('loading')
    setIsRefreshing(true)
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 480))
      setIsRefreshing(false)
      setRefreshState('success')
      toast({
        variant: 'success',
        title: 'Dashboard refreshed',
        description: 'Latest operational counts, fleet status, and alerts are up to date.',
      })
      window.setTimeout(() => setRefreshState('idle'), 1200)
    } catch {
      setIsRefreshing(false)
      setRefreshState('error')
      toast({
        variant: 'error',
        title: 'Refresh failed',
        description: 'Could not refresh dashboard metrics. Please try again.',
      })
      window.setTimeout(() => setRefreshState('idle'), 1500)
    }
  }

  const handleCreated = (shipmentId: string) => {
    toast({
      variant: 'success',
      title: `Shipment ${shipmentId} created`,
      description: 'Added to the pending dispatch queue.',
      action: {
        label: 'Inspect',
        onClick: () => setSelectedShipmentId(shipmentId),
      },
    })
  }

  return (
    <div className="space-y-4">
      {/* Subtle workspace data notice */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface-subtle/80 px-3.5 py-2 text-xs text-ink-secondary">
        <div className="flex items-center gap-2">
          <Info className="h-3.5 w-3.5 shrink-0 text-accent-rail" aria-hidden="true" />
          <span>{SAMPLE_DATA_NOTICE}</span>
        </div>
        <span className="font-mono text-[11px] text-ink-tertiary tabular-nums">
          Ref: {formatShortDate(referenceDate.toISOString())}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-ink">
            Operations Command Center
          </h1>
          <p className="mt-0.5 text-[13px] text-ink-secondary">
            Unified shipment control, fleet visibility, compliance exceptions, and trip profitability.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <TapPillGlide
            ariaLabel="Reporting period"
            layoutId="dashboard-period-pill"
            value={period}
            onChange={setPeriod}
            options={[
              { value: '7d', label: '7D' },
              { value: '14d', label: '14D' },
              { value: '30d', label: '30D' },
              { value: 'all', label: 'All' },
            ]}
          />

          <ProgressButton
            variant="secondary"
            state={refreshState}
            onClick={handleRefresh}
            loadingLabel="Refreshing…"
            successLabel="Updated"
            aria-label="Refresh operational data"
            className="h-8 min-w-[110px] px-3.5"
          >
            <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Refresh</span>
          </ProgressButton>

          <MagneticButton>
            <Button type="button" onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Create Shipment
            </Button>
          </MagneticButton>
        </div>
      </div>

      <SkeletonHandoff loading={isRefreshing} skeleton={<DashboardSkeleton />}>
        <div className="space-y-4">
          {/* Operational Overview strip */}
          <ShipmentMetricsStrip
            counts={shipmentCounts}
            activeFilter={statusFilter}
            onSelectFilter={setStatusFilter}
          />

          {/* Control Tower Primary Split: Live Fleet Map Preview + Action Required */}
          <div className="grid gap-4 xl:grid-cols-12">
            <div className="xl:col-span-7">
              <LiveFleetPreviewPanel />
            </div>
            <div className="xl:col-span-5">
              <OperationalHealthPanel
                alerts={alerts}
                referenceDate={referenceDate}
                onInspectShipment={(id) => setSelectedShipmentId(id)}
              />
            </div>
          </div>

          {/* Recent Shipments Table */}
          <RecentShipmentsTable
            shipments={periodShipments}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            onSelectShipment={(s) => setSelectedShipmentId(s.id)}
          />

          {/* Performance & Financial Overview */}
          <PerformanceFinancialRow
            counts={shipmentCounts}
            onTimeRate={onTimeRate}
            financials={financials}
          />

          {/* Fleet Availability & Recent Activity */}
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <FleetOverviewPanel fleet={fleetCounts} />
            </div>
            <div className="lg:col-span-7">
              <RecentActivityPanel events={activity} />
            </div>
          </div>
        </div>
      </SkeletonHandoff>

      {/* Modals & Drawers */}
      <CreateShipmentDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={handleCreated}
      />

      <ShipmentDetailDrawer
        shipment={selectedShipment}
        open={Boolean(selectedShipment)}
        onOpenChange={(next) => {
          if (!next) setSelectedShipmentId(null)
        }}
      />
    </div>
  )
}
