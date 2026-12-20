import { ModuleBlueprintPage } from '@/components/shared/ModuleBlueprintPage'

export function AllocationPage() {
  return (
    <ModuleBlueprintPage
      title="Vehicle Allocation"
      subtitle="Assign available company vehicles and drivers to pending shipments safely."
      plannedCapabilities={[
        'Queue of unassigned shipments matched against available vehicles and drivers.',
        'Prevent double-booking of vehicles or drivers already assigned to overlapping trips.',
        'Capacity checks comparing shipment weight against vehicle rated capacity.',
      ]}
      questionsToConfirm={[
        'Who is authorized to approve or override a vehicle allocation?',
        'Can a single vehicle carry multiple shipments simultaneously (LTL consolidation)?',
      ]}
    />
  )
}

export function ExpensesPage() {
  return (
    <ModuleBlueprintPage
      title="Trip Expenses"
      subtitle="Expense capture, billing revenue pairing, and trip-level profitability ledger."
      plannedCapabilities={[
        'Record fuel, tolls, driver allowance, loading/unloading, and miscellaneous expenses per trip.',
        'Pair recorded trip revenue against expenses with explicit missing-data warnings.',
        'Approval workflow and receipt attachment support.',
      ]}
      questionsToConfirm={[
        'How are driver advances and trip settlements handled today?',
        'Who enters freight billing amounts and approves expense entries?',
        'What expense categories and tax fields (e.g. GST) must be captured?',
      ]}
    />
  )
}

export function MaintenancePage() {
  return (
    <ModuleBlueprintPage
      title="Maintenance & Documents"
      subtitle="Preventive maintenance schedules, repair logs, and vehicle/driver document compliance."
      plannedCapabilities={[
        'Schedule service intervals by odometer reading or calendar date.',
        'Record workshop invoices, downtime dates, and parts replaced.',
        'Centralized expiry dashboard for insurance, fitness certificates, permits, PUC, and licenses.',
      ]}
      questionsToConfirm={[
        'What service intervals (km or months) trigger preventive maintenance for each vehicle class?',
        'How many days before document expiry should reminders escalate from warning to critical?',
      ]}
    />
  )
}

export function ReportsPage() {
  return (
    <ModuleBlueprintPage
      title="Reports & Analytics"
      subtitle="Operational summaries covering on-time delivery, delay causes, fleet utilization, and trip margins."
      plannedCapabilities={[
        'Exportable CSV / printable operational summaries over custom date ranges.',
        'On-time delivery vs delayed trend breakdowns backed strictly by completed trip records.',
        'Vehicle-wise and route-wise expense & margin summaries where financial data is complete.',
      ]}
      questionsToConfirm={[
        'Which weekly or monthly reports does management review first?',
        'Are there specific export formats (CSV, Excel, PDF) required for accounting or clients?',
      ]}
    />
  )
}

export function ActivityLogsPage() {
  return (
    <ModuleBlueprintPage
      title="Activity Logs"
      subtitle="Chronological audit trail of shipment edits, allocations, status updates, and expense changes."
      plannedCapabilities={[
        'Searchable audit log recording actor, role, timestamp, record ID, and summary of change.',
        'Filter by module (Shipments, Fleet, Expenses, Users) and date range.',
      ]}
      questionsToConfirm={[
        'How long must operational audit logs be retained for internal accountability?',
      ]}
    />
  )
}

export function UsersPage() {
  return (
    <ModuleBlueprintPage
      title="User Management"
      subtitle="Staff accounts, role-based access permissions, and account status controls."
      plannedCapabilities={[
        'Invite, deactivate, and manage staff accounts across defined roles.',
        'Configure module-level permissions (view, create, edit, approve, delete).',
      ]}
      questionsToConfirm={[
        'Which roles exist in your company beyond Admin, Operations Manager, Dispatcher, and Accountant?',
        'Do you plan to use email/password login with a specific backend (e.g. Supabase, Node/Postgres, Firebase)?',
      ]}
    />
  )
}
