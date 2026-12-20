import L from 'leaflet'
import type { TrackedVehicleStatus } from '@/simulation/types'

export const VEHICLE_TRACK_META: Record<
  TrackedVehicleStatus,
  {
    label: string
    color: string
    badgeVariant: 'success' | 'warning' | 'danger' | 'info' | 'neutral'
    routeColor: string
    completedColor: string
  }
> = {
  in_transit: {
    label: 'In Transit',
    color: '#2d6f4e',
    badgeVariant: 'success',
    routeColor: '#6b7d8f',
    completedColor: '#2d6f4e',
  },
  at_pickup: {
    label: 'At Pickup',
    color: '#3f5f7a',
    badgeVariant: 'info',
    routeColor: '#6b7d8f',
    completedColor: '#3f5f7a',
  },
  at_delivery: {
    label: 'At Delivery',
    color: '#b47418',
    badgeVariant: 'warning',
    routeColor: '#b47418',
    completedColor: '#2d6f4e',
  },
  delayed: {
    label: 'Delayed',
    color: '#b13c3c',
    badgeVariant: 'danger',
    routeColor: '#b13c3c',
    completedColor: '#8d5353',
  },
  available: {
    label: 'Available',
    color: '#5f6c7b',
    badgeVariant: 'neutral',
    routeColor: '#7b8794',
    completedColor: '#5f6c7b',
  },
  completed: {
    label: 'Completed',
    color: '#2d6f4e',
    badgeVariant: 'success',
    routeColor: '#2d6f4e',
    completedColor: '#2d6f4e',
  },
}

export function createVehicleDivIcon(params: {
  status: TrackedVehicleStatus
  headingDeg: number
  selected: boolean
  label: string
  compact?: boolean
}): L.DivIcon {
  const { status, headingDeg, selected, label, compact = false } = params
  const meta = VEHICLE_TRACK_META[status]
  const size = compact ? 22 : selected ? 34 : 28
  const isMoving = status === 'in_transit' || status === 'at_pickup' || status === 'at_delivery'

  const html = `
    <div class="vehicle-marker-shell" style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;">
      ${
        selected
          ? `<span style="position:absolute;inset:-6px;border-radius:9999px;border:2px solid ${meta.color};opacity:0.45;"></span>`
          : ''
      }
      <div style="
        width:${size}px;
        height:${size}px;
        border-radius:9999px;
        background:${meta.color};
        border:2.5px solid #ffffff;
        box-shadow:0 2px 10px rgba(0,0,0,${selected ? '0.32' : '0.2'});
        display:flex;
        align-items:center;
        justify-content:center;
        transform:rotate(${isMoving || status === 'delayed' ? Math.round(headingDeg) : 0}deg);
      ">
        ${
          isMoving || status === 'delayed'
            ? `<svg width="${compact ? 11 : 13}" height="${compact ? 11 : 13}" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M8 2L13 13L8 10.4L3 13L8 2Z" fill="#ffffff"/>
              </svg>`
            : status === 'completed'
              ? `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M3.5 8.5L6.5 11.5L12.5 5" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>`
              : `<span style="width:7px;height:7px;border-radius:9999px;background:#ffffff;display:block;"></span>`
        }
      </div>
      ${
        !compact && selected
          ? `<div style="
              position:absolute;
              top:${size + 5}px;
              left:50%;
              transform:translateX(-50%);
              white-space:nowrap;
              background:#141a22;
              color:#ffffff;
              font-family:ui-monospace,SFMono-Regular,Menlo,monospace;
              font-size:10px;
              font-weight:600;
              padding:2px 6px;
              border-radius:4px;
              box-shadow:0 2px 6px rgba(0,0,0,0.28);
              border:1px solid rgba(255,255,255,0.18);
            ">${label}</div>`
          : ''
      }
    </div>
  `

  return L.divIcon({
    html,
    className: 'logitrack-vehicle-icon',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  })
}

export function createEndpointDivIcon(kind: 'origin' | 'destination'): L.DivIcon {
  const isOrigin = kind === 'origin'
  const fill = isOrigin ? '#2d6f4e' : '#1f2937'
  const ring = isOrigin ? 'rgba(45,111,78,0.22)' : 'rgba(31,41,55,0.22)'
  const label = isOrigin ? 'P' : 'D'

  return L.divIcon({
    html: `
      <div style="
        width:22px;height:22px;border-radius:6px;
        background:${fill};color:#ffffff;
        border:2px solid #ffffff;
        box-shadow:0 0 0 3px ${ring}, 0 2px 6px rgba(0,0,0,0.25);
        font-family:Inter,system-ui,sans-serif;
        font-size:10px;font-weight:700;
        display:flex;align-items:center;justify-content:center;
      ">${label}</div>
    `,
    className: 'logitrack-endpoint-icon',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  })
}

export function formatFreshnessLabel(lastUpdatedIso: string): string {
  const diffSec = Math.max(0, Math.round((Date.now() - new Date(lastUpdatedIso).getTime()) / 1000))
  if (diffSec < 5) return 'Just now'
  if (diffSec < 60) return `${diffSec}s ago`
  const mins = Math.round(diffSec / 60)
  if (mins < 60) return `${mins}m ago`
  return `${Math.round(mins / 60)}h ago`
}
