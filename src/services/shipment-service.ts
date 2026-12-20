import { apiRequest } from '@/lib/api'
import { isSupabaseConfigured } from '@/lib/supabase'
import type { Shipment, ShipmentStatus } from '@/types/logistics'

/**
 * Supabase-ready shipment data service boundary.
 * When backend API & `.env.local` credentials are configured, operations can
 * switch cleanly to `/api/shipments` without changing UI components.
 */
export const shipmentService = {
  isRemoteConnected(): boolean {
    return isSupabaseConfigured
  },

  async listRemote(): Promise<Shipment[]> {
    if (!isSupabaseConfigured) {
      throw new Error('Backend API is not connected yet.')
    }
    return apiRequest<Shipment[]>('/shipments')
  },

  async createRemote(payload: Partial<Shipment>): Promise<Shipment> {
    if (!isSupabaseConfigured) {
      throw new Error('Backend API is not connected yet.')
    }
    return apiRequest<Shipment>('/shipments', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async updateStatusRemote(
    shipmentId: string,
    status: ShipmentStatus,
    note?: string
  ): Promise<Shipment> {
    if (!isSupabaseConfigured) {
      throw new Error('Backend API is not connected yet.')
    }
    return apiRequest<Shipment>(`/shipments/${encodeURIComponent(shipmentId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note }),
    })
  },
}
