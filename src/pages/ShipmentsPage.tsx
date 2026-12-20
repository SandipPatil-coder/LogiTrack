import * as React from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Map as MapIcon, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { RecentShipmentsTable } from '@/components/dashboard/RecentShipmentsTable'
import { CreateShipmentDialog } from '@/components/dashboard/CreateShipmentDialog'
import { ShipmentDetailDrawer } from '@/components/dashboard/ShipmentDetailDrawer'
import { useToast } from '@/components/motion'
import { useApp } from '@/context/app-context'
import type { ShipmentFilterKey } from '@/components/dashboard/ShipmentMetricsStrip'
import type { Shipment } from '@/types/logistics'

export function ShipmentsPage() {
  const [searchParams] = useSearchParams()
  const { shipments } = useApp()
  const { toast } = useToast()
  const [statusFilter, setStatusFilter] = React.useState<ShipmentFilterKey>('all')
  const [createOpen, setCreateOpen] = React.useState(false)
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const searchQuery = searchParams.get('search') ?? ''

  const selectedShipment: Shipment | null = React.useMemo(
    () => shipments.find((s) => s.id === selectedId) ?? null,
    [shipments, selectedId]
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-ink">
              Shipments
            </h1>
            <Badge variant="neutral">Preview data</Badge>
          </div>
          <p className="mt-0.5 text-[13px] text-ink-secondary">
            Central consignment register. Compatible with multi-shipment trips and split-leg delivery workflows.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="secondary">
            <Link to="/live-map">
              <MapIcon className="h-3.5 w-3.5" />
              View on Map
            </Link>
          </Button>
          <Button type="button" onClick={() => setCreateOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Create Shipment
          </Button>
        </div>
      </div>

      <RecentShipmentsTable
        shipments={shipments}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onSelectShipment={(s) => setSelectedId(s.id)}
        initialSearch={searchQuery}
      />

      <CreateShipmentDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(id) => {
          toast({
            variant: 'success',
            title: `Shipment ${id} created`,
            description: 'Added to the pending dispatch queue.',
            action: { label: 'Inspect', onClick: () => setSelectedId(id) },
          })
        }}
      />

      <ShipmentDetailDrawer
        shipment={selectedShipment}
        open={Boolean(selectedShipment)}
        onOpenChange={(next) => {
          if (!next) setSelectedId(null)
        }}
      />
    </div>
  )
}
