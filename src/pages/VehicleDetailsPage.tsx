import * as React from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  MapPin,
  Plus,
  User,
  Wrench,
} from 'lucide-react'
import { Panel, PanelContent, PanelHeader, PanelTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ProgressButton, useToast } from '@/components/motion'
import { VehicleStatusBadge } from '@/components/shared/StatusBadges'
import { getDaysRemaining } from '@/lib/fleet'
import { useApp } from '@/context/app-context'
import { useSimulation } from '@/simulation/simulation-context'
import { formatCurrency, formatShortDate } from '@/lib/utils'

export function VehicleDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const {
    vehicles,
    drivers,
    trips,
    shipments,
    maintenanceRecords,
    referenceDate,
    addMaintenanceRecord,
  } = useApp()
  const { vehicles: trackedVehicles } = useSimulation()
  const { toast } = useToast()

  const vehicle = vehicles.find((v) => v.id === id || v.registrationNumber === id)
  const [showMaintForm, setShowMaintForm] = React.useState(false)
  const [maintType, setMaintType] = React.useState('Preventive Service')
  const [maintDate, setMaintDate] = React.useState(() => new Date().toISOString().slice(0, 10))
  const [maintDesc, setMaintDesc] = React.useState('')
  const [maintCost, setMaintCost] = React.useState('')
  const [nextServiceDate, setNextServiceDate] = React.useState('')

  if (!vehicle) {
    return (
      <Panel>
        <PanelContent className="py-12 text-center">
          <div className="text-base font-semibold text-ink">Vehicle not found</div>
          <Button asChild size="sm" className="mt-4">
            <Link to="/vehicles">Back to Vehicles</Link>
          </Button>
        </PanelContent>
      </Panel>
    )
  }

  const driver = drivers.find((d) => d.assignedVehicleId === vehicle.id) ?? null
  const activeTrip = trips.find(
    (t) => t.vehicleId === vehicle.id && t.status !== 'completed' && t.status !== 'cancelled'
  )
  const linkedShipments = shipments.filter((s) => s.vehicleId === vehicle.id)
  const vehicleMaintLogs = maintenanceRecords.filter((m) => m.vehicleId === vehicle.id)
  const trackedMatch = trackedVehicles.find(
    (tv) => tv.registrationNumber === vehicle.registrationNumber
  )

  const handleLogMaintenance = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!maintDesc.trim()) {
      toast({ variant: 'error', title: 'Description required', description: 'Enter service details before saving.' })
      return
    }
    await new Promise((r) => window.setTimeout(r, 250))
    addMaintenanceRecord({
      vehicleId: vehicle.id,
      maintenanceType: maintType,
      serviceDate: maintDate,
      description: maintDesc,
      costAmount: maintCost.trim() ? Number(maintCost) : null,
      nextServiceDate: nextServiceDate || undefined,
    })
    toast({ variant: 'success', title: 'Maintenance logged', description: `Added to ${vehicle.registrationNumber}.` })
    setMaintDesc('')
    setMaintCost('')
    setNextServiceDate('')
    setShowMaintForm(false)
  }

  return (
    <div className="space-y-4 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            to="/vehicles"
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Vehicles
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-mono text-[20px] font-semibold tracking-[-0.02em] text-ink">
              {vehicle.registrationNumber}
            </h1>
            <VehicleStatusBadge status={vehicle.status} />
          </div>
          <p className="mt-0.5 text-[13px] text-ink-secondary">
            {vehicle.type} · {vehicle.capacityTons} t capacity
          </p>
        </div>

        <Button asChild variant="secondary">
          <Link to={`/live-map?vehicle=${encodeURIComponent(trackedMatch?.id ?? vehicle.registrationNumber)}`}>
            <MapPin className="h-3.5 w-3.5" />
            Locate on Map
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          {/* Overview */}
          <Panel>
            <PanelHeader className="py-2.5">
              <PanelTitle>Overview &amp; Specifications</PanelTitle>
            </PanelHeader>
            <PanelContent>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-[12.5px] sm:grid-cols-3">
                <div>
                  <dt className="text-[11px] text-ink-tertiary">Asset ID</dt>
                  <dd className="font-mono font-medium text-ink">{vehicle.id}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-ink-tertiary">Manufacturer / Model</dt>
                  <dd className="font-medium text-ink">
                    {[vehicle.manufacturer, vehicle.model].filter(Boolean).join(' ') || 'Not specified'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-ink-tertiary">Fuel Type</dt>
                  <dd className="capitalize font-medium text-ink">{vehicle.fuelType ?? 'Not specified'}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-ink-tertiary">Capacity</dt>
                  <dd className="font-medium text-ink tabular-nums">{vehicle.capacityTons} tons</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-ink-tertiary">Odometer</dt>
                  <dd className="font-medium text-ink tabular-nums">
                    {vehicle.odometerKm.toLocaleString('en-IN')} km
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-ink-tertiary">Next Service Due</dt>
                  <dd className="font-medium text-ink tabular-nums">
                    {formatShortDate(vehicle.nextMaintenanceDate)}
                  </dd>
                </div>
              </dl>
            </PanelContent>
          </Panel>

          {/* Maintenance */}
          <Panel>
            <PanelHeader className="py-2.5">
              <div className="flex items-center gap-1.5">
                <Wrench className="h-4 w-4 text-ink-secondary" />
                <PanelTitle>Maintenance History</PanelTitle>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setShowMaintForm((v) => !v)}
              >
                <Plus className="h-3.5 w-3.5" />
                Log Service
              </Button>
            </PanelHeader>
            <PanelContent className="space-y-3">
              {showMaintForm && (
                <form
                  onSubmit={handleLogMaintenance}
                  className="grid grid-cols-1 gap-2.5 rounded-md border border-line bg-canvas/50 p-3 sm:grid-cols-2"
                >
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-ink">Maintenance Type</label>
                    <Input value={maintType} onChange={(e) => setMaintType(e.target.value)} />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-ink">Service Date</label>
                    <Input type="date" value={maintDate} onChange={(e) => setMaintDate(e.target.value)} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] font-medium text-ink">Description *</label>
                    <Input value={maintDesc} onChange={(e) => setMaintDesc(e.target.value)} placeholder="Work performed, parts replaced" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-ink">Cost (INR, optional)</label>
                    <Input type="number" min="0" value={maintCost} onChange={(e) => setMaintCost(e.target.value)} placeholder="Blank if unbilled" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-ink">Next Service Date</label>
                    <Input type="date" value={nextServiceDate} onChange={(e) => setNextServiceDate(e.target.value)} />
                  </div>
                  <div className="flex justify-end gap-2 sm:col-span-2">
                    <Button type="button" variant="ghost" size="sm" onClick={() => setShowMaintForm(false)}>Cancel</Button>
                    <ProgressButton type="submit" size="sm">Save Entry</ProgressButton>
                  </div>
                </form>
              )}

              {vehicleMaintLogs.length === 0 ? (
                <p className="text-xs text-ink-secondary">
                  No maintenance entries recorded yet. We do not fabricate historical service logs.
                </p>
              ) : (
                <div className="divide-y divide-line-subtle rounded-md border border-line-subtle">
                  {vehicleMaintLogs.map((m) => (
                    <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs">
                      <div>
                        <div className="font-semibold text-ink">{m.maintenanceType}</div>
                        <div className="text-ink-secondary">{m.description}</div>
                        <div className="text-[11px] text-ink-tertiary tabular-nums">
                          {formatShortDate(m.serviceDate)}
                        </div>
                      </div>
                      <span className="font-medium text-ink tabular-nums">
                        {m.costAmount !== null ? formatCurrency(m.costAmount) : 'Cost pending'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </PanelContent>
          </Panel>
        </div>

        <div className="space-y-4 lg:col-span-5">
          {/* Current Assignment */}
          <Panel>
            <PanelHeader className="py-2.5">
              <PanelTitle>Current Assignment</PanelTitle>
            </PanelHeader>
            <PanelContent className="space-y-3 text-[12.5px]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                  <User className="h-3.5 w-3.5 text-ink-tertiary" /> Assigned Driver
                </span>
                {driver ? (
                  <Link
                    to={`/drivers/${encodeURIComponent(driver.id)}`}
                    className="inline-flex items-center gap-1 font-semibold text-ink hover:underline"
                  >
                    {driver.fullName} <ArrowRight className="h-3 w-3 text-ink-tertiary" />
                  </Link>
                ) : (
                  <span className="text-xs italic text-ink-tertiary">Unassigned</span>
                )}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-ink-secondary">Active Trip</span>
                <span className="font-mono text-xs font-medium text-ink">
                  {activeTrip ? `${activeTrip.tripCode} (${activeTrip.origin} → ${activeTrip.destination})` : 'None'}
                </span>
              </div>

              {linkedShipments.length > 0 && (
                <div className="border-t border-line-subtle pt-2.5 space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-ink-tertiary">
                    Associated Shipments
                  </div>
                  {linkedShipments.slice(0, 4).map((s) => (
                    <Link
                      key={s.id}
                      to={`/shipments/${encodeURIComponent(s.id)}`}
                      className="flex items-center justify-between rounded-sm border border-line-subtle px-2.5 py-1.5 text-xs hover:bg-surface-subtle"
                    >
                      <span className="font-mono font-semibold text-ink">{s.id}</span>
                      <span className="text-ink-secondary">{s.origin} → {s.destination}</span>
                    </Link>
                  ))}
                </div>
              )}
            </PanelContent>
          </Panel>

          {/* Documents */}
          <Panel>
            <PanelHeader className="py-2.5">
              <div className="flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-ink-secondary" />
                <PanelTitle>Compliance Documents</PanelTitle>
              </div>
            </PanelHeader>
            <PanelContent className="space-y-2">
              {vehicle.documents.length === 0 ? (
                <p className="text-xs text-ink-secondary">No documents uploaded yet.</p>
              ) : (
                vehicle.documents.map((doc) => {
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

          {/* Location */}
          <Panel>
            <PanelHeader className="py-2.5">
              <PanelTitle>Location Status</PanelTitle>
            </PanelHeader>
            <PanelContent className="text-xs text-ink-secondary space-y-2">
              <p>
                No verified GPS hardware feed is connected to this asset record yet.
              </p>
              <Button asChild variant="secondary" size="sm" className="w-full">
                <Link to="/live-map">Open Live Operations Map</Link>
              </Button>
            </PanelContent>
          </Panel>
        </div>
      </div>
    </div>
  )
}
