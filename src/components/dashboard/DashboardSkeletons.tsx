import { Panel } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function DashboardSkeleton() {
  return (
    <div className="space-y-4" aria-label="Loading dashboard data">
      {/* Metrics strip skeleton */}
      <div className="grid grid-cols-2 divide-x divide-y divide-line-subtle rounded-lg border border-line bg-surface sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="space-y-2 px-4 py-3.5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-7 w-10" />
            <Skeleton className="h-2.5 w-24" />
          </div>
        ))}
      </div>

      {/* Operational Health skeleton */}
      <Panel className="divide-y divide-line-subtle">
        <div className="flex items-center justify-between px-4 py-3">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-6 w-56" />
        </div>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 px-4 py-3">
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-64" />
              <Skeleton className="h-3 w-96 max-w-full" />
            </div>
            <Skeleton className="h-7 w-28 shrink-0" />
          </div>
        ))}
      </Panel>

      {/* Table skeleton */}
      <Panel className="divide-y divide-line-subtle">
        <div className="flex items-center justify-between px-4 py-3">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-7 w-64" />
        </div>
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 px-4 py-3">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-5 w-16" />
          </div>
        ))}
      </Panel>
    </div>
  )
}
