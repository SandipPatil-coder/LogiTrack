import * as React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Panel, PanelContent, PanelDescription, PanelHeader, PanelTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { ProgressButton, useToast, type ActionState } from '@/components/motion'
import { useApp } from '@/context/app-context'
import { generateNextDriverId } from '@/lib/fleet'

export function DriverCreatePage() {
  const navigate = useNavigate()
  const { drivers, createDriver } = useApp()
  const { toast } = useToast()

  const defaultId = React.useMemo(() => generateNextDriverId(drivers), [drivers])

  const [fullName, setFullName] = React.useState('')
  const [driverId, setDriverId] = React.useState(defaultId)
  const [phone, setPhone] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [address, setAddress] = React.useState('')
  const [licenseNumber, setLicenseNumber] = React.useState('')
  const [licenseCategory, setLicenseCategory] = React.useState('HMV')
  const [licenseExpiryDate, setLicenseExpiryDate] = React.useState('')
  const [joiningDate, setJoiningDate] = React.useState('')
  const [emergencyContact, setEmergencyContact] = React.useState('')
  const [notes, setNotes] = React.useState('')
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [submitState, setSubmitState] = React.useState<ActionState>('idle')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitState === 'loading') return
    const next: Record<string, string> = {}
    if (!fullName.trim()) next.fullName = 'Driver full name is required.'
    if (!phone.trim()) next.phone = 'Contact number is required.'
    if (!licenseNumber.trim()) next.licenseNumber = 'Driving licence number is required.'
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Enter a valid email address.'
    }

    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSubmitState('loading')
    await new Promise((r) => window.setTimeout(r, 340))

    const created = createDriver({
      fullName,
      id: driverId,
      phone,
      email,
      address,
      licenseNumber,
      licenseCategory,
      licenseExpiryDate,
      joiningDate,
      emergencyContact,
      notes,
    })

    setSubmitState('success')
    toast({
      variant: 'success',
      title: `Driver ${created.fullName} registered`,
      description: `Added to roster as ${created.id}.`,
    })
    window.setTimeout(() => navigate(`/drivers/${encodeURIComponent(created.id)}`), 420)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pb-8" noValidate>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            to="/drivers"
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Drivers
          </Link>
          <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-ink">
            Register Driver
          </h1>
          <p className="mt-0.5 text-[13px] text-ink-secondary">
            Only collect operational and compliance details required for dispatch.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button asChild variant="secondary">
            <Link to="/drivers">Cancel</Link>
          </Button>
          <ProgressButton type="submit" state={submitState} loadingLabel="Saving…" successLabel="Saved">
            Save Driver
          </ProgressButton>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <PanelHeader>
            <div>
              <PanelTitle>Contact &amp; Employment</PanelTitle>
              <PanelDescription>Basic identity and operational contact details.</PanelDescription>
            </div>
          </PanelHeader>
          <PanelContent className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="drv-name" className="mb-1 block text-xs font-medium text-ink">
                Full Name <span className="text-status-danger">*</span>
              </label>
              <Input id="drv-name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Driver full name" />
              {errors.fullName && <p className="mt-1 text-[11.5px] text-status-danger">{errors.fullName}</p>}
            </div>
            <div>
              <label htmlFor="drv-id" className="mb-1 block text-xs font-medium text-ink">Driver ID</label>
              <Input id="drv-id" value={driverId} onChange={(e) => setDriverId(e.target.value)} className="font-mono" />
            </div>
            <div>
              <label htmlFor="drv-phone" className="mb-1 block text-xs font-medium text-ink">
                Contact Number <span className="text-status-danger">*</span>
              </label>
              <Input id="drv-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 …" />
              {errors.phone && <p className="mt-1 text-[11.5px] text-status-danger">{errors.phone}</p>}
            </div>
            <div>
              <label htmlFor="drv-email" className="mb-1 block text-xs font-medium text-ink">Email (optional)</label>
              <Input id="drv-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Optional" />
              {errors.email && <p className="mt-1 text-[11.5px] text-status-danger">{errors.email}</p>}
            </div>
            <div>
              <label htmlFor="drv-join" className="mb-1 block text-xs font-medium text-ink">Joining Date</label>
              <Input id="drv-join" type="date" value={joiningDate} onChange={(e) => setJoiningDate(e.target.value)} />
            </div>
            <div>
              <label htmlFor="drv-emerg" className="mb-1 block text-xs font-medium text-ink">Emergency Contact</label>
              <Input id="drv-emerg" value={emergencyContact} onChange={(e) => setEmergencyContact(e.target.value)} placeholder="Optional phone number" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="drv-addr" className="mb-1 block text-xs font-medium text-ink">Address (optional)</label>
              <Input id="drv-addr" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="City / area" />
            </div>
          </PanelContent>
        </Panel>

        <Panel>
          <PanelHeader>
            <div>
              <PanelTitle>Driving Licence &amp; Notes</PanelTitle>
              <PanelDescription>Used for operational eligibility warnings.</PanelDescription>
            </div>
          </PanelHeader>
          <PanelContent className="space-y-3.5">
            <div>
              <label htmlFor="drv-lic" className="mb-1 block text-xs font-medium text-ink">
                Licence Number <span className="text-status-danger">*</span>
              </label>
              <Input id="drv-lic" value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} placeholder="e.g. MH12-2019-00123" className="font-mono uppercase" />
              {errors.licenseNumber && <p className="mt-1 text-[11.5px] text-status-danger">{errors.licenseNumber}</p>}
            </div>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label htmlFor="drv-cat" className="mb-1 block text-xs font-medium text-ink">Licence Category</label>
                <Input id="drv-cat" value={licenseCategory} onChange={(e) => setLicenseCategory(e.target.value)} placeholder="HMV / LMV / HTV" />
              </div>
              <div>
                <label htmlFor="drv-exp" className="mb-1 block text-xs font-medium text-ink">Licence Expiry Date</label>
                <Input id="drv-exp" type="date" value={licenseExpiryDate} onChange={(e) => setLicenseExpiryDate(e.target.value)} />
              </div>
            </div>
            <div>
              <label htmlFor="drv-notes" className="mb-1 block text-xs font-medium text-ink">Notes</label>
              <Input id="drv-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Route experience, shift preference, or remarks" />
            </div>
          </PanelContent>
        </Panel>
      </div>
    </form>
  )
}
