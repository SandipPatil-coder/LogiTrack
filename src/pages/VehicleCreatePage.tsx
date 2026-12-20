import * as React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Panel, PanelContent, PanelDescription, PanelHeader, PanelTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { ProgressButton, useToast, type ActionState } from '@/components/motion'
import { useApp } from '@/context/app-context'
import { validateRegistrationNumber } from '@/lib/fleet'
import type { ComplianceDocument, Vehicle } from '@/types/logistics'

export function VehicleCreatePage() {
  const navigate = useNavigate()
  const { vehicles, createVehicle } = useApp()
  const { toast } = useToast()

  const [registrationNumber, setRegistrationNumber] = React.useState('')
  const [type, setType] = React.useState('20ft Container Truck')
  const [manufacturer, setManufacturer] = React.useState('')
  const [model, setModel] = React.useState('')
  const [manufacturingYear, setManufacturingYear] = React.useState('')
  const [capacityTons, setCapacityTons] = React.useState('')
  const [fuelType, setFuelType] = React.useState<NonNullable<Vehicle['fuelType']>>('diesel')
  const [registrationDate, setRegistrationDate] = React.useState('')
  const [insuranceExpiry, setInsuranceExpiry] = React.useState('')
  const [permitExpiry, setPermitExpiry] = React.useState('')
  const [fitnessExpiry, setFitnessExpiry] = React.useState('')
  const [notes, setNotes] = React.useState('')
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [submitState, setSubmitState] = React.useState<ActionState>('idle')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitState === 'loading') return
    const next: Record<string, string> = {}
    const regError = validateRegistrationNumber(registrationNumber)
    if (regError) next.registrationNumber = regError
    else if (
      vehicles.some(
        (v) => v.registrationNumber.toUpperCase() === registrationNumber.trim().toUpperCase()
      )
    ) {
      next.registrationNumber = 'A vehicle with this registration number already exists.'
    }
    if (!type.trim()) next.type = 'Vehicle type is required.'
    const cap = Number(capacityTons)
    if (!capacityTons.trim() || Number.isNaN(cap) || cap <= 0) {
      next.capacityTons = 'Enter a valid load capacity in tons.'
    }
    if (manufacturingYear.trim()) {
      const yr = Number(manufacturingYear)
      if (Number.isNaN(yr) || yr < 1990 || yr > 2028) {
        next.manufacturingYear = 'Enter a valid manufacturing year.'
      }
    }

    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSubmitState('loading')
    await new Promise((r) => window.setTimeout(r, 340))

    const documents: Omit<ComplianceDocument, 'id'>[] = []
    if (insuranceExpiry) {
      documents.push({
        type: 'Insurance Policy',
        number: `INS-${registrationNumber.trim().toUpperCase()}`,
        expiryDate: insuranceExpiry,
      })
    }
    if (permitExpiry) {
      documents.push({
        type: 'National Permit',
        number: `NP-${registrationNumber.trim().toUpperCase()}`,
        expiryDate: permitExpiry,
      })
    }
    if (fitnessExpiry) {
      documents.push({
        type: 'Fitness Certificate',
        number: `FC-${registrationNumber.trim().toUpperCase()}`,
        expiryDate: fitnessExpiry,
      })
    }

    const created = createVehicle({
      registrationNumber,
      type,
      manufacturer,
      model,
      manufacturingYear: manufacturingYear.trim() ? Number(manufacturingYear) : undefined,
      capacityTons: cap,
      fuelType,
      registrationDate,
      notes,
      documents,
    })

    setSubmitState('success')
    toast({
      variant: 'success',
      title: `Vehicle ${created.registrationNumber} registered`,
      description: 'Added to the available fleet registry.',
    })
    window.setTimeout(() => navigate(`/vehicles/${encodeURIComponent(created.id)}`), 420)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pb-8" noValidate>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            to="/vehicles"
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Vehicles
          </Link>
          <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-ink">
            Register Company Vehicle
          </h1>
          <p className="mt-0.5 text-[13px] text-ink-secondary">
            Add a company-owned asset and optional compliance expiry dates.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button asChild variant="secondary">
            <Link to="/vehicles">Cancel</Link>
          </Button>
          <ProgressButton
            type="submit"
            state={submitState}
            loadingLabel="Saving…"
            successLabel="Saved"
          >
            Save Vehicle
          </ProgressButton>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <PanelHeader>
            <div>
              <PanelTitle>Vehicle Specifications</PanelTitle>
              <PanelDescription>Registration and load capacity details.</PanelDescription>
            </div>
          </PanelHeader>
          <PanelContent className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="veh-reg" className="mb-1 block text-xs font-medium text-ink">
                Registration Number <span className="text-status-danger">*</span>
              </label>
              <Input
                id="veh-reg"
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                placeholder="e.g. MH-12-LT-9901"
                className="font-mono uppercase"
              />
              {errors.registrationNumber && (
                <p className="mt-1 text-[11.5px] text-status-danger">{errors.registrationNumber}</p>
              )}
            </div>
            <div>
              <label htmlFor="veh-type" className="mb-1 block text-xs font-medium text-ink">
                Vehicle Type <span className="text-status-danger">*</span>
              </label>
              <Input
                id="veh-type"
                value={type}
                onChange={(e) => setType(e.target.value)}
                placeholder="e.g. 20ft Container Truck"
              />
              {errors.type && <p className="mt-1 text-[11.5px] text-status-danger">{errors.type}</p>}
            </div>
            <div>
              <label htmlFor="veh-mfg" className="mb-1 block text-xs font-medium text-ink">
                Manufacturer
              </label>
              <Input id="veh-mfg" value={manufacturer} onChange={(e) => setManufacturer(e.target.value)} placeholder="e.g. Tata Motors" />
            </div>
            <div>
              <label htmlFor="veh-model" className="mb-1 block text-xs font-medium text-ink">
                Model
              </label>
              <Input id="veh-model" value={model} onChange={(e) => setModel(e.target.value)} placeholder="e.g. Prima / Ultra" />
            </div>
            <div>
              <label htmlFor="veh-year" className="mb-1 block text-xs font-medium text-ink">
                Manufacturing Year
              </label>
              <Input id="veh-year" type="number" value={manufacturingYear} onChange={(e) => setManufacturingYear(e.target.value)} placeholder="e.g. 2024" />
              {errors.manufacturingYear && (
                <p className="mt-1 text-[11.5px] text-status-danger">{errors.manufacturingYear}</p>
              )}
            </div>
            <div>
              <label htmlFor="veh-cap" className="mb-1 block text-xs font-medium text-ink">
                Load Capacity (tons) <span className="text-status-danger">*</span>
              </label>
              <Input id="veh-cap" type="number" step="0.5" min="0.5" value={capacityTons} onChange={(e) => setCapacityTons(e.target.value)} placeholder="e.g. 12" />
              {errors.capacityTons && (
                <p className="mt-1 text-[11.5px] text-status-danger">{errors.capacityTons}</p>
              )}
            </div>
            <div>
              <label htmlFor="veh-fuel" className="mb-1 block text-xs font-medium text-ink">
                Fuel Type
              </label>
              <select
                id="veh-fuel"
                value={fuelType}
                onChange={(e) => setFuelType(e.target.value as NonNullable<Vehicle['fuelType']>)}
                className="flex h-8 w-full rounded-md border border-line bg-input px-2.5 text-[13px] text-ink shadow-sm"
              >
                <option value="diesel">Diesel</option>
                <option value="cng">CNG</option>
                <option value="electric">Electric</option>
                <option value="petrol">Petrol</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
            <div>
              <label htmlFor="veh-reg-date" className="mb-1 block text-xs font-medium text-ink">
                Registration Date
              </label>
              <Input id="veh-reg-date" type="date" value={registrationDate} onChange={(e) => setRegistrationDate(e.target.value)} />
            </div>
          </PanelContent>
        </Panel>

        <Panel>
          <PanelHeader>
            <div>
              <PanelTitle>Compliance Expiry &amp; Notes</PanelTitle>
              <PanelDescription>All document expiry fields are optional and warn before expiration.</PanelDescription>
            </div>
          </PanelHeader>
          <PanelContent className="space-y-3.5">
            <div>
              <label htmlFor="veh-ins" className="mb-1 block text-xs font-medium text-ink">Insurance Expiry</label>
              <Input id="veh-ins" type="date" value={insuranceExpiry} onChange={(e) => setInsuranceExpiry(e.target.value)} />
            </div>
            <div>
              <label htmlFor="veh-permit" className="mb-1 block text-xs font-medium text-ink">Permit Expiry</label>
              <Input id="veh-permit" type="date" value={permitExpiry} onChange={(e) => setPermitExpiry(e.target.value)} />
            </div>
            <div>
              <label htmlFor="veh-fitness" className="mb-1 block text-xs font-medium text-ink">Fitness Certificate Expiry</label>
              <Input id="veh-fitness" type="date" value={fitnessExpiry} onChange={(e) => setFitnessExpiry(e.target.value)} />
            </div>
            <div>
              <label htmlFor="veh-notes" className="mb-1 block text-xs font-medium text-ink">Vehicle Notes</label>
              <Input id="veh-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Body specs, restrictions, or ownership remarks" />
            </div>
          </PanelContent>
        </Panel>
      </div>
    </form>
  )
}
