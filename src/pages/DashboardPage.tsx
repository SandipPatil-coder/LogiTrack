import * as React from 'react'
import { Info, Plus, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  MagneticButton,
  ProgressButton,
  SkeletonHandoff,
  TapPillGlide,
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

  const [period, setPeriod] = React.useState<ReportingPeriod>('all')
  const [statusFilter, setStatusFilter] = React.useState<ShipmentFilterKey>('all')
  const [isRefreshing, setIsRefreshing] = React.useState(false)
  const [refreshState, setRefreshState] = React.useState<ActionState>('idle')
  const [createOpen, setCreateOpen] = React.useState(false)
  const [selectedShipmentId, setSelectedShipmentId] = React.useState<string | null>(null)
  const [toastMessage, setToastMessage] = React.useState<string | null>(null)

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
    await new Promise((resolve) => window.setTimeout(resolve, 480))
    setIsRefreshing(false)
    setRefreshState('success')
    window.setTimeout(() => setRefreshState('idle'), 1200)
  }

  const handleInspectShipmentById = (shipmentId: string) => {
    setSelectedShipmentId(shipmentId)
  }

  const handleCreated = (shipmentId: string) => {
    setToastMessage(`Created ${shipmentId} in the pending dispatch queue.`)
    window.setTimeout(() => setToastMessage(null), 4000)
  }

  return (
    <div className="space-y-4">
      {/* Transparent sample data disclosure */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface-subtle/70 px-3.5 py-2 text-xs text-ink-secondary">
        <div className="flex items-center gap-2">
          <Info className="h-3.5 w-3.5 shrink-0 text-status-info" aria-hidden="true" />
          <span>{SAMPLE_DATA_NOTICE}</span>
        </div>
        <span className="font-mono text-[11px] text-ink-tertiary tabular-nums">
          Reference date: {formatShortDate(referenceDate.toISOString())}
        </span>
      </div>

      {toastMessage && (
        <div
          role="status"
          className="rounded-md border border-status-success-border bg-status-success-bg px-3.5 py-2 text-xs font-medium text-status-success"
        >
          {toastMessage}
        </div>
      )}

      {/* A. Command Center Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[21px] font-semibold tracking-[-0.025em] text-ink">
            Operations Command Center
          </h1>
          <p className="mt-0.5 text-[13px] text-ink-secondary">
            Monitor active exceptions, shipment lifecycle status, fleet availability, and trip margins.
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
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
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
          {/* C. Shipment Metrics Strip */}
          <ShipmentMetricsStrip
            counts={shipmentCounts}
            activeFilter={statusFilter}
            onSelectFilter={setStatusFilter}
          />

          {/* B. Operational Health (prioritized above the fold) */}
          <OperationalHealthPanel
            alerts={alerts}
            referenceDate={referenceDate}
            onInspectShipment={handleInspectShipmentById}
          />

          {/* E. Recent Shipments Data Table */}
          <RecentShipmentsTable
            shipments={periodShipments}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            onSelectShipment={(s) => setSelectedShipmentId(s.id)}
          />

          {/* F & G. Shipment Performance & Financial Overview */}
          <PerformanceFinancialRow
            counts={shipmentCounts}
            onTimeRate={onTimeRate}
            financials={financials}
          />

          {/* D & H. Fleet Overview & Recent Activity */}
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
