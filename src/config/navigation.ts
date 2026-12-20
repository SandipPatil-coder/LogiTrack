import type { LucideIcon } from 'lucide-react'
import {
  Activity,
  BarChart3,
  ClipboardList,
  GitBranch,
  LayoutDashboard,
  Package,
  ReceiptIndianRupee,
  Settings,
  ShieldCheck,
  Truck,
  Users,
  Wrench,
} from 'lucide-react'
import type { UserRole } from '@/types/logistics'

export interface NavItem {
  id: string
  label: string
  path: string
  icon: LucideIcon
  section: 'workspace' | 'operations' | 'administration'
  allowedRoles: UserRole[]
  description: string
  badgeKey?: 'alerts' | 'pendingShipments'
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrator',
  operations_manager: 'Operations Manager',
  dispatcher: 'Dispatcher',
  accountant: 'Accountant',
}

export const NAV_SECTIONS: Array<{
  id: NavItem['section']
  label: string
}> = [
  { id: 'workspace', label: 'Workspace' },
  { id: 'operations', label: 'Operations' },
  { id: 'administration', label: 'Administration' },
]

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/',
    icon: LayoutDashboard,
    section: 'workspace',
    allowedRoles: ['admin', 'operations_manager', 'dispatcher', 'accountant'],
    description: 'Operations Command Center overview',
  },
  {
    id: 'shipments',
    label: 'Shipments',
    path: '/shipments',
    icon: Package,
    section: 'workspace',
    allowedRoles: ['admin', 'operations_manager', 'dispatcher', 'accountant'],
    description: 'Central shipment register and lifecycle tracking',
    badgeKey: 'pendingShipments',
  },
  {
    id: 'vehicles',
    label: 'Vehicles',
    path: '/vehicles',
    icon: Truck,
    section: 'workspace',
    allowedRoles: ['admin', 'operations_manager', 'dispatcher'],
    description: 'Company-owned fleet inventory and readiness',
  },
  {
    id: 'drivers',
    label: 'Drivers',
    path: '/drivers',
    icon: Users,
    section: 'workspace',
    allowedRoles: ['admin', 'operations_manager', 'dispatcher'],
    description: 'Driver roster, availability, and compliance records',
  },
  {
    id: 'allocation',
    label: 'Vehicle Allocation',
    path: '/allocation',
    icon: GitBranch,
    section: 'workspace',
    allowedRoles: ['admin', 'operations_manager', 'dispatcher'],
    description: 'Match pending shipments with available vehicles and drivers',
  },
  {
    id: 'expenses',
    label: 'Trip Expenses',
    path: '/expenses',
    icon: ReceiptIndianRupee,
    section: 'operations',
    allowedRoles: ['admin', 'operations_manager', 'accountant'],
    description: 'Fuel, toll, allowance, and trip profitability ledger',
  },
  {
    id: 'maintenance',
    label: 'Maintenance & Documents',
    path: '/maintenance',
    icon: Wrench,
    section: 'operations',
    allowedRoles: ['admin', 'operations_manager'],
    description: 'Service schedules, repairs, insurance, permits, and expiry alerts',
    badgeKey: 'alerts',
  },
  {
    id: 'reports',
    label: 'Reports & Analytics',
    path: '/reports',
    icon: BarChart3,
    section: 'operations',
    allowedRoles: ['admin', 'operations_manager', 'accountant'],
    description: 'Operational performance, utilization, and financial reporting',
  },
  {
    id: 'activity',
    label: 'Activity Logs',
    path: '/activity',
    icon: Activity,
    section: 'administration',
    allowedRoles: ['admin', 'operations_manager'],
    description: 'Chronological audit trail of operational actions',
  },
  {
    id: 'users',
    label: 'User Management',
    path: '/users',
    icon: ShieldCheck,
    section: 'administration',
    allowedRoles: ['admin'],
    description: 'Accounts, role definitions, and access permissions',
  },
  {
    id: 'settings',
    label: 'Settings',
    path: '/settings',
    icon: Settings,
    section: 'administration',
    allowedRoles: ['admin', 'operations_manager', 'dispatcher', 'accountant'],
    description: 'Workspace preferences, alert thresholds, and preview controls',
  },
]

export const MODULE_ICON_FALLBACK = ClipboardList

export function getNavItemByPath(pathname: string): NavItem | undefined {
  if (pathname === '/') return NAV_ITEMS[0]
  return NAV_ITEMS.find((item) => item.path !== '/' && pathname.startsWith(item.path))
}
