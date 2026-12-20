import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { AppProvider } from '@/context/app-context'
import { SimulationProvider } from '@/simulation/simulation-context'
import { ToastProvider } from '@/components/motion'
import { AppShell } from '@/components/layout/AppShell'
import { DashboardPage } from '@/pages/DashboardPage'
import { LiveOperationsMapPage } from '@/pages/LiveOperationsMapPage'
import { ShipmentsPage } from '@/pages/ShipmentsPage'
import { ShipmentCreatePage } from '@/pages/ShipmentCreatePage'
import { ShipmentDetailsPage } from '@/pages/ShipmentDetailsPage'
import { VehiclesPage } from '@/pages/VehiclesPage'
import { VehicleCreatePage } from '@/pages/VehicleCreatePage'
import { VehicleDetailsPage } from '@/pages/VehicleDetailsPage'
import { DriversPage } from '@/pages/DriversPage'
import { DriverCreatePage } from '@/pages/DriverCreatePage'
import { DriverDetailsPage } from '@/pages/DriverDetailsPage'
import {
  ActivityLogsPage,
  AllocationPage,
  ExpensesPage,
  MaintenancePage,
  ReportsPage,
  UsersPage,
} from '@/pages/ModulePages'
import { SettingsPage } from '@/pages/SettingsPage'

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AppProvider>
          <SimulationProvider>
            <BrowserRouter>
              <Routes>
                <Route element={<AppShell />}>
                  <Route index element={<DashboardPage />} />
                  <Route path="live-map" element={<LiveOperationsMapPage />} />
                  <Route path="shipments" element={<ShipmentsPage />} />
                  <Route path="shipments/new" element={<ShipmentCreatePage />} />
                  <Route path="shipments/:id" element={<ShipmentDetailsPage />} />
                  <Route path="vehicles" element={<VehiclesPage />} />
                  <Route path="vehicles/new" element={<VehicleCreatePage />} />
                  <Route path="vehicles/:id" element={<VehicleDetailsPage />} />
                  <Route path="drivers" element={<DriversPage />} />
                  <Route path="drivers/new" element={<DriverCreatePage />} />
                  <Route path="drivers/:id" element={<DriverDetailsPage />} />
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
          </SimulationProvider>
        </AppProvider>
      </ToastProvider>
    </MotionConfig>
  )
}
