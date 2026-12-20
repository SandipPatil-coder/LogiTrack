import * as React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Panel, PanelContent, PanelDescription, PanelHeader, PanelTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { ProgressButton, useToast, type ActionState } from '@/components/motion'
import { useApp } from '@/context/app-context'
import { generateNextShipmentId } from '@/lib/shipments'
import type { PaymentStatus, ShipmentPriority } from '@/types/logistics'

type FormErrors = Partial<Record<string, string>>

export function ShipmentCreatePage() {
  const navigate = useNavigate()
  const { shipments, createShipment } = useApp()
  const { toast } = useToast()

  const previewNextId = React.useMemo(() => generateNextShipmentId(shipments), [shipments])

  // Section 1: Shipment Information
  const [lrNumber, setLrNumber] = React.useState('')
  const [bookingDate, setBookingDate] = React.useState(() => new Date().toISOString().slice(0, 10))
  const [priority, setPriority] = React.useState<ShipmentPriority>('standard')

  // Section 2: Customer Information
  const [customerName, setCustomerName] = React.useState('')
  const [customerContactPerson, setCustomerContactPerson] = React.useState('')
  const [customerPhone, setCustomerPhone] = React.useState('')
  const [customerEmail, setCustomerEmail] = React.useState('')

  // Section 3: Pickup Information
  const [origin, setOrigin] = React.useState('')
  const [pickupAddress, setPickupAddress] = React.useState('')
  const [pickupContactPerson, setPickupContactPerson] = React.useState('')
  const [pickupPhone, setPickupPhone] = React.useState('')
  const [scheduledPickup, setScheduledPickup] = React.useState('')

  // Section 4: Delivery Information
  const [destination, setDestination] = React.useState('')
  const [deliveryAddress, setDeliveryAddress] = React.useState('')
  const [deliveryContactPerson, setDeliveryContactPerson] = React.useState('')
  const [deliveryPhone, setDeliveryPhone] = React.useState('')
  const [expectedDelivery, setExpectedDelivery] = React.useState('2026-12-26T18:00')

  // Section 5: Goods Information
  const [cargoSummary, setCargoSummary] = React.useState('')
  const [quantity, setQuantity] = React.useState('')
  const [weightTons, setWeightTons] = React.useState('')
  const [weightUnit, setWeightUnit] = React.useState<'tons' | 'kg' | 'boxes' | 'pallets'>('tons')
  const [specialHandling, setSpecialHandling] = React.useState('')

  // Section 6: Financial Information
  const [tripRevenue, setTripRevenue] = React.useState('')
  const [paymentStatus, setPaymentStatus] = React.useState<PaymentStatus>('not_billed')

  const [errors, setErrors] = React.useState<FormErrors>({})
  const [submitState, setSubmitState] = React.useState<ActionState>('idle')

  const validate = (): FormErrors => {
    const next: FormErrors = {}
    if (!customerName.trim()) next.customerName = 'Customer name is required.'
    if (customerEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      next.customerEmail = 'Enter a valid email address.'
    }
    if (!origin.trim()) next.origin = 'Pickup location is required.'
    if (!destination.trim()) next.destination = 'Destination is required.'
    if (!expectedDelivery) next.expectedDelivery = 'Expected delivery date and time is required.'
    const wt = Number(weightTons)
    if (!weightTons.trim() || Number.isNaN(wt) || wt <= 0) {
      next.weightTons = 'Enter a valid weight greater than 0.'
    }
    if (quantity.trim()) {
      const q = Number(quantity)
      if (Number.isNaN(q) || q <= 0) next.quantity = 'Quantity must be greater than 0.'
    }
    if (tripRevenue.trim()) {
      const rev = Number(tripRevenue)
      if (Number.isNaN(rev) || rev < 0) next.tripRevenue = 'Freight revenue cannot be negative.'
    }
    return next
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitState === 'loading') return
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      toast({
        variant: 'error',
        title: 'Check required fields',
        description: 'Please fix the highlighted validation errors before saving.',
      })
      return
    }

    setSubmitState('loading')
    await new Promise((r) => window.setTimeout(r, 380))

    const created = createShipment({
      lrNumber,
      bookingDate,
      priority,
      customerName,
      customerContactPerson,
      customerPhone,
      customerEmail,
      origin,
      pickupAddress,
      pickupContactPerson,
      pickupPhone,
      scheduledPickup,
      destination,
      deliveryAddress,
      deliveryContactPerson,
      deliveryPhone,
      cargoSummary,
      quantity: quantity.trim() ? Number(quantity) : undefined,
      weightTons: Number(weightTons),
      weightUnit,
      specialHandling,
      expectedDelivery,
      tripRevenue: tripRevenue.trim() ? Number(tripRevenue) : null,
      paymentStatus: tripRevenue.trim() && paymentStatus === 'not_billed' ? 'pending' : paymentStatus,
    })

    setSubmitState('success')
    toast({
      variant: 'success',
      title: `Shipment ${created.id} registered`,
      description: 'Added to Pending Allocation queue.',
    })
    window.setTimeout(() => navigate(`/shipments/${encodeURIComponent(created.id)}`), 450)
  }

  const fieldError = (key: string) =>
    errors[key] ? <p className="mt-1 text-[11.5px] text-status-danger">{errors[key]}</p> : null

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pb-8" noValidate>
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            to="/shipments"
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Shipments
          </Link>
          <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-ink">
            Register Shipment
          </h1>
          <p className="mt-0.5 text-[13px] text-ink-secondary">
            Fields marked <span className="text-status-danger">*</span> are required. All other fields are optional.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button asChild type="button" variant="secondary">
            <Link to="/shipments">Cancel</Link>
          </Button>
          <ProgressButton
            type="submit"
            state={submitState}
            loadingLabel="Registering…"
            successLabel="Registered"
          >
            Save Shipment
          </ProgressButton>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* 1. Shipment Information */}
        <Panel>
          <PanelHeader>
            <div>
              <PanelTitle>Shipment Information</PanelTitle>
              <PanelDescription>Internal ID is auto-generated; LR number format stays configurable.</PanelDescription>
            </div>
          </PanelHeader>
          <PanelContent className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink">Shipment ID (system)</label>
              <Input value={previewNextId} readOnly className="bg-canvas font-mono text-ink-secondary" />
            </div>
            <div>
              <label htmlFor="lr-number" className="mb-1 block text-xs font-medium text-ink">
                External LR Number <span className="font-normal text-ink-tertiary">(optional)</span>
              </label>
              <Input
                id="lr-number"
                value={lrNumber}
                onChange={(e) => setLrNumber(e.target.value)}
                placeholder="Company LR reference"
              />
            </div>
            <div>
              <label htmlFor="booking-date" className="mb-1 block text-xs font-medium text-ink">
                Booking Date
              </label>
              <Input
                id="booking-date"
                type="date"
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="priority" className="mb-1 block text-xs font-medium text-ink">
                Priority
              </label>
              <select
                id="priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as ShipmentPriority)}
                className="flex h-8 w-full rounded-md border border-line bg-input px-2.5 text-[13px] text-ink shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-rail/40"
              >
                <option value="standard">Standard</option>
                <option value="urgent">Urgent</option>
                <option value="express">Express</option>
              </select>
            </div>
          </PanelContent>
        </Panel>

        {/* 2. Customer Information */}
        <Panel>
          <PanelHeader>
            <div>
              <PanelTitle>Customer Information</PanelTitle>
              <PanelDescription>Consignor / billing party details.</PanelDescription>
            </div>
          </PanelHeader>
          <PanelContent className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="cust-name" className="mb-1 block text-xs font-medium text-ink">
                Customer Name <span className="text-status-danger">*</span>
              </label>
              <Input
                id="cust-name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Bharat Precision Works"
              />
              {fieldError('customerName')}
            </div>
            <div>
              <label htmlFor="cust-contact" className="mb-1 block text-xs font-medium text-ink">
                Contact Person
              </label>
              <Input
                id="cust-contact"
                value={customerContactPerson}
                onChange={(e) => setCustomerContactPerson(e.target.value)}
                placeholder="Optional"
              />
            </div>
            <div>
              <label htmlFor="cust-phone" className="mb-1 block text-xs font-medium text-ink">
                Phone
              </label>
              <Input
                id="cust-phone"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+91 …"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="cust-email" className="mb-1 block text-xs font-medium text-ink">
                Email <span className="font-normal text-ink-tertiary">(optional)</span>
              </label>
              <Input
                id="cust-email"
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="dispatch@company.com"
              />
              {fieldError('customerEmail')}
            </div>
          </PanelContent>
        </Panel>

        {/* 3. Pickup Information */}
        <Panel>
          <PanelHeader>
            <div>
              <PanelTitle>Pickup Information</PanelTitle>
              <PanelDescription>Origin hub or warehouse pickup instructions.</PanelDescription>
            </div>
          </PanelHeader>
          <PanelContent className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="pickup-origin" className="mb-1 block text-xs font-medium text-ink">
                Pickup Location <span className="text-status-danger">*</span>
              </label>
              <Input
                id="pickup-origin"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="e.g. Pune, MH"
              />
              {fieldError('origin')}
            </div>
            <div>
              <label htmlFor="pickup-time" className="mb-1 block text-xs font-medium text-ink">
                Scheduled Pickup
              </label>
              <Input
                id="pickup-time"
                type="datetime-local"
                value={scheduledPickup}
                onChange={(e) => setScheduledPickup(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="pickup-addr" className="mb-1 block text-xs font-medium text-ink">
                Pickup Address
              </label>
              <Input
                id="pickup-addr"
                value={pickupAddress}
                onChange={(e) => setPickupAddress(e.target.value)}
                placeholder="Street, industrial area, gate / dock number"
              />
            </div>
            <div>
              <label htmlFor="pickup-contact" className="mb-1 block text-xs font-medium text-ink">
                Contact Person
              </label>
              <Input
                id="pickup-contact"
                value={pickupContactPerson}
                onChange={(e) => setPickupContactPerson(e.target.value)}
                placeholder="Optional"
              />
            </div>
            <div>
              <label htmlFor="pickup-phone" className="mb-1 block text-xs font-medium text-ink">
                Contact Number
              </label>
              <Input
                id="pickup-phone"
                value={pickupPhone}
                onChange={(e) => setPickupPhone(e.target.value)}
                placeholder="+91 …"
              />
            </div>
          </PanelContent>
        </Panel>

        {/* 4. Delivery Information */}
        <Panel>
          <PanelHeader>
            <div>
              <PanelTitle>Delivery Information</PanelTitle>
              <PanelDescription>Destination consignee and delivery schedule.</PanelDescription>
            </div>
          </PanelHeader>
          <PanelContent className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="del-dest" className="mb-1 block text-xs font-medium text-ink">
                Destination <span className="text-status-danger">*</span>
              </label>
              <Input
                id="del-dest"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g. Hyderabad, TS"
              />
              {fieldError('destination')}
            </div>
            <div>
              <label htmlFor="del-eta" className="mb-1 block text-xs font-medium text-ink">
                Expected Delivery <span className="text-status-danger">*</span>
              </label>
              <Input
                id="del-eta"
                type="datetime-local"
                value={expectedDelivery}
                onChange={(e) => setExpectedDelivery(e.target.value)}
              />
              {fieldError('expectedDelivery')}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="del-addr" className="mb-1 block text-xs font-medium text-ink">
                Delivery Address
              </label>
              <Input
                id="del-addr"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Warehouse / consignee street address"
              />
            </div>
            <div>
              <label htmlFor="del-contact" className="mb-1 block text-xs font-medium text-ink">
                Contact Person
              </label>
              <Input
                id="del-contact"
                value={deliveryContactPerson}
                onChange={(e) => setDeliveryContactPerson(e.target.value)}
                placeholder="Optional"
              />
            </div>
            <div>
              <label htmlFor="del-phone" className="mb-1 block text-xs font-medium text-ink">
                Contact Number
              </label>
              <Input
                id="del-phone"
                value={deliveryPhone}
                onChange={(e) => setDeliveryPhone(e.target.value)}
                placeholder="+91 …"
              />
            </div>
          </PanelContent>
        </Panel>

        {/* 5. Goods Information */}
        <Panel>
          <PanelHeader>
            <div>
              <PanelTitle>Goods Information</PanelTitle>
              <PanelDescription>Load profile used during trip allocation and capacity checks.</PanelDescription>
            </div>
          </PanelHeader>
          <PanelContent className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <label htmlFor="goods-desc" className="mb-1 block text-xs font-medium text-ink">
                Goods Description
              </label>
              <Input
                id="goods-desc"
                value={cargoSummary}
                onChange={(e) => setCargoSummary(e.target.value)}
                placeholder="e.g. Palletised industrial assemblies"
              />
            </div>
            <div>
              <label htmlFor="goods-qty" className="mb-1 block text-xs font-medium text-ink">
                Quantity
              </label>
              <Input
                id="goods-qty"
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="e.g. 24"
              />
              {fieldError('quantity')}
            </div>
            <div>
              <label htmlFor="goods-weight" className="mb-1 block text-xs font-medium text-ink">
                Weight <span className="text-status-danger">*</span>
              </label>
              <Input
                id="goods-weight"
                type="number"
                step="0.1"
                min="0.1"
                value={weightTons}
                onChange={(e) => setWeightTons(e.target.value)}
                placeholder="e.g. 8.5"
              />
              {fieldError('weightTons')}
            </div>
            <div>
              <label htmlFor="goods-unit" className="mb-1 block text-xs font-medium text-ink">
                Unit
              </label>
              <select
                id="goods-unit"
                value={weightUnit}
                onChange={(e) => setWeightUnit(e.target.value as typeof weightUnit)}
                className="flex h-8 w-full rounded-md border border-line bg-input px-2.5 text-[13px] text-ink shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-rail/40"
              >
                <option value="tons">Tons</option>
                <option value="kg">Kilograms</option>
                <option value="boxes">Boxes</option>
                <option value="pallets">Pallets</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <label htmlFor="goods-handling" className="mb-1 block text-xs font-medium text-ink">
                Special Handling Requirements
              </label>
              <Input
                id="goods-handling"
                value={specialHandling}
                onChange={(e) => setSpecialHandling(e.target.value)}
                placeholder="e.g. Fragile, keep dry, no stacking"
              />
            </div>
          </PanelContent>
        </Panel>

        {/* 6. Financial Information */}
        <Panel>
          <PanelHeader>
            <div>
              <PanelTitle>Financial Information</PanelTitle>
              <PanelDescription>Leave freight revenue blank if unbilled — missing values are never stored as zero.</PanelDescription>
            </div>
          </PanelHeader>
          <PanelContent className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="fin-revenue" className="mb-1 block text-xs font-medium text-ink">
                Freight Revenue (INR) <span className="font-normal text-ink-tertiary">(optional)</span>
              </label>
              <Input
                id="fin-revenue"
                type="number"
                min="0"
                value={tripRevenue}
                onChange={(e) => setTripRevenue(e.target.value)}
                placeholder="Leave blank if unbilled"
              />
              {fieldError('tripRevenue')}
            </div>
            <div>
              <label htmlFor="fin-status" className="mb-1 block text-xs font-medium text-ink">
                Payment Status
              </label>
              <select
                id="fin-status"
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                className="flex h-8 w-full rounded-md border border-line bg-input px-2.5 text-[13px] text-ink shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-rail/40"
              >
                <option value="not_billed">Not Billed</option>
                <option value="pending">Pending</option>
                <option value="partial">Partial</option>
                <option value="paid">Paid</option>
              </select>
            </div>
          </PanelContent>
        </Panel>
      </div>
    </form>
  )
}
