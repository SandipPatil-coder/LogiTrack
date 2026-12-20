import { apiRequest } from '@/lib/api'
import { isSupabaseConfigured } from '@/lib/supabase'
import type { MaintenanceRecord, Vehicle } from '@/types/logistics'

export const vehicleService = {
  isRemoteConnected(): boolean {
    return isSupabaseConfigured
  },
  async listRemote(): Promise<Vehicle[]> {
    if (!isSupabaseConfigured) throw new Error('Backend API is not connected yet.')
    return apiRequest<Vehicle[]>('/vehicles')
  },
  async createRemote(payload: Partial<Vehicle>): Promise<Vehicle> {
    if (!isSupabaseConfigured) throw new Error('Backend API is not connected yet.')
    return apiRequest<Vehicle>('/vehicles', { method: 'POST', body: JSON.stringify(payload) })
  },
  async addMaintenanceRemote(payload: Omit<MaintenanceRecord, 'id' | 'createdAt'>): Promise<MaintenanceRecord> {
    if (!isSupabaseConfigured) throw new Error('Backend API is not connected yet.')
    return apiRequest<MaintenanceRecord>(`/vehicles/${encodeURIComponent(payload.vehicleId)}/maintenance`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
}
