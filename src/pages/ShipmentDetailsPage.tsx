import * as React from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import L from 'leaflet'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  MapPin,
  Package,
  ReceiptIndianRupee,
  Route as RouteIcon,
  Truck,
  User,
} from 'lucide-react'
import { Panel, PanelContent, PanelHeader, PanelTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { HoldToConfirm, ProgressButton, useToast } from '@/components/motion'
import { ShipmentStatusBadge } from '@/components/shared/StatusBadges'
import {
  buildInitialTimeline,
  getAllowedNextStatuses,
  getLifecycleStageIndex,
  getStatusLabel,
  SHIPMENT_LIFECYCLE_STAGES,
} from '@/lib/shipments'
import { createEndpointDivIcon } from '@/components/map/map-helpers'
import { formatCurrency, formatShortDate, formatShortDateTime } from '@/lib/utils'
import { useApp } from '@/context/app-context'
import type { ShipmentStatus } from '@/types/logistics'

function ShipmentRoutePreviewMap({
  originCoords,
  destinationCoords,
  originLabel,
  destinationLabel,
}: {
  originCoords: [number, number]
  destinationCoords: [number, number]
  originLabel: string
  destinationLabel: string
}) {
  const ref = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (!ref.current) return
    const map = L.map(ref.current, {
      zoomControl: true,
      scrollWheelZoom: false,
      attributionControl: true,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map)

    L.polyline([originCoords, destinationCoords], {
      color: '#2d6f4e',
      weight: 3,
      dashArray: '6 6',
      opacity: 0.85,
    }).addTo(map)

    L.marker(originCoords, { icon: createEndpointDivIcon('origin') })
      .bindTooltip(`Pickup: ${originLabel}`)
      .addTo(map)
    L.marker(destinationCoords, { icon: createEndpointDivIcon('destination') })
      .bindTooltip(`Destination: ${destinationLabel}`)
      .addTo(map)

    map.fitBounds(L.latLngBounds([originCoords, destinationCoords]), {
      padding: [42, 42],
      maxZoom: 8,
    })

    return () => {
      map.remove()
    }
  }, [originCoords, destinationCoords, originLabel, destinationLabel])

  return (
    <div
      ref={ref}
      className="logitrack-map h-[220px] w-full rounded-b-lg"
      aria-label={`Planned corridor map from ${originLabel} to ${destinationLabel}`}
    />
  )
}

