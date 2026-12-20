import type { LucideIcon } from 'lucide-react'
import {
  Activity,
  BarChart3,
  ClipboardList,
  GitBranch,
  LayoutDashboard,
  Map as MapIcon,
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
  admin: 'Admin',
  manager: 'Manager',
  office_employee: 'Office Employee',
  driver: 'Driver',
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
    allowedRoles: ['admin', 'manager', 'office_employee', 'driver'],
    description: 'Operations Command Center overview',
  },
  {
    id: 'live-map',
    label: 'Live Operations Map',
    path: '/live-map',
    icon: MapIcon,
    section: 'workspace',
    allowedRoles: ['admin', 'manager', 'office_employee', 'driver'],
    description: 'Simulated live fleet tracking and route monitoring',
  },
  {
    id: 'shipments',
    label: 'Shipments',
    path: '/shipments',
    icon: Package,
    section: 'workspace',
    allowedRoles: ['admin', 'manager', 'office_employee', 'driver'],
    description: 'Central shipment register and lifecycle tracking',
    badgeKey: 'pendingShipments',
  },
  {
    id: 'vehicles',
    label: 'Vehicles',
    path: '/vehicles',
    icon: Truck,
    section: 'workspace',
    allowedRoles: ['admin', 'manager', 'office_employee'],
    description: 'Company-owned fleet inventory and readiness',
  },
  {
    id: 'drivers',
    label: 'Drivers',
    path: '/drivers',
    icon: Users,
    section: 'workspace',
    allowedRoles: ['admin', 'manager', 'office_employee'],
    description: 'Driver roster, availability, and compliance records',
  },
  {
    id: 'allocation',
    label: 'Vehicle Allocation',
    path: '/allocation',
    icon: GitBranch,
    section: 'workspace',
    allowedRoles: ['admin', 'manager', 'office_employee'],
    description: 'Flexible trip-wise allocation of vehicles, drivers, and shipments',
  },
  {
    id: 'expenses',
    label: 'Trip Expenses',
    path: '/expenses',
    icon: ReceiptIndianRupee,
    section: 'operations',
    allowedRoles: ['admin', 'manager', 'office_employee'],
    description: 'Revenue, expenses, driver advances, and trip settlements',
  },
  {
    id: 'maintenance',
    label: 'Maintenance & Documents',
    path: '/maintenance',
    icon: Wrench,
    section: 'operations',
    allowedRoles: ['admin', 'manager', 'office_employee'],
    description: 'Service schedules, repairs, insurance, permits, and expiry warnings',
    badgeKey: 'alerts',
  },
  {
    id: 'reports',
    label: 'Reports & Analytics',
    path: '/reports',
    icon: BarChart3,
    section: 'operations',
    allowedRoles: ['admin', 'manager'],
    description: 'Operational performance, utilization, and financial reporting',
  },
  {
    id: 'activity',
    label: 'Activity Logs',
    path: '/activity',
    icon: Activity,
    section: 'administration',
    allowedRoles: ['admin', 'manager'],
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
    allowedRoles: ['admin', 'manager', 'office_employee', 'driver'],
    description: 'Workspace preferences, alert thresholds, and preview controls',
  },
]

export const MODULE_ICON_FALLBACK = ClipboardList

export function getNavItemByPath(pathname: string): NavItem | undefined {
  if (pathname === '/') return NAV_ITEMS[0]
  return NAV_ITEMS.find((item) => item.path !== '/' && pathname.startsWith(item.path))
}
