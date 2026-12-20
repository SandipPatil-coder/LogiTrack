import { apiRequest } from '@/lib/api'
import { isSupabaseConfigured } from '@/lib/supabase'
import type { Driver } from '@/types/logistics'

export const driverService = {
  isRemoteConnected(): boolean {
    return isSupabaseConfigured
  },
  async listRemote(): Promise<Driver[]> {
    if (!isSupabaseConfigured) throw new Error('Backend API is not connected yet.')
    return apiRequest<Driver[]>('/drivers')
  },
  async createRemote(payload: Partial<Driver>): Promise<Driver> {
    if (!isSupabaseConfigured) throw new Error('Backend API is not connected yet.')
    return apiRequest<Driver>('/drivers', { method: 'POST', body: JSON.stringify(payload) })
  },
}
