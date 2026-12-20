import { Panel, PanelContent, PanelDescription, PanelHeader, PanelTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { HoldToConfirm, TapPillGlide, ToggleSquash, useToast } from '@/components/motion'
import { ROLE_LABELS } from '@/config/navigation'
import { useApp } from '@/context/app-context'
import { useSimulation } from '@/simulation/simulation-context'
import { isSupabaseConfigured } from '@/lib/supabase'
import type { UserRole } from '@/types/logistics'

const ROLE_OPTIONS: Array<{ value: UserRole; label: string }> = [
  { value: 'admin', label: ROLE_LABELS.admin },
  { value: 'manager', label: ROLE_LABELS.manager },
  { value: 'office_employee', label: ROLE_LABELS.office_employee },
  { value: 'driver', label: ROLE_LABELS.driver },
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
  const { resetSimulation } = useSimulation()
  const { toast } = useToast()

  return (
    <div className="space-y-5">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-ink">
            Settings
          </h1>
          <Badge variant={isSupabaseConfigured ? 'success' : 'neutral'}>
            {isSupabaseConfigured ? 'Supabase configured' : 'Local preview configuration'}
          </Badge>
        </div>
        <p className="mt-0.5 text-[13px] text-ink-secondary">
          Manage appearance, navigation density, demo simulation, and system integration settings.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Appearance */}
        <Panel>
          <PanelHeader>
            <div>
              <PanelTitle>Appearance</PanelTitle>
              <PanelDescription>
                Both themes use dedicated high-contrast surface and navigation tokens.
              </PanelDescription>
            </div>
          </PanelHeader>
          <PanelContent className="divide-y divide-line-subtle p-0">
            <div className="flex items-center justify-between gap-4 px-4 py-3.5">
              <div>
                <div className="text-[13px] font-medium text-ink">Dark theme (Control Tower)</div>
                <div className="text-xs text-ink-secondary">
                  Graphite dark workspace tuned for night-shift monitoring and low glare.
                </div>
              </div>
              <ToggleSquash
                label="Dark theme"
                checked={theme === 'dark'}
                onCheckedChange={() => toggleTheme()}
              />
            </div>

            <div className="flex items-center justify-between gap-4 px-4 py-3.5">
              <div>
                <div className="text-[13px] font-medium text-ink">Compact table rows</div>
                <div className="text-xs text-ink-secondary">
                  Increases operational row density across shipments, vehicles, and drivers.
                </div>
              </div>
              <ToggleSquash
                label="Compact table rows"
                checked={compactDensity}
                onCheckedChange={setCompactDensity}
              />
            </div>
          </PanelContent>
        </Panel>

        {/* Navigation Preferences */}
        <Panel>
          <PanelHeader>
            <div>
              <PanelTitle>Navigation Preferences</PanelTitle>
              <PanelDescription>
                Adjust desktop sidebar width and workspace controls.
              </PanelDescription>
            </div>
          </PanelHeader>
          <PanelContent className="divide-y divide-line-subtle p-0">
            <div className="flex items-center justify-between gap-4 px-4 py-3.5">
              <div>
                <div className="text-[13px] font-medium text-ink">Collapsed icon rail</div>
                <div className="text-xs text-ink-secondary">
                  Maximize map and table width with hover-label tooltips on desktop.
                </div>
              </div>
              <ToggleSquash
                label="Collapsed icon rail"
                checked={sidebarCollapsed}
                onCheckedChange={setSidebarCollapsed}
              />
            </div>
            <div className="flex items-center justify-between gap-4 px-4 py-3.5">
              <div>
                <div className="text-[13px] font-medium text-ink">Global search shortcut</div>
                <div className="text-xs text-ink-secondary">
                  Jump straight into the header search bar from anywhere.
                </div>
              </div>
              <kbd className="rounded-sm border border-line bg-surface-subtle px-2 py-1 font-mono text-[11px] font-medium text-ink">
                Ctrl + K
              </kbd>
            </div>
          </PanelContent>
        </Panel>

        {/* Role preview (clearly labeled as preview-only, not real auth) */}
        <Panel>
          <PanelHeader>
            <div>
              <PanelTitle>Role Visibility Preview</PanelTitle>
              <PanelDescription>
                UI-only preview until Supabase Auth &amp; backend JWT verification are connected.
              </PanelDescription>
            </div>
          </PanelHeader>
          <PanelContent className="space-y-3">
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
              Previewing sidebar visibility as <strong className="text-ink">{ROLE_LABELS[role]}</strong>. This switcher does <strong className="text-ink">not</strong> grant real permissions — real security will be enforced by Express JWKS verification and Supabase RLS.
            </p>
          </PanelContent>
        </Panel>

        {/* System Status & Policies */}
        <Panel>
          <PanelHeader>
            <div>
              <PanelTitle>System Configuration</PanelTitle>
              <PanelDescription>
                Active integration state and configurable company policies.
              </PanelDescription>
            </div>
          </PanelHeader>
          <PanelContent className="space-y-2.5 text-[12.5px]">
            <div className="flex items-center justify-between">
              <span className="text-ink-secondary">Supabase Frontend Client</span>
              <Badge variant={isSupabaseConfigured ? 'success' : 'warning'}>
                {isSupabaseConfigured ? 'Configured' : 'Keys pending (.env.local)'}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-secondary">GPS Tracking Source</span>
              <Badge variant="warning">Simulated Demo Feed</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-secondary">Expired Document Policy</span>
              <Badge variant="info">Warn Only (TBD)</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-secondary">Shipments ↔ Trips Model</span>
              <Badge variant="neutral">Many-to-Many Ready</Badge>
            </div>
          </PanelContent>
        </Panel>

        {/* Reset Demo State */}
        <Panel className="lg:col-span-2">
          <PanelHeader>
            <div>
              <PanelTitle>Demonstration Data Reset</PanelTitle>
              <PanelDescription>
                Hold-to-confirm prevents accidental resets of preview records and simulated vehicle positions.
              </PanelDescription>
            </div>
          </PanelHeader>
          <PanelContent className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-[13px] text-ink-secondary">
              Restore both operational preview records and simulated fleet route positions to their initial state.
            </div>
            <HoldToConfirm
              label="Reset preview & simulation"
              holdingLabel="Keep holding to reset…"
              completedLabel="Reset complete"
              onConfirm={() => {
                resetSampleData()
                resetSimulation()
                toast({
                  variant: 'success',
                  title: 'Preview & simulation reset',
                  description: 'All sample records and moving demo vehicles returned to start positions.',
                })
              }}
            />
          </PanelContent>
        </Panel>
      </div>
    </div>
  )
}
