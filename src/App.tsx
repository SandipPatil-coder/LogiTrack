import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { AppProvider } from '@/context/app-context'
import { AppShell } from '@/components/layout/AppShell'
import {
  ActivityLogsPage,
  AllocationPage,
  DriversPage,
  ExpensesPage,
  MaintenancePage,
  ReportsPage,
  ShipmentsPage,
  UsersPage,
  VehiclesPage,
} from '@/pages/ModulePages'
import { SettingsPage } from '@/pages/SettingsPage'

function DashboardPlaceholder() {
  return (
    <div className="rounded-lg border border-line bg-surface p-6 shadow-panel">
      <h1 className="text-lg font-semibold text-ink">Operations Command Center</h1>
      <p className="mt-1 text-[13px] text-ink-secondary">
        Application shell verified. Dashboard implementation is next.
      </p>
    </div>
  )
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AppShell />}>
              <Route index element={<DashboardPlaceholder />} />
              <Route path="shipments" element={<ShipmentsPage />} />
              <Route path="vehicles" element={<VehiclesPage />} />
              <Route path="drivers" element={<DriversPage />} />
              <Route path="allocation" element={<AllocationPage />} />
              <Route path="expenses" element={<ExpensesPage />} />
              <Route path="maintenance" element={<MaintenancePage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="activity" element={<ActivityLogsPage />} />
              <Route path="users" element={<UsersPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AppProvider>
    </MotionConfig>
  )
}
