import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, CheckCircle2, ShieldAlert } from 'lucide-react'
import { Panel, PanelHeader, PanelTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { EASE_ENTERPRISE, TapPillGlide } from '@/components/motion'
import { AlertSeverityBadge } from '@/components/shared/StatusBadges'
import { formatRelativeDays, formatShortDate } from '@/lib/utils'
import type { AlertCategory, OperationalAlert } from '@/types/logistics'

type FilterCategory = 'all' | AlertCategory

interface OperationalHealthPanelProps {
  alerts: OperationalAlert[]
  referenceDate: Date
  onInspectShipment: (shipmentId: string) => void
}

export function OperationalHealthPanel({
  alerts,
  referenceDate,
  onInspectShipment,
}: OperationalHealthPanelProps) {
  const navigate = useNavigate()
  const prefersReducedMotion = useReducedMotion()
  const [category, setCategory] = React.useState<FilterCategory>('all')

  const counts = React.useMemo(() => {
    const map: Record<FilterCategory, number> = {
      all: alerts.length,
      shipment: 0,
      vehicle: 0,
      compliance: 0,
      driver: 0,
    }
    for (const a of alerts) {
      map[a.category] += 1
    }
    return map
  }, [alerts])

  const filtered = React.useMemo(
    () => (category === 'all' ? alerts : alerts.filter((a) => a.category === category)),
    [alerts, category]
  )

  const criticalCount = alerts.filter((a) => a.severity === 'critical').length
  const warningCount = alerts.filter((a) => a.severity === 'warning').length

  const handleAction = (alert: OperationalAlert) => {
    if (alert.recordType === 'shipment' && alert.actionPath.startsWith('/shipments')) {
      onInspectShipment(alert.recordId)
      return
    }
    navigate(alert.actionPath)
  }

  return (
    <Panel className="flex h-full flex-col">
      <PanelHeader className="py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <ShieldAlert
              className={
                criticalCount > 0
                  ? 'h-4 w-4 text-status-danger'
                  : warningCount > 0
                    ? 'h-4 w-4 text-status-warning'
                    : 'h-4 w-4 text-status-success'
              }
              aria-hidden="true"
            />
            <PanelTitle>Action Required</PanelTitle>
          </div>

          <div className="flex items-center gap-1.5">
            {criticalCount > 0 && (
              <Badge variant="danger">{criticalCount} critical</Badge>
            )}
            {warningCount > 0 && (
              <Badge variant="warning">{warningCount} warning</Badge>
            )}
            {criticalCount === 0 && warningCount === 0 && (
              <Badge variant="success">All clear</Badge>
            )}
          </div>
        </div>

        <TapPillGlide
          ariaLabel="Filter operational alerts"
          layoutId="health-filter-pill"
          value={category}
          onChange={setCategory}
          options={[
            { value: 'all', label: 'All', count: counts.all },
            { value: 'shipment', label: 'Shipments', count: counts.shipment },
            { value: 'vehicle', label: 'Fleet', count: counts.vehicle },
            { value: 'compliance', label: 'Compliance', count: counts.compliance },
            { value: 'driver', label: 'Drivers', count: counts.driver },
          ]}
        />
      </PanelHeader>

      {filtered.length === 0 ? (
        <div className="flex items-center gap-2.5 px-4 py-6 text-[13px] text-ink-secondary">
          <CheckCircle2 className="h-4 w-4 text-status-success" aria-hidden="true" />
          No operational exceptions detected in this category.
        </div>
      ) : (
        <div className="divide-y divide-line-subtle flex-1 max-h-[360px] overflow-y-auto overflow-x-hidden scrollbar-thin">
          <AnimatePresence initial={false}>
            {filtered.map((alert) => {
              const relative = formatRelativeDays(alert.dateLabel, referenceDate)
              return (
                <motion.div
                  key={alert.id}
                  layout={!prefersReducedMotion}
                  initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                  transition={{ duration: 0.22, ease: EASE_ENTERPRISE }}
                  className="overflow-hidden"
                >
                  <div className="flex flex-col gap-2 px-4 py-2.5 transition-colors hover:bg-canvas/70 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <AlertSeverityBadge severity={alert.severity} />
                        <span className="font-mono text-[11.5px] font-semibold text-ink">
                          {alert.recordId}
                        </span>
                        <span className="text-[12.5px] font-medium text-ink">
                          {alert.title}
                        </span>
                      </div>
                      <p className="text-xs leading-[18px] text-ink-secondary">
                        {alert.reason}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                      <div className="text-left sm:text-right">
                        <div className="text-[11.5px] font-medium text-ink tabular-nums">
                          {formatShortDate(alert.dateLabel)}
                        </div>
                        <div
                          className={
                            alert.severity === 'critical'
                              ? 'text-[11px] font-medium text-status-danger'
                              : 'text-[11px] text-ink-tertiary'
                          }
                        >
                          {relative}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAction(alert)}
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-line bg-surface px-2.5 text-xs font-medium text-ink shadow-sm transition-colors hover:bg-surface-subtle hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-rail/50 whitespace-nowrap"
                      >
                        <span>{alert.actionLabel}</span>
                        <ArrowRight className="h-3 w-3 text-ink-tertiary" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}
    </Panel>
  )
}
