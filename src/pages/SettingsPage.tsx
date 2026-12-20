import { Panel, PanelContent, PanelDescription, PanelHeader, PanelTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { HoldToConfirm, TapPillGlide, ToggleSquash, useToast } from '@/components/motion'
import { ROLE_LABELS } from '@/config/navigation'
import { useApp } from '@/context/app-context'
import type { UserRole } from '@/types/logistics'

const ROLE_OPTIONS: Array<{ value: UserRole; label: string }> = [
  { value: 'admin', label: ROLE_LABELS.admin },
  { value: 'operations_manager', label: 'Ops Manager' },
  { value: 'dispatcher', label: ROLE_LABELS.dispatcher },
  { value: 'accountant', label: ROLE_LABELS.accountant },
]

export function SettingsPage() {
  const {
    role,
    setRole,
    theme,
    toggleTheme,
    compactDensity,
    setCompactDensity,
    sidebarCollapsed,
    setSidebarCollapsed,
    resetSampleData,
  } = useApp()
  const { toast } = useToast()

  const handleReset = () => {
    resetSampleData()
    toast({
      variant: 'success',
      title: 'Sample data restored',
      description: 'Preview shipments, vehicles, drivers, and logs returned to default state.',
    })
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-ink">
            Settings
          </h1>
          <Badge variant="neutral">Local preview preferences</Badge>
        </div>
        <p className="mt-1 text-[13px] text-ink-secondary">
          Configure display density, sidebar behavior, and role visibility for this session.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <PanelHeader>
            <div>
              <PanelTitle>Interface Preferences</PanelTitle>
              <PanelDescription>
                Changes apply immediately across the workspace.
              </PanelDescription>
            </div>
          </PanelHeader>
          <PanelContent className="divide-y divide-line-subtle p-0">
            <div className="flex items-center justify-between gap-4 px-4 py-3.5">
              <div>
                <div className="text-[13px] font-medium text-ink">Dark mode</div>
                <div className="text-xs text-ink-secondary">
                  Low-glare graphite interface tuned for night-shift dispatch operations.
                </div>
              </div>
              <ToggleSquash
                label="Dark mode"
                checked={theme === 'dark'}
                onCheckedChange={() => toggleTheme()}
              />
            </div>

            <div className="flex items-center justify-between gap-4 px-4 py-3.5">
              <div>
                <div className="text-[13px] font-medium text-ink">Compact table rows</div>
                <div className="text-xs text-ink-secondary">
                  Reduces vertical padding in operational data tables for higher density.
                </div>
              </div>
              <ToggleSquash
                label="Compact table rows"
                checked={compactDensity}
                onCheckedChange={setCompactDensity}
              />
            </div>

            <div className="flex items-center justify-between gap-4 px-4 py-3.5">
              <div>
                <div className="text-[13px] font-medium text-ink">Collapsed sidebar rail</div>
                <div className="text-xs text-ink-secondary">
                  Keep desktop navigation compact as an icon rail with hover tooltips.
                </div>
              </div>
              <ToggleSquash
                label="Collapsed sidebar rail"
                checked={sidebarCollapsed}
                onCheckedChange={setSidebarCollapsed}
              />
            </div>
          </PanelContent>
        </Panel>

        <Panel>
          <PanelHeader>
            <div>
              <PanelTitle>Role Visibility Preview</PanelTitle>
              <PanelDescription>
                Inspect how sidebar navigation adapts per role before authentication is connected.
              </PanelDescription>
            </div>
          </PanelHeader>
          <PanelContent className="space-y-4">
            <TapPillGlide
              ariaLabel="Preview user role"
              layoutId="settings-role-pill"
              options={ROLE_OPTIONS}
              value={role}
              onChange={setRole}
              size="md"
              className="flex flex-wrap"
            />
            <p className="text-xs leading-5 text-ink-secondary">
              Currently previewing navigation as <strong className="text-ink">{ROLE_LABELS[role]}</strong>. Server-side role enforcement will be implemented alongside backend authentication.
            </p>
          </PanelContent>
        </Panel>

        <Panel className="lg:col-span-2">
          <PanelHeader>
            <div>
              <PanelTitle>Preview Session Data</PanelTitle>
              <PanelDescription>
                Hold-to-confirm protects against accidental resets of your in-session preview changes.
              </PanelDescription>
            </div>
          </PanelHeader>
          <PanelContent className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-[13px] text-ink-secondary">
              Restore all shipments, vehicles, drivers, and activity logs to the original sample dataset.
            </div>
            <HoldToConfirm
              label="Reset sample data"
              holdingLabel="Keep holding to reset…"
              completedLabel="Sample data restored"
              onConfirm={handleReset}
            />
          </PanelContent>
        </Panel>
      </div>
    </div>
  )
}
