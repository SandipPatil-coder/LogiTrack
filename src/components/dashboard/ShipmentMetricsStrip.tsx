import { cn } from '@/lib/utils'
import { NumberOdometer } from '@/components/motion'
import type { ShipmentCounts, ShipmentStatus } from '@/types/logistics'

export type ShipmentFilterKey = 'all' | ShipmentStatus

interface ShipmentMetricsStripProps {
  counts: ShipmentCounts
  activeFilter: ShipmentFilterKey
  onSelectFilter: (filter: ShipmentFilterKey) => void
}

export function ShipmentMetricsStrip({
  counts,
  activeFilter,
  onSelectFilter,
}: ShipmentMetricsStripProps) {
  const items: Array<{
    key: ShipmentFilterKey
    label: string
    value: number
    accentClass?: string
    sublabel: string
  }> = [
    {
      key: 'all',
      label: 'Total Shipments',
      value: counts.total,
      sublabel: 'In selected period',
    },
    {
      key: 'pending',
      label: 'Pending',
      value: counts.pending,
      sublabel: 'Needs allocation',
    },
    {
      key: 'assigned',
      label: 'Assigned',
      value: counts.assigned,
      sublabel: 'Ready for dispatch',
    },
    {
      key: 'in_transit',
      label: 'In Transit',
      value: counts.inTransit,
      accentClass: counts.inTransit > 0 ? 'text-status-warning' : undefined,
      sublabel: 'Currently en route',
    },
    {
      key: 'delivered',
      label: 'Delivered',
      value: counts.delivered,
      accentClass: counts.delivered > 0 ? 'text-status-success' : undefined,
      sublabel: 'Completed trips',
    },
    {
      key: 'delayed',
      label: 'Delayed',
      value: counts.delayed,
      accentClass: counts.delayed > 0 ? 'text-status-danger' : undefined,
      sublabel: counts.delayed > 0 ? 'Action required' : 'None overdue',
    },
  ]

  return (
    <section
      aria-label="Shipment summary metrics"
      className="overflow-hidden rounded-lg border border-line bg-surface shadow-panel"
    >
      <div className="grid grid-cols-2 divide-x divide-y divide-line-subtle sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
        {items.map((item) => {
          const isActive = activeFilter === item.key
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectFilter(item.key)}
              aria-pressed={isActive}
              className={cn(
                'group flex flex-col items-start px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-rail',
                isActive ? 'bg-surface-subtle/90' : 'hover:bg-canvas/70'
              )}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-[11.5px] font-medium text-ink-secondary">
                  {item.label}
                </span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-brand"
                  />
                )}
              </div>
              <span
                className={cn(
                  'mt-1 text-2xl font-semibold tracking-[-0.025em] text-ink tabular-nums',
                  item.accentClass
                )}
              >
                <NumberOdometer value={item.value} />
              </span>
              <span className="mt-0.5 text-[11px] text-ink-tertiary">
                {item.sublabel}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
