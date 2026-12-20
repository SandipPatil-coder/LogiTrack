import {
  Activity,
  AlertTriangle,
  PackagePlus,
  ReceiptIndianRupee,
  Truck,
  Wrench,
} from 'lucide-react'
import { Panel, PanelHeader, PanelTitle } from '@/components/ui/card'
import { formatShortDateTime } from '@/lib/utils'
import type { ActivityEvent } from '@/types/logistics'

const EVENT_ICON_MAP = {
  shipment_created: { icon: PackagePlus, className: 'text-ink-secondary bg-surface-subtle border-line' },
  vehicle_assigned: { icon: Truck, className: 'text-status-info bg-status-info-bg border-status-info-border' },
  status_changed: { icon: AlertTriangle, className: 'text-status-warning bg-status-warning-bg border-status-warning-border' },
  expense_recorded: { icon: ReceiptIndianRupee, className: 'text-status-success bg-status-success-bg border-status-success-border' },
  maintenance_updated: { icon: Wrench, className: 'text-status-neutral bg-status-neutral-bg border-status-neutral-border' },
}

export function RecentActivityPanel({ events }: { events: ActivityEvent[] }) {
  return (
    <Panel className="flex h-full flex-col">
      <PanelHeader className="py-2.5">
        <div className="flex items-center gap-1.5">
          <Activity className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
          <PanelTitle>Recent Activity</PanelTitle>
        </div>
        <span className="text-[11px] text-ink-tertiary tabular-nums">
          Latest {events.length} events
        </span>
      </PanelHeader>

      <div className="flex-1 divide-y divide-line-subtle overflow-y-auto scrollbar-thin">
        {events.slice(0, 6).map((evt) => {
          const meta = EVENT_ICON_MAP[evt.type]
          const Icon = meta.icon
          return (
            <div key={evt.id} className="flex items-start gap-3 px-4 py-2.5">
              <div
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border ${meta.className}`}
                aria-hidden="true"
              >
                <Icon className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs leading-[18px] text-ink">{evt.summary}</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-tertiary">
                  <span className="font-mono font-medium text-ink-secondary">{evt.recordId}</span>
                  <span>·</span>
                  <span>
                    {evt.actor} ({evt.actorRole})
                  </span>
                  <span>·</span>
                  <span className="tabular-nums">{formatShortDateTime(evt.timestamp)}</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </Panel>
  )
}
