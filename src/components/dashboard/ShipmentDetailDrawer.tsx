import * as React from 'react'
import { Link } from 'react-router-dom'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { AlertTriangle, ArrowRight, Calendar, MapPin, Package, Truck, User, X } from 'lucide-react'
import { HoldToConfirm, ProgressButton, useToast } from '@/components/motion'
import { ShipmentStatusBadge } from '@/components/shared/StatusBadges'
import { formatCurrency, formatShortDateTime } from '@/lib/utils'
import { useApp } from '@/context/app-context'
import type { Shipment } from '@/types/logistics'

interface ShipmentDetailDrawerProps {
  shipment: Shipment | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ShipmentDetailDrawer({
  shipment,
  open,
  onOpenChange,
}: ShipmentDetailDrawerProps) {
  const { vehicles, drivers, updateShipmentStatus, cancelAssignment } = useApp()
  const { toast } = useToast()
  const [notice, setNotice] = React.useState<string | null>(null)

  React.useEffect(() => {
    setNotice(null)
  }, [shipment?.id])

  if (!shipment) return null

  const vehicle = vehicles.find((v) => v.id === shipment.vehicleId)
  const driver = drivers.find((d) => d.id === shipment.driverId)

  const totalExpenses = shipment.expenses
    ? shipment.expenses.reduce((sum, exp) => sum + exp.amount, 0)
    : null
  const profit =
    shipment.tripRevenue !== null && totalExpenses !== null
      ? shipment.tripRevenue - totalExpenses
      : null

  const canCancelAssignment =
    Boolean(shipment.vehicleId || shipment.driverId) &&
    shipment.status !== 'delivered'

  const handleStatusUpdate = async (next: Shipment['status'], message: string) => {
    await new Promise((resolve) => window.setTimeout(resolve, 300))
    updateShipmentStatus(shipment.id, next)
    setNotice(message)
    toast({
      variant: 'success',
      title: `${shipment.id} updated`,
      description: message,
    })
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-[#0b111d]/40 backdrop-blur-[1px]" />
        <DialogPrimitive.Content className="fixed inset-y-0 right-0 z-50 flex w-[460px] max-w-[100vw] flex-col border-l border-line bg-surface shadow-drawer focus:outline-none">
          {/* Header */}
          <div className="flex items-start justify-between border-b border-line px-5 py-4">
            <div>
              <div className="flex items-center gap-2">
                <DialogPrimitive.Title className="font-mono text-sm font-semibold text-ink">
                  {shipment.id}
                </DialogPrimitive.Title>
                <ShipmentStatusBadge status={shipment.status} />
              </div>
              <DialogPrimitive.Description className="mt-1 text-[13px] font-medium text-ink">
                {shipment.customerName}
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close
              aria-label="Close shipment details"
              className="rounded-md p-1 text-ink-tertiary hover:bg-surface-subtle hover:text-ink"
            >
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>
          </div>

          {/* Body */}
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 scrollbar-thin">
            {notice && (
              <div className="rounded-md border border-status-success-border bg-status-success-bg px-3 py-2 text-xs font-medium text-status-success">
                {notice}
              </div>
            )}

            {shipment.delayReason && (
              <div className="flex items-start gap-2.5 rounded-md border border-status-danger-border bg-status-danger-bg px-3 py-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-status-danger" />
                <div>
                  <div className="text-xs font-semibold text-status-danger">Delay Note</div>
                  <p className="mt-0.5 text-xs leading-[18px] text-ink">{shipment.delayReason}</p>
                </div>
              </div>
            )}

            {/* Route & Schedule */}
            <section className="space-y-2.5">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-tertiary">
                Route &amp; Schedule
              </h3>
              <div className="divide-y divide-line-subtle rounded-md border border-line bg-canvas/40">
                <div className="flex items-center gap-2.5 px-3 py-2.5 text-[13px]">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-tertiary" />
                  <span className="text-ink-secondary">Route</span>
                  <span className="ml-auto font-medium text-ink">
                    {shipment.origin} → {shipment.destination}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 px-3 py-2.5 text-[13px]">
                  <Package className="h-3.5 w-3.5 shrink-0 text-ink-tertiary" />
                  <span className="text-ink-secondary">Cargo</span>
                  <span className="ml-auto text-right font-medium text-ink">
                    {shipment.cargoSummary} · <span className="tabular-nums">{shipment.weightTons} t</span>
                  </span>
                </div>
                <div className="flex items-center gap-2.5 px-3 py-2.5 text-[13px]">
                  <Calendar className="h-3.5 w-3.5 shrink-0 text-ink-tertiary" />
                  <span className="text-ink-secondary">Expected delivery</span>
                  <span className="ml-auto font-medium text-ink tabular-nums">
                    {formatShortDateTime(shipment.expectedDelivery)}
                  </span>
                </div>
                {shipment.deliveredAt && (
                  <div className="flex items-center gap-2.5 px-3 py-2.5 text-[13px]">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-status-success" />
                    <span className="text-ink-secondary">Delivered at</span>
                    <span className="ml-auto font-medium text-status-success tabular-nums">
                      {formatShortDateTime(shipment.deliveredAt)}
                    </span>
                  </div>
                )}
              </div>
            </section>

            {/* Assignment */}
            <section className="space-y-2.5">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-tertiary">
                Assigned Resources
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="rounded-md border border-line bg-surface p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-tertiary">
                    <Truck className="h-3.5 w-3.5" />
                    Vehicle
                  </div>
                  {vehicle ? (
                    <div className="mt-1.5">
                      <div className="font-mono text-xs font-semibold text-ink">
                        {vehicle.registrationNumber}
                      </div>
                      <div className="text-[11.5px] text-ink-secondary">
                        {vehicle.type} ({vehicle.capacityTons} t)
                      </div>
                    </div>
                  ) : (
                    <div className="mt-1.5 text-xs font-medium text-status-warning">
                      Unassigned
                    </div>
                  )}
                </div>

                <div className="rounded-md border border-line bg-surface p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-tertiary">
                    <User className="h-3.5 w-3.5" />
                    Driver
                  </div>
                  {driver ? (
                    <div className="mt-1.5">
                      <div className="text-xs font-semibold text-ink">{driver.fullName}</div>
                      <div className="text-[11.5px] text-ink-secondary">{driver.phone}</div>
                    </div>
                  ) : (
                    <div className="mt-1.5 text-xs font-medium text-status-warning">
                      Unassigned
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Financials */}
            <section className="space-y-2.5">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-tertiary">
                Trip Financials
              </h3>
              <div className="rounded-md border border-line bg-surface p-3.5 space-y-2 text-[13px]">
                <div className="flex items-center justify-between">
                  <span className="text-ink-secondary">Trip revenue</span>
                  <span className="font-medium text-ink tabular-nums">
                    {shipment.tripRevenue !== null
                      ? formatCurrency(shipment.tripRevenue)
                      : 'Not billed yet'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-secondary">Recorded expenses</span>
                  <span className="font-medium text-ink tabular-nums">
                    {totalExpenses !== null
                      ? formatCurrency(totalExpenses)
                      : 'No expense log submitted'}
                  </span>
                </div>
                <div className="border-t border-line-subtle pt-2 flex items-center justify-between">
                  <span className="font-medium text-ink">Trip margin</span>
                  {profit !== null ? (
                    <span
                      className={
                        profit >= 0
                          ? 'font-semibold text-status-success tabular-nums'
                          : 'font-semibold text-status-danger tabular-nums'
                      }
                    >
                      {formatCurrency(profit)}
                    </span>
                  ) : (
                    <span className="text-xs text-ink-tertiary">
                      Unavailable (incomplete records)
                    </span>
                  )}
                </div>
              </div>
            </section>

            <p className="text-[11px] leading-4 text-ink-tertiary">
              Note: Status updates are recorded in the workspace timeline. Location verification requires an active GPS device integration.
            </p>
          </div>

          {/* Footer actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-canvas px-5 py-3">
            <div>
              {canCancelAssignment && (
                <HoldToConfirm
                  label="Cancel assignment"
                  holdingLabel="Hold to unassign…"
                  completedLabel="Unassigned"
                  onConfirm={() => {
                    cancelAssignment(shipment.id)
                    setNotice('Assignment cancelled; vehicle and driver released.')
                    toast({
                      variant: 'warning',
                      title: `Assignment cancelled on ${shipment.id}`,
                      description: 'Vehicle and driver released back to available pool.',
                    })
                  }}
                />
              )}
            </div>

            <div className="flex items-center gap-2">
              <Link
                to={`/shipments/${encodeURIComponent(shipment.id)}`}
                onClick={() => onOpenChange(false)}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-line bg-surface px-2.5 text-xs font-medium text-ink shadow-sm hover:bg-surface-subtle"
              >
                Full details
                <ArrowRight className="h-3 w-3 text-ink-tertiary" />
              </Link>
              {shipment.status === 'assigned' && (
                <ProgressButton
                  variant="secondary"
                  loadingLabel="Updating…"
                  successLabel="In transit"
                  onClick={() => handleStatusUpdate('in_transit', 'Shipment marked In Transit.')}
                >
                  Mark In Transit
                </ProgressButton>
              )}
              {(shipment.status === 'in_transit' || shipment.status === 'delayed') && (
                <ProgressButton
                  loadingLabel="Completing…"
                  successLabel="Delivered"
                  onClick={() => handleStatusUpdate('delivered', 'Shipment marked Delivered.')}
                >
                  Mark Delivered
                </ProgressButton>
              )}
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
