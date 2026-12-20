import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { AppProvider } from '@/context/app-context'
import { ToastProvider } from '@/components/motion'
import { AppShell } from '@/components/layout/AppShell'
import { DashboardPage } from '@/pages/DashboardPage'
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

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AppProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<AppShell />}>
                <Route index element={<DashboardPage />} />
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
      </ToastProvider>
    </MotionConfig>
  )
}