export function ShipmentDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const {
    shipments,
    trips,
    tripShipmentLinks,
    vehicles,
    drivers,
    updateShipmentStatus,
    cancelAssignment,
  } = useApp()
  const { toast } = useToast()

  const shipment = React.useMemo(
    () => shipments.find((s) => s.id === id),
    [shipments, id]
  )

  const [selectedNextStatus, setSelectedNextStatus] = React.useState<ShipmentStatus | ''>('')
  const [transitionNote, setTransitionNote] = React.useState('')

  React.useEffect(() => {
    setSelectedNextStatus('')
    setTransitionNote('')
  }, [shipment?.id, shipment?.status])

  if (!shipment) {
    return (
      <div className="space-y-4">
        <Panel>
          <PanelContent className="py-12 text-center">
            <div className="text-base font-semibold text-ink">Shipment not found</div>
            <p className="mt-1 text-xs text-ink-secondary">
              No shipment record matches <span className="font-mono">{id}</span> in the active workspace.
            </p>
            <Button asChild className="mt-4" size="sm">
              <Link to="/shipments">Back to Shipments</Link>
            </Button>
          </PanelContent>
        </Panel>
      </div>
    )
  }

  const allowedNext = getAllowedNextStatuses(shipment.status)
  const timeline = buildInitialTimeline(shipment)
  const stageIdx = getLifecycleStageIndex(shipment.status)

  const linkedTripRecords = tripShipmentLinks
    .filter((link) => link.shipmentId === shipment.id)
    .map((link) => ({
      link,
      trip: trips.find((t) => t.id === link.tripId) ?? null,
    }))
    .filter((item): item is { link: typeof item.link; trip: NonNullable<typeof item.trip> } =>
      Boolean(item.trip)
    )

  const vehicle = shipment.vehicleId ? vehicles.find((v) => v.id === shipment.vehicleId) : null
  const driver = shipment.driverId ? drivers.find((d) => d.id === shipment.driverId) : null

  const totalExpenses = shipment.expenses
    ? shipment.expenses.reduce((sum, exp) => sum + exp.amount, 0)
    : null
  const profit =
    shipment.tripRevenue !== null && totalExpenses !== null
      ? shipment.tripRevenue - totalExpenses
      : null

  const handleTransition = async () => {
    if (!selectedNextStatus) return
    if ((selectedNextStatus === 'delayed' || selectedNextStatus === 'cancelled') && !transitionNote.trim()) {
      toast({
        variant: 'error',
        title: 'Reason required',
        description: `Please provide a reason before marking this shipment ${getStatusLabel(selectedNextStatus)}.`,
      })
      return
    }
    await new Promise((r) => window.setTimeout(r, 280))
    const res = updateShipmentStatus(shipment.id, selectedNextStatus, transitionNote)
    if (res.ok) {
      toast({
        variant: 'success',
        title: `${shipment.id} updated`,
        description: `Moved to ${getStatusLabel(selectedNextStatus)}.`,
      })
      setSelectedNextStatus('')
      setTransitionNote('')
    } else {
      toast({ variant: 'error', title: 'Transition blocked', description: res.error })
    }
  }

  return (
    <div className="space-y-4 pb-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            to="/shipments"
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Shipments
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-mono text-[20px] font-semibold tracking-[-0.02em] text-ink">
              {shipment.id}
            </h1>
            <ShipmentStatusBadge status={shipment.status} />
            {shipment.priority && shipment.priority !== 'standard' && (
              <Badge variant="warning">{shipment.priority.toUpperCase()}</Badge>
            )}
          </div>
          <p className="mt-0.5 text-[13px] text-ink-secondary">
            {shipment.customerName.replace(' (Sample)', '')}
            {shipment.lrNumber ? ` · LR: ${shipment.lrNumber}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {vehicle && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate(`/live-map?vehicle=${encodeURIComponent(vehicle.registrationNumber)}`)}
            >
              <MapPin className="h-3.5 w-3.5" />
              View on Map
            </Button>
          )}
          {vehicle && shipment.status !== 'delivered' && shipment.status !== 'cancelled' && (
            <HoldToConfirm
              label="Cancel assignment"
              holdingLabel="Keep holding…"
              completedLabel="Unassigned"
              onConfirm={() => {
                cancelAssignment(shipment.id)
                toast({
                  variant: 'warning',
                  title: 'Assignment cancelled',
                  description: `${shipment.id} returned to Pending Allocation.`,
                })
              }}
            />
          )}
        </div>
      </div>

      {/* Horizontal Lifecycle Progress Tracker */}
      <Panel>
        <PanelContent className="overflow-x-auto py-4 scrollbar-thin">
          <div className="flex min-w-[640px] items-center justify-between gap-2">
            {SHIPMENT_LIFECYCLE_STAGES.map((stage, idx) => {
              const completed = stageIdx > idx
              const current = stageIdx === idx
              return (
                <div key={stage.key} className="flex flex-1 items-center gap-2">
                  <div className="flex flex-col items-center gap-1.5 text-center">
                    <div
                      className={
                        completed
                          ? 'flex h-6 w-6 items-center justify-center rounded-full bg-brand text-brand-foreground'
                          : current
                            ? 'flex h-6 w-6 items-center justify-center rounded-full border-2 border-accent-rail bg-surface text-accent-rail'
                            : 'flex h-6 w-6 items-center justify-center rounded-full border border-line-strong bg-canvas text-ink-tertiary'
                      }
                    >
                      {completed ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <span className="text-[10px] font-semibold tabular-nums">{idx + 1}</span>
                      )}
                    </div>
                    <span
                      className={
                        current
                          ? 'text-[11px] font-semibold text-ink whitespace-nowrap'
                          : completed
                            ? 'text-[11px] font-medium text-ink-secondary whitespace-nowrap'
                            : 'text-[11px] text-ink-tertiary whitespace-nowrap'
                      }
                    >
                      {stage.label}
                    </span>
                  </div>
                  {idx < SHIPMENT_LIFECYCLE_STAGES.length - 1 && (
                    <div
                      className={
                        completed
                          ? 'mb-5 h-[2px] flex-1 bg-brand'
                          : 'mb-5 h-[2px] flex-1 bg-line'
                      }
                    />
                  )}
                </div>
              )
            })}
          </div>
        </PanelContent>
      </Panel>

      {shipment.delayReason && (
        <div className="flex items-start gap-2.5 rounded-md border border-status-danger-border bg-status-danger-bg px-4 py-3 text-xs text-ink">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-status-danger" />
          <div>
            <div className="font-semibold text-status-danger">Delay Note</div>
            <div className="mt-0.5">{shipment.delayReason}</div>
          </div>
        </div>
      )}

      {/* Main Detail Grid */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left 7 columns */}
        <div className="space-y-4 lg:col-span-7">
          {/* Pickup & Delivery */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Panel>
              <PanelHeader className="py-2.5">
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-status-success" />
                  <PanelTitle>Pickup</PanelTitle>
                </div>
              </PanelHeader>
              <PanelContent className="space-y-1.5 text-[12.5px]">
                <div className="font-semibold text-ink">{shipment.origin}</div>
                {shipment.pickupAddress && (
                  <div className="text-ink-secondary">{shipment.pickupAddress}</div>
                )}
                {shipment.pickupContactPerson && (
                  <div className="text-xs text-ink-secondary">
                    {shipment.pickupContactPerson}
                    {shipment.pickupPhone ? ` · ${shipment.pickupPhone}` : ''}
                  </div>
                )}
                <div className="pt-1 text-[11px] text-ink-tertiary tabular-nums">
                  Booked: {formatShortDate(shipment.bookingDate ?? shipment.createdAt)}
                </div>
              </PanelContent>
            </Panel>

            <Panel>
              <PanelHeader className="py-2.5">
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-ink" />
                  <PanelTitle>Delivery</PanelTitle>
                </div>
              </PanelHeader>
              <PanelContent className="space-y-1.5 text-[12.5px]">
                <div className="font-semibold text-ink">{shipment.destination}</div>
                {shipment.deliveryAddress && (
                  <div className="text-ink-secondary">{shipment.deliveryAddress}</div>
                )}
                {shipment.deliveryContactPerson && (
                  <div className="text-xs text-ink-secondary">
                    {shipment.deliveryContactPerson}
                    {shipment.deliveryPhone ? ` · ${shipment.deliveryPhone}` : ''}
                  </div>
                )}
                <div className="pt-1 flex items-center gap-1 text-[11px] text-ink-tertiary tabular-nums">
                  <Calendar className="h-3 w-3" />
                  Expected: {formatShortDateTime(shipment.expectedDelivery)}
                </div>
              </PanelContent>
            </Panel>
          </div>

          {/* Goods & Customer Details */}
          <Panel>
            <PanelHeader className="py-2.5">
              <div className="flex items-center gap-1.5">
                <Package className="h-4 w-4 text-ink-secondary" />
                <PanelTitle>Goods &amp; Customer Details</PanelTitle>
              </div>
            </PanelHeader>
            <PanelContent>
              <dl className="grid grid-cols-1 gap-x-6 gap-y-2.5 text-[12.5px] sm:grid-cols-2">
                <div>
                  <dt className="text-[11px] text-ink-tertiary">Cargo Description</dt>
                  <dd className="font-medium text-ink">{shipment.cargoSummary}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-ink-tertiary">Load Weight / Quantity</dt>
                  <dd className="font-medium text-ink tabular-nums">
                    {shipment.weightTons} {shipment.weightUnit ?? 'tons'}
                    {shipment.quantity ? ` (${shipment.quantity} units)` : ''}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-ink-tertiary">Customer Contact</dt>
                  <dd className="font-medium text-ink">
                    {shipment.customerContactPerson ?? 'Not specified'}
                    {shipment.customerPhone ? ` · ${shipment.customerPhone}` : ''}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-ink-tertiary">Special Handling</dt>
                  <dd className="font-medium text-ink">
                    {shipment.specialHandling ?? 'Standard handling'}
                  </dd>
                </div>
              </dl>
            </PanelContent>
          </Panel>

          {/* Optional Route Corridor Preview */}
          {shipment.originCoords && shipment.destinationCoords && (
            <Panel className="overflow-hidden">
              <PanelHeader className="py-2.5">
                <div className="flex items-center gap-1.5">
                  <RouteIcon className="h-4 w-4 text-accent-rail" />
                  <PanelTitle>Planned Route Preview</PanelTitle>
                </div>
                <span className="text-[11px] text-ink-tertiary">
                  Hub-to-hub corridor (unverified GPS)
                </span>
              </PanelHeader>
              <ShipmentRoutePreviewMap
                originCoords={shipment.originCoords}
                destinationCoords={shipment.destinationCoords}
                originLabel={shipment.origin}
                destinationLabel={shipment.destination}
              />
            </Panel>
          )}

          {/* Related Expenses & Financials */}
          <Panel>
            <PanelHeader className="py-2.5">
              <div className="flex items-center gap-1.5">
                <ReceiptIndianRupee className="h-4 w-4 text-ink-secondary" />
                <PanelTitle>Financials &amp; Related Expenses</PanelTitle>
              </div>
              <Badge variant="neutral">
                {(shipment.paymentStatus ?? 'not_billed').replace('_', ' ')}
              </Badge>
            </PanelHeader>
            <PanelContent className="space-y-3">
              <dl className="grid grid-cols-3 divide-x divide-line-subtle rounded-md border border-line-subtle bg-canvas/50">
                <div className="px-3 py-2">
                  <dt className="text-[11px] text-ink-secondary">Freight Revenue</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-ink tabular-nums">
                    {shipment.tripRevenue !== null
                      ? formatCurrency(shipment.tripRevenue)
                      : 'Unbilled'}
                  </dd>
                </div>
                <div className="px-3 py-2">
                  <dt className="text-[11px] text-ink-secondary">Recorded Expenses</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-ink tabular-nums">
                    {totalExpenses !== null ? formatCurrency(totalExpenses) : 'Unavailable'}
                  </dd>
                </div>
                <div className="px-3 py-2">
                  <dt className="text-[11px] text-ink-secondary">Margin</dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular-nums text-ink">
                    {profit !== null ? (
                      <span className={profit >= 0 ? 'text-status-success' : 'text-status-danger'}>
                        {formatCurrency(profit)}
                      </span>
                    ) : (
                      <span className="text-xs font-normal text-ink-tertiary">Incomplete</span>
                    )}
                  </dd>
                </div>
              </dl>

              {shipment.expenses && shipment.expenses.length > 0 && (
                <div className="divide-y divide-line-subtle rounded-md border border-line-subtle">
                  {shipment.expenses.map((exp) => (
                    <div
                      key={exp.id}
                      className="flex items-center justify-between px-3 py-2 text-xs"
                    >
                      <span className="capitalize text-ink-secondary">
                        {exp.category.replace('_', ' ')}
                      </span>
                      <span className="font-medium text-ink tabular-nums">
                        {formatCurrency(exp.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </PanelContent>
          </Panel>
        </div>

        {/* Right 5 columns */}
        <div className="space-y-4 lg:col-span-5">
          {/* Assigned Trip(s), Vehicle & Driver */}
          <Panel>
            <PanelHeader className="py-2.5">
              <PanelTitle>Assigned Trip &amp; Resources</PanelTitle>
              <span className="text-[11px] text-ink-tertiary tabular-nums">
                {linkedTripRecords.length} trip leg(s)
              </span>
            </PanelHeader>
            <PanelContent className="space-y-3">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="rounded-md border border-line bg-canvas/40 p-3">
                  <div className="flex items-center gap-1 text-[11px] text-ink-tertiary">
                    <Truck className="h-3.5 w-3.5" />
                    Vehicle
                  </div>
                  {vehicle ? (
                    <Link
                      to={`/vehicles?search=${encodeURIComponent(vehicle.registrationNumber)}`}
                      className="mt-1 inline-flex items-center gap-1 font-mono text-xs font-semibold text-ink hover:underline"
                    >
                      {vehicle.registrationNumber}
                      <ArrowRight className="h-3 w-3 text-ink-tertiary" />
                    </Link>
                  ) : (
                    <div className="mt-1 text-xs font-medium text-status-warning">Unassigned</div>
                  )}
                </div>

                <div className="rounded-md border border-line bg-canvas/40 p-3">
                  <div className="flex items-center gap-1 text-[11px] text-ink-tertiary">
                    <User className="h-3.5 w-3.5" />
                    Driver
                  </div>
                  {driver ? (
                    <Link
                      to={`/drivers?search=${encodeURIComponent(driver.fullName)}`}
                      className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-ink hover:underline"
                    >
                      {driver.fullName}
                      <ArrowRight className="h-3 w-3 text-ink-tertiary" />
                    </Link>
                  ) : (
                    <div className="mt-1 text-xs font-medium text-status-warning">Unassigned</div>
                  )}
                </div>
              </div>

              {linkedTripRecords.length > 0 ? (
                <div className="space-y-1.5">
                  {linkedTripRecords.map(({ trip, link }) => (
                    <div
                      key={link.id}
                      className="flex items-center justify-between rounded-md border border-line-subtle bg-surface px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-mono font-semibold text-ink">{trip.tripCode}</div>
                        <div className="text-[11px] text-ink-secondary">
                          Leg #{link.legOrder} · {trip.origin} → {trip.destination}
                        </div>
                      </div>
                      <Badge variant="info">{trip.status.replace('_', ' ')}</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-ink-secondary">
                  No trips linked yet. Multiple shipments can be grouped onto one trip or split across multiple legs.
                </p>
              )}
            </PanelContent>
          </Panel>

          {/* Validated Status Update */}
          {allowedNext.length > 0 && (
            <Panel>
              <PanelHeader className="py-2.5">
                <PanelTitle>Update Status</PanelTitle>
              </PanelHeader>
              <PanelContent className="space-y-3">
                <div>
                  <label htmlFor="next-status" className="mb-1 block text-xs font-medium text-ink">
                    Next Valid Stage
                  </label>
                  <select
                    id="next-status"
                    value={selectedNextStatus}
                    onChange={(e) => setSelectedNextStatus(e.target.value as ShipmentStatus | '')}
                    className="flex h-8 w-full rounded-md border border-line bg-input px-2.5 text-[13px] text-ink shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-rail/40"
                  >
                    <option value="">Select next status…</option>
                    {allowedNext.map((st) => (
                      <option key={st} value={st}>
                        {getStatusLabel(st)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="transition-note" className="mb-1 block text-xs font-medium text-ink">
                    Note / Reason
                    {(selectedNextStatus === 'delayed' || selectedNextStatus === 'cancelled') && (
                      <span className="text-status-danger"> *</span>
                    )}
                  </label>
                  <Input
                    id="transition-note"
                    value={transitionNote}
                    onChange={(e) => setTransitionNote(e.target.value)}
                    placeholder="Record operational context for audit timeline"
                  />
                </div>

                <ProgressButton
                  className="w-full"
                  disabled={!selectedNextStatus}
                  loadingLabel="Updating…"
                  successLabel="Updated"
                  onClick={handleTransition}
                >
                  Apply Status Update
                </ProgressButton>
              </PanelContent>
            </Panel>
          )}

          {/* Shipment Timeline */}
          <Panel>
            <PanelHeader className="py-2.5">
              <PanelTitle>Shipment Timeline</PanelTitle>
              <span className="text-[11px] text-ink-tertiary tabular-nums">
                {timeline.length} event(s)
              </span>
            </PanelHeader>
            <PanelContent>
              <ol className="space-y-3 border-l border-line pl-4">
                {[...timeline].reverse().map((evt) => (
                  <li key={evt.id} className="relative">
                    <span
                      aria-hidden="true"
                      className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-accent-rail"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-ink">
                        {getStatusLabel(evt.status)}
                      </span>
                      <span className="text-[11px] text-ink-tertiary tabular-nums">
                        {formatShortDateTime(evt.timestamp)}
                      </span>
                    </div>
                    {evt.note && (
                      <p className="mt-0.5 text-xs text-ink-secondary">{evt.note}</p>
                    )}
                    <div className="mt-0.5 text-[11px] text-ink-tertiary">By {evt.actor}</div>
                  </li>
                ))}
              </ol>
            </PanelContent>
          </Panel>
        </div>
      </div>
    </div>
  )
}
