import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, FileText, MapPin, Truck } from 'lucide-react'
import { Panel, PanelContent, PanelHeader, PanelTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DriverStatusBadge } from '@/components/shared/StatusBadges'
import { getDaysRemaining } from '@/lib/fleet'
import { useApp } from '@/context/app-context'
import { formatShortDate } from '@/lib/utils'
import type { DriverStatus } from '@/types/logistics'

export function DriverDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const { drivers, vehicles, shipments, trips, referenceDate, updateDriver } = useApp()

  const driver = drivers.find((d) => d.id === id)

  if (!driver) {
    return (
      <Panel>
        <PanelContent className="py-12 text-center">
          <div className="text-base font-semibold text-ink">Driver not found</div>
          <Button asChild size="sm" className="mt-4">
            <Link to="/drivers">Back to Drivers</Link>
          </Button>
        </PanelContent>
      </Panel>
    )
  }

  const assignedVehicle = driver.assignedVehicleId
    ? vehicles.find((v) => v.id === driver.assignedVehicleId) ?? null
    : null
  const driverTrips = trips.filter((t) => t.driverId === driver.id)
  const driverShipments = shipments.filter((s) => s.driverId === driver.id)

  return (
    <div className="space-y-4 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            to="/drivers"
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Drivers
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-ink">
              {driver.fullName}
            </h1>
            <DriverStatusBadge status={driver.status} />
          </div>
          <p className="mt-0.5 font-mono text-xs text-ink-secondary">
            {driver.id} · Licence {driver.licenseNumber}
          </p>
        </div>

        <Button asChild variant="secondary">
          <Link to="/live-map">
            <MapPin className="h-3.5 w-3.5" />
            View Live Map
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          {/* Professional Information */}
          <Panel>
            <PanelHeader className="py-2.5">
              <PanelTitle>Personal &amp; Professional Information</PanelTitle>
              <select
                aria-label="Update driver availability"
                value={driver.status}
                onChange={(e) =>
                  updateDriver(driver.id, { status: e.target.value as DriverStatus })
                }
                className="h-7 rounded-md border border-line bg-input px-2 text-xs text-ink"
              >
                <option value="available">Available</option>
                <option value="assigned">Assigned</option>
                <option value="on_trip">On Trip</option>
                <option value="off_duty">Off Duty</option>
                <option value="unavailable">Unavailable</option>
              </select>
            </PanelHeader>
            <PanelContent>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-[12.5px] sm:grid-cols-3">
                <div>
                  <dt className="text-[11px] text-ink-tertiary">Contact Number</dt>
                  <dd className="font-mono font-medium text-ink">{driver.phone}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-ink-tertiary">Email</dt>
                  <dd className="font-medium text-ink">{driver.email ?? 'Not provided'}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-ink-tertiary">Licence Category</dt>
                  <dd className="font-medium text-ink">{driver.licenseCategory ?? 'Commercial'}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-ink-tertiary">Joining Date</dt>
                  <dd className="font-medium text-ink tabular-nums">
                    {driver.joiningDate ? formatShortDate(driver.joiningDate) : 'Not recorded'}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[11px] text-ink-tertiary">Current Vehicle</dt>
                  <dd>
                    {assignedVehicle ? (
                      <Link
                        to={`/vehicles/${encodeURIComponent(assignedVehicle.id)}`}
                        className="inline-flex items-center gap-1 font-mono font-semibold text-ink hover:underline"
                      >
                        <Truck className="h-3.5 w-3.5 text-ink-tertiary" />
                        {assignedVehicle.registrationNumber}
                        <ArrowRight className="h-3 w-3 text-ink-tertiary" />
                      </Link>
                    ) : (
                      <span className="text-xs italic text-ink-tertiary">Unassigned</span>
                    )}
                  </dd>
                </div>
              </dl>
            </PanelContent>
          </Panel>

          {/* Assignment History */}
          <Panel>
            <PanelHeader className="py-2.5">
              <PanelTitle>Trip &amp; Shipment Assignment History</PanelTitle>
              <span className="text-[11px] text-ink-tertiary tabular-nums">
                {driverTrips.length} trip(s)
              </span>
            </PanelHeader>
            <PanelContent>
              {driverShipments.length === 0 ? (
                <p className="text-xs text-ink-secondary">
                  No historical trips recorded for this driver in the active dataset.
                </p>
              ) : (
                <div className="divide-y divide-line-subtle rounded-md border border-line-subtle">
                  {driverShipments.map((s) => (
                    <Link
                      key={s.id}
                      to={`/shipments/${encodeURIComponent(s.id)}`}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs hover:bg-surface-subtle"
                    >
                      <div>
                        <span className="font-mono font-semibold text-ink">{s.id}</span>
                        <span className="mx-1.5 text-ink-tertiary">·</span>
                        <span className="text-ink-secondary">
                          {s.origin} → {s.destination}
                        </span>
                      </div>
                      <Badge variant={s.status === 'delivered' ? 'success' : s.status === 'delayed' ? 'danger' : 'info'}>
                        {s.status.replace('_', ' ')}
                      </Badge>
                    </Link>
                  ))}
                </div>
              )}
            </PanelContent>
          </Panel>
        </div>

        {/* Documents */}
        <div className="space-y-4 lg:col-span-5">
          <Panel>
            <PanelHeader className="py-2.5">
              <div className="flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-ink-secondary" />
                <PanelTitle>Compliance Documents</PanelTitle>
              </div>
            </PanelHeader>
            <PanelContent className="space-y-2">
              {driver.documents.length === 0 ? (
                <p className="text-xs text-ink-secondary">No driver compliance documents uploaded yet.</p>
              ) : (
                driver.documents.map((doc) => {
                  const days = getDaysRemaining(doc.expiryDate, referenceDate)
                  const variant = days < 0 ? 'danger' : days <= 30 ? 'warning' : 'success'
                  return (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between gap-2 rounded-md border border-line-subtle px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-medium text-ink">{doc.type}</div>
                        <div className="font-mono text-[11px] text-ink-tertiary">{doc.number}</div>
                      </div>
                      <div className="text-right">
                        <Badge variant={variant}>
                          {days < 0 ? `${Math.abs(days)}d overdue` : `${days}d left`}
                        </Badge>
                        <div className="mt-0.5 text-[10.5px] text-ink-tertiary tabular-nums">
                          {formatShortDate(doc.expiryDate)}
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </PanelContent>
          </Panel>
        </div>
      </div>
    </div>
  )
}
