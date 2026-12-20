import * as React from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { ProgressButton, type ActionState } from '@/components/motion'
import { useApp } from '@/context/app-context'

interface CreateShipmentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated?: (shipmentId: string) => void
}

interface FormErrors {
  customerName?: string
  origin?: string
  destination?: string
  weightTons?: string
  expectedDelivery?: string
  tripRevenue?: string
}

export function CreateShipmentDialog({
  open,
  onOpenChange,
  onCreated,
}: CreateShipmentDialogProps) {
  const { createShipment } = useApp()
  const [customerName, setCustomerName] = React.useState('')
  const [origin, setOrigin] = React.useState('')
  const [destination, setDestination] = React.useState('')
  const [cargoSummary, setCargoSummary] = React.useState('')
  const [weightTons, setWeightTons] = React.useState('')
  const [expectedDelivery, setExpectedDelivery] = React.useState('2026-12-26T18:00')
  const [tripRevenue, setTripRevenue] = React.useState('')
  const [errors, setErrors] = React.useState<FormErrors>({})
  const [submitState, setSubmitState] = React.useState<ActionState>('idle')

  const resetForm = () => {
    setCustomerName('')
    setOrigin('')
    setDestination('')
    setCargoSummary('')
    setWeightTons('')
    setExpectedDelivery('2026-12-26T18:00')
    setTripRevenue('')
    setErrors({})
    setSubmitState('idle')
  }

  const validate = (): FormErrors => {
    const next: FormErrors = {}
    if (!customerName.trim()) next.customerName = 'Customer name is required.'
    if (!origin.trim()) next.origin = 'Origin city is required.'
    if (!destination.trim()) next.destination = 'Destination city is required.'
    const weight = Number(weightTons)
    if (!weightTons.trim() || Number.isNaN(weight) || weight <= 0) {
      next.weightTons = 'Enter a valid load weight greater than 0.'
    }
    if (!expectedDelivery) {
      next.expectedDelivery = 'Expected delivery date is required.'
    }
    if (tripRevenue.trim()) {
      const rev = Number(tripRevenue)
      if (Number.isNaN(rev) || rev < 0) {
        next.tripRevenue = 'Billing amount cannot be negative.'
      }
    }
    return next
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitState === 'loading') return
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitState('loading')
    // Short visual handoff simulating async write to backend service
    await new Promise((resolve) => window.setTimeout(resolve, 420))

    const created = createShipment({
      customerName,
      origin,
      destination,
      cargoSummary,
      weightTons: Number(weightTons),
      expectedDelivery,
      tripRevenue: tripRevenue.trim() ? Number(tripRevenue) : null,
    })

    setSubmitState('success')
    onCreated?.(created.id)
    window.setTimeout(() => {
      resetForm()
      onOpenChange(false)
    }, 650)
  }

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (!next && submitState !== 'loading') resetForm()
        onOpenChange(next)
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-[#0b111d]/50 backdrop-blur-[1px]" />
        <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 w-[520px] max-w-[calc(100vw-24px)] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-lg border border-line bg-surface shadow-popover focus:outline-none">
          <div className="flex items-start justify-between border-b border-line-subtle px-5 py-3.5">
            <div>
              <DialogPrimitive.Title className="text-[15px] font-semibold tracking-[-0.015em] text-ink">
                Create Shipment
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-0.5 text-xs text-ink-secondary">
                Adds a pending shipment to this preview session. Vehicle &amp; driver can be assigned afterward.
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close
              aria-label="Close create shipment dialog"
              className="rounded-md p-1 text-ink-tertiary hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-rail/50"
            >
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4" noValidate>
            <div>
              <label htmlFor="ship-customer" className="mb-1 block text-xs font-medium text-ink">
                Customer Name <span className="text-status-danger">*</span>
              </label>
              <Input
                id="ship-customer"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Bharat Precision Works"
                aria-invalid={Boolean(errors.customerName)}
              />
              {errors.customerName && (
                <p className="mt-1 text-[11.5px] text-status-danger">{errors.customerName}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="ship-origin" className="mb-1 block text-xs font-medium text-ink">
                  Origin <span className="text-status-danger">*</span>
                </label>
                <Input
                  id="ship-origin"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="e.g. Pune, MH"
                  aria-invalid={Boolean(errors.origin)}
                />
                {errors.origin && (
                  <p className="mt-1 text-[11.5px] text-status-danger">{errors.origin}</p>
                )}
              </div>

              <div>
                <label htmlFor="ship-destination" className="mb-1 block text-xs font-medium text-ink">
                  Destination <span className="text-status-danger">*</span>
                </label>
                <Input
                  id="ship-destination"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="e.g. Hyderabad, TS"
                  aria-invalid={Boolean(errors.destination)}
                />
                {errors.destination && (
                  <p className="mt-1 text-[11.5px] text-status-danger">{errors.destination}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="ship-cargo" className="mb-1 block text-xs font-medium text-ink">
                  Cargo Description
                </label>
                <Input
                  id="ship-cargo"
                  value={cargoSummary}
                  onChange={(e) => setCargoSummary(e.target.value)}
                  placeholder="e.g. Palletised auto parts"
                />
              </div>

              <div>
                <label htmlFor="ship-weight" className="mb-1 block text-xs font-medium text-ink">
                  Weight (tons) <span className="text-status-danger">*</span>
                </label>
                <Input
                  id="ship-weight"
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={weightTons}
                  onChange={(e) => setWeightTons(e.target.value)}
                  placeholder="e.g. 6.5"
                  aria-invalid={Boolean(errors.weightTons)}
                />
                {errors.weightTons && (
                  <p className="mt-1 text-[11.5px] text-status-danger">{errors.weightTons}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="ship-eta" className="mb-1 block text-xs font-medium text-ink">
                  Expected Delivery <span className="text-status-danger">*</span>
                </label>
                <Input
                  id="ship-eta"
                  type="datetime-local"
                  value={expectedDelivery}
                  onChange={(e) => setExpectedDelivery(e.target.value)}
                  aria-invalid={Boolean(errors.expectedDelivery)}
                />
                {errors.expectedDelivery && (
                  <p className="mt-1 text-[11.5px] text-status-danger">{errors.expectedDelivery}</p>
                )}
              </div>

              <div>
                <label htmlFor="ship-revenue" className="mb-1 block text-xs font-medium text-ink">
                  Trip Revenue (INR) <span className="text-ink-tertiary font-normal">(optional)</span>
                </label>
                <Input
                  id="ship-revenue"
                  type="number"
                  min="0"
                  value={tripRevenue}
                  onChange={(e) => setTripRevenue(e.target.value)}
                  placeholder="Leave blank if unbilled"
                  aria-invalid={Boolean(errors.tripRevenue)}
                />
                {errors.tripRevenue && (
                  <p className="mt-1 text-[11.5px] text-status-danger">{errors.tripRevenue}</p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-line-subtle pt-3.5">
              <Button
                type="button"
                variant="secondary"
                disabled={submitState === 'loading'}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <ProgressButton
                type="submit"
                state={submitState}
                loadingLabel="Saving shipment…"
                successLabel="Shipment created"
              >
                Save Shipment
              </ProgressButton>
            </div>
          </form>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
