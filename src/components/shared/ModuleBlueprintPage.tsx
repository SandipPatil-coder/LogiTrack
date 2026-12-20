import { Link } from 'react-router-dom'
import { ArrowLeft, CheckSquare, ClipboardList } from 'lucide-react'
import { Panel, PanelContent, PanelHeader, PanelTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

interface ModuleBlueprintPageProps {
  title: string
  subtitle: string
  phaseLabel?: string
  plannedCapabilities: string[]
  questionsToConfirm: string[]
}

/**
 * Transparent module blueprint rendered for core modules pending business-workflow
 * confirmation in Phase 5. Avoids fake buttons or invented company rules.
 */
export function ModuleBlueprintPage({
  title,
  subtitle,
  phaseLabel = 'Phase 5 — Pending workflow confirmation',
  plannedCapabilities,
  questionsToConfirm,
}: ModuleBlueprintPageProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-[-0.02em] text-ink">
              {title}
            </h1>
            <Badge variant="info">{phaseLabel}</Badge>
          </div>
          <p className="mt-1 text-[13px] text-ink-secondary">{subtitle}</p>
        </div>

        <Button asChild variant="secondary">
          <Link to="/">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Command Center
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <PanelHeader>
            <div className="flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
              <PanelTitle>Planned Module Scope</PanelTitle>
            </div>
          </PanelHeader>
          <PanelContent>
            <ul className="space-y-2.5 text-[13px] text-ink">
              {plannedCapabilities.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-status-info"
                    aria-hidden="true"
                  />
                  <span className="leading-5 text-ink-secondary">{item}</span>
                </li>
              ))}
            </ul>
          </PanelContent>
        </Panel>

        <Panel>
          <PanelHeader>
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-status-warning" aria-hidden="true" />
              <PanelTitle>Business Rules to Confirm Before Build</PanelTitle>
            </div>
          </PanelHeader>
          <PanelContent>
            <p className="mb-3 text-xs text-ink-secondary">
              To avoid inventing workflows your company does not use, please confirm these details before we implement this module:
            </p>
            <ol className="space-y-2.5 text-[13px]">
              {questionsToConfirm.map((q, index) => (
                <li key={q} className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border border-line bg-surface-subtle font-mono text-[11px] font-medium text-ink-secondary tabular-nums">
                    {index + 1}
                  </span>
                  <span className="leading-5 text-ink">{q}</span>
                </li>
              ))}
            </ol>
          </PanelContent>
        </Panel>
      </div>
    </div>
  )
}
