import { AlertCircle, BarChart3, ReceiptIndianRupee } from 'lucide-react'
import { Panel, PanelContent, PanelHeader, PanelTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/utils'
import type { FinancialSummary, ShipmentCounts } from '@/types/logistics'

interface PerformanceFinancialRowProps {
  counts: ShipmentCounts
  onTimeRate: { onTime: number; late: number; percent: number | null }
  financials: FinancialSummary
}

export function PerformanceFinancialRow({
  counts,
  onTimeRate,
  financials,
}: PerformanceFinancialRowProps) {
  const totalForBars = Math.max(counts.total, 1)
  const statusBars = [
    { label: 'Delivered', value: counts.delivered, colorClass: 'bg-status-success' },
    { label: 'In Transit', value: counts.inTransit, colorClass: 'bg-status-warning' },
    { label: 'Assigned', value: counts.assigned, colorClass: 'bg-[#263449]' },
    { label: 'Pending', value: counts.pending, colorClass: 'bg-[#94a3b8]' },
    { label: 'Delayed', value: counts.delayed, colorClass: 'bg-status-danger' },
  ]

  const maxExpense = Math.max(
    ...financials.expenseBreakdown.map((e) => e.amount),
    1
  )

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* Shipment Performance */}
      <Panel className="flex flex-col">
        <PanelHeader className="py-2.5">
          <div className="flex items-center gap-1.5">
            <BarChart3 className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
            <PanelTitle>Shipment Performance</PanelTitle>
          </div>
          <span className="text-[11px] text-ink-tertiary">
            Derived strictly from period records
          </span>
        </PanelHeader>

        <PanelContent className="flex flex-1 flex-col justify-between space-y-4">
          {/* On-time delivery summary */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line-subtle bg-canvas/50 px-3.5 py-2.5">
            <div>
              <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-ink-tertiary">
                On-Time Delivery Rate
              </div>
              {onTimeRate.percent !== null ? (
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="text-xl font-semibold text-ink tabular-nums">
                    {onTimeRate.percent}%
                  </span>
                  <span className="text-xs text-ink-secondary tabular-nums">
                    {onTimeRate.onTime} on time · {onTimeRate.late} late ({onTimeRate.onTime + onTimeRate.late} delivered)
                  </span>
                </div>
              ) : (
                <div className="mt-0.5 text-xs text-ink-secondary">
                  Unavailable — no delivered shipments in the selected period.
                </div>
              )}
            </div>

            {onTimeRate.percent !== null && (
              <div
                className="flex h-2 w-28 overflow-hidden rounded-sm bg-surface-subtle"
                role="img"
                aria-label={`${onTimeRate.onTime} delivered on time, ${onTimeRate.late} delivered late`}
              >
                <div
                  className="bg-status-success"
                  style={{ width: `${onTimeRate.percent}%` }}
                />
                <div
                  className="bg-status-danger"
                  style={{ width: `${100 - onTimeRate.percent}%` }}
                />
              </div>
            )}
          </div>

          {/* Status distribution */}
          <div className="space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-ink-tertiary">
              Status Distribution
            </div>
            {counts.total === 0 ? (
              <p className="text-xs text-ink-secondary">
                No shipments recorded in the selected date range.
              </p>
            ) : (
              <div className="space-y-2">
                {statusBars.map((bar) => (
                  <div key={bar.label} className="grid grid-cols-[84px_1fr_36px] items-center gap-2.5 text-xs">
                    <span className="text-ink-secondary">{bar.label}</span>
                    <div className="h-2 overflow-hidden rounded-sm bg-surface-subtle">
                      <div
                        className={`h-full rounded-sm transition-all duration-300 ${bar.colorClass}`}
                        style={{ width: `${(bar.value / totalForBars) * 100}%` }}
                      />
                    </div>
                    <span className="text-right font-medium text-ink tabular-nums">
                      {bar.value}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </PanelContent>
      </Panel>

      {/* Financial Overview */}
      <Panel className="flex flex-col">
        <PanelHeader className="py-2.5">
          <div className="flex items-center gap-1.5">
            <ReceiptIndianRupee className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
            <PanelTitle>Financial Overview</PanelTitle>
          </div>
          {financials.dataState === 'complete' ? (
            <Badge variant="success">Complete records</Badge>
          ) : financials.dataState === 'partial' ? (
            <Badge variant="warning">Partial data</Badge>
          ) : (
            <Badge variant="neutral">Unavailable</Badge>
          )}
        </PanelHeader>

        <PanelContent className="flex flex-1 flex-col justify-between space-y-4">
          {financials.dataState === 'partial' && (
            <div className="flex items-start gap-2 rounded-md border border-status-warning-border bg-status-warning-bg px-3 py-2 text-[11.5px] leading-4 text-ink">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-warning" aria-hidden="true" />
              <span>
                Margin is calculated strictly from{' '}
                <strong className="tabular-nums">
                  {financials.shipmentsWithCompleteFinancials} of {financials.totalShipments}
                </strong>{' '}
                trips with both billing and expense logs ({financials.shipmentsMissingRevenue} missing revenue,{' '}
                {financials.shipmentsMissingExpenses} missing expenses).
              </span>
            </div>
          )}

          {financials.dataState === 'unavailable' ? (
            <div className="rounded-md border border-line-subtle bg-canvas/50 px-4 py-6 text-center">
              <div className="text-[13px] font-medium text-ink">
                Financial metrics unavailable
              </div>
              <p className="mt-1 text-xs text-ink-secondary">
                No shipments in this period have paired revenue and expense records yet. Missing values are never shown as zero.
              </p>
            </div>
          ) : (
            <>
              <dl className="grid grid-cols-3 divide-x divide-line-subtle rounded-md border border-line-subtle bg-canvas/50">
                <div className="px-3 py-2.5">
                  <dt className="text-[11px] text-ink-secondary">Trip Revenue</dt>
                  <dd className="mt-0.5 text-[15px] font-semibold text-ink tabular-nums">
                    {financials.recordedRevenue !== null
                      ? formatCurrency(financials.recordedRevenue)
                      : 'Unavailable'}
                  </dd>
                </div>
                <div className="px-3 py-2.5">
                  <dt className="text-[11px] text-ink-secondary">Trip Expenses</dt>
                  <dd className="mt-0.5 text-[15px] font-semibold text-ink tabular-nums">
                    {financials.recordedExpenses !== null
                      ? formatCurrency(financials.recordedExpenses)
                      : 'Unavailable'}
                  </dd>
                </div>
                <div className="px-3 py-2.5">
                  <dt className="text-[11px] text-ink-secondary">Profitability</dt>
                  <dd
                    className={
                      financials.profitability === null
                        ? 'mt-0.5 text-xs font-medium text-ink-tertiary'
                        : financials.profitability >= 0
                          ? 'mt-0.5 text-[15px] font-semibold text-status-success tabular-nums'
                          : 'mt-0.5 text-[15px] font-semibold text-status-danger tabular-nums'
                    }
                  >
                    {financials.profitability !== null ? (
                      <>
                        {formatCurrency(financials.profitability)}
                        {financials.marginPercent !== null && (
                          <span className="ml-1 text-[11px] font-normal text-ink-secondary">
                            ({financials.marginPercent}%)
                          </span>
                        )}
                      </>
                    ) : (
                      'Unavailable'
                    )}
                  </dd>
                </div>
              </dl>

              {/* Expense Breakdown */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-ink-tertiary">
                  Recorded Expense Breakdown
                </div>
                {financials.expenseBreakdown.length === 0 ? (
                  <p className="text-xs text-ink-secondary">No expense entries recorded.</p>
                ) : (
                  <div className="space-y-1.5">
                    {financials.expenseBreakdown.map((item) => (
                      <div
                        key={item.category}
                        className="grid grid-cols-[120px_1fr_80px] items-center gap-2.5 text-xs"
                      >
                        <span className="truncate text-ink-secondary">{item.label}</span>
                        <div className="h-2 overflow-hidden rounded-sm bg-surface-subtle">
                          <div
                            className="h-full rounded-sm bg-[#263449]/80"
                            style={{ width: `${(item.amount / maxExpense) * 100}%` }}
                          />
                        </div>
                        <span className="text-right font-medium text-ink tabular-nums">
                          {formatCurrency(item.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </PanelContent>
      </Panel>
    </div>
  )
}
