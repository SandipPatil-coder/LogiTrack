import * as React from 'react'
import L from 'leaflet'
import type { TrackedVehicleRecord } from '@/simulation/types'
import {
  createEndpointDivIcon,
  createVehicleDivIcon,
  VEHICLE_TRACK_META,
} from './map-helpers'
import { cn } from '@/lib/utils'

interface FleetMapCanvasProps {
  vehicles: TrackedVehicleRecord[]
  selectedVehicleId?: string | null
  onSelectVehicle?: (vehicleId: string) => void
  onSelectShipmentFromPin?: (vehicleId: string, kind: 'origin' | 'destination') => void
  fitTrigger?: number
  fitMode?: 'fleet' | 'selected'
  compact?: boolean
  className?: string
}

const INDIA_CENTER: L.LatLngExpression = [20.4, 76.2]

function isValidLatLng(coords: [number, number] | null | undefined): coords is [number, number] {
  return Boolean(
    coords &&
      Number.isFinite(coords[0]) &&
      Number.isFinite(coords[1]) &&
      coords[0] >= -90 &&
      coords[0] <= 90 &&
      coords[1] >= -180 &&
      coords[1] <= 180
  )
}

/**
 * Reusable Leaflet + OpenStreetMap canvas engineered for smooth simulated fleet updates.
 * Markers and polylines are updated in place without rebuilding the map instance.
 */
export function FleetMapCanvas({
  vehicles,
  selectedVehicleId = null,
  onSelectVehicle,
  onSelectShipmentFromPin,
  fitTrigger = 0,
  fitMode = 'fleet',
  compact = false,
  className,
}: FleetMapCanvasProps) {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const mapRef = React.useRef<L.Map | null>(null)
  const vehicleMarkersRef = React.useRef<Map<string, L.Marker>>(new Map())
  const routeLayerRef = React.useRef<L.LayerGroup | null>(null)
  const endpointLayerRef = React.useRef<L.LayerGroup | null>(null)

  const onSelectVehicleRef = React.useRef(onSelectVehicle)
  const onSelectPinRef = React.useRef(onSelectShipmentFromPin)
  onSelectVehicleRef.current = onSelectVehicle
  onSelectPinRef.current = onSelectShipmentFromPin

  // Initialize Leaflet map once
  React.useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = L.map(containerRef.current, {
      center: INDIA_CENTER,
      zoom: compact ? 5 : 5,
      minZoom: 4,
      maxZoom: 18,
      zoomControl: !compact,
      scrollWheelZoom: !compact,
      attributionControl: true,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map)

    if (!compact) {
      map.zoomControl?.setPosition('bottomright')
    }

    routeLayerRef.current = L.layerGroup().addTo(map)
    endpointLayerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ pan: false })
    })
    resizeObserver.observe(containerRef.current)

    return () => {
      resizeObserver.disconnect()
      map.remove()
      mapRef.current = null
      vehicleMarkersRef.current.clear()
      routeLayerRef.current = null
      endpointLayerRef.current = null
    }
  }, [compact])

  // Update vehicle markers smoothly in place
  React.useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const markerMap = vehicleMarkersRef.current
    const activeIds = new Set<string>()

    for (const vehicle of vehicles) {
      if (!isValidLatLng(vehicle.currentPosition)) continue
      activeIds.add(vehicle.id)
      const isSelected = vehicle.id === selectedVehicleId
      const icon = createVehicleDivIcon({
        status: vehicle.status,
        headingDeg: vehicle.headingDeg,
        selected: isSelected,
        label: vehicle.registrationNumber,
        compact,
      })

      const existing = markerMap.get(vehicle.id)
      const tooltipText = `${vehicle.registrationNumber} · ${vehicle.driverName.replace(' (Demo)', '')} (${VEHICLE_TRACK_META[vehicle.status].label})`

      if (existing) {
        existing.setLatLng(vehicle.currentPosition)
        existing.setIcon(icon)
        existing.setZIndexOffset(isSelected ? 1000 : vehicle.status === 'delayed' ? 600 : 200)
        existing.setTooltipContent(tooltipText)
      } else {
        const marker = L.marker(vehicle.currentPosition, {
          icon,
          zIndexOffset: isSelected ? 1000 : vehicle.status === 'delayed' ? 600 : 200,
        })
        marker.bindTooltip(tooltipText, {
          direction: 'top',
          offset: [0, compact ? -10 : -14],
          opacity: 0.96,
        })
        marker.on('click', () => {
          onSelectVehicleRef.current?.(vehicle.id)
        })
        marker.addTo(map)
        markerMap.set(vehicle.id, marker)
      }
    }

    // Remove markers that are filtered out
    for (const [id, marker] of markerMap.entries()) {
      if (!activeIds.has(id)) {
        marker.remove()
        markerMap.delete(id)
      }
    }
  }, [vehicles, selectedVehicleId, compact])

  // Draw route polylines (completed vs remaining) and pickup/delivery markers
  React.useEffect(() => {
    const routeGroup = routeLayerRef.current
    const endpointGroup = endpointLayerRef.current
    if (!routeGroup || !endpointGroup) return

    routeGroup.clearLayers()
    endpointGroup.clearLayers()

    for (const vehicle of vehicles) {
      const validWaypoints = vehicle.routeWaypoints.filter(isValidLatLng)
      if (validWaypoints.length < 2) continue
      const isSelected = vehicle.id === selectedVehicleId
      const meta = VEHICLE_TRACK_META[vehicle.status]

      // Background subtle corridor lines for non-selected vehicles
      if (!isSelected) {
        L.polyline(validWaypoints, {
          color: vehicle.status === 'delayed' ? '#b13c3c' : '#64748b',
          weight: compact ? 1.5 : 1.75,
          opacity: compact ? 0.28 : 0.22,
          dashArray: vehicle.status === 'completed' ? undefined : '4 5',
        }).addTo(routeGroup)
        continue
      }

      // Detailed completed vs remaining route segments for selected vehicle
      const validCompleted = vehicle.completedPath.filter(isValidLatLng)
      const validRemaining = vehicle.remainingPath.filter(isValidLatLng)
      if (validCompleted.length >= 2) {
        L.polyline(validCompleted, {
          color: meta.completedColor,
          weight: 4,
          opacity: 0.92,
        }).addTo(routeGroup)
      }
      if (validRemaining.length >= 2) {
        L.polyline(validRemaining, {
          color: meta.routeColor,
          weight: 3,
          opacity: 0.85,
          dashArray: '7 7',
        }).addTo(routeGroup)
      }

      // Origin & Destination markers
      const originCoords = validWaypoints[0]
      const destCoords = validWaypoints[validWaypoints.length - 1]

      const originMarker = L.marker(originCoords, {
        icon: createEndpointDivIcon('origin'),
        zIndexOffset: 500,
      }).bindTooltip(`Pickup: ${vehicle.originName}`, {
        direction: 'top',
        offset: [0, -12],
      })
      originMarker.on('click', () => onSelectPinRef.current?.(vehicle.id, 'origin'))
      originMarker.addTo(endpointGroup)

      const destMarker = L.marker(destCoords, {
        icon: createEndpointDivIcon('destination'),
        zIndexOffset: 500,
      }).bindTooltip(`Destination: ${vehicle.destinationName}`, {
        direction: 'top',
        offset: [0, -12],
      })
      destMarker.on('click', () => onSelectPinRef.current?.(vehicle.id, 'destination'))
      destMarker.addTo(endpointGroup)
    }
  }, [vehicles, selectedVehicleId, compact])

  // Fit bounds when requested or when preview initializes
  React.useEffect(() => {
    const map = mapRef.current
    if (!map) return

    if (fitMode === 'selected' && selectedVehicleId) {
      const target = vehicles.find((v) => v.id === selectedVehicleId)
      if (!target) return
      const validWaypoints = target.routeWaypoints.filter(isValidLatLng)
      if (validWaypoints.length >= 2) {
        map.fitBounds(L.latLngBounds(validWaypoints), {
          padding: [56, 56],
          maxZoom: 8,
          animate: true,
        })
      } else if (isValidLatLng(target.currentPosition)) {
        map.setView(target.currentPosition, 10, { animate: true })
      }
      return
    }

    const points: L.LatLngExpression[] = []
    for (const v of vehicles) {
      if (isValidLatLng(v.currentPosition)) points.push(v.currentPosition)
    }
    if (points.length > 0) {
      map.fitBounds(L.latLngBounds(points), {
        padding: compact ? [26, 26] : [48, 48],
        maxZoom: compact ? 6 : 7,
        animate: fitTrigger > 0,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitTrigger, fitMode, selectedVehicleId, compact])

  return (
    <div
      ref={containerRef}
      className={cn('logitrack-map h-full w-full', className)}
      aria-label="Live operations fleet map showing simulated vehicle positions"
    />
  )
}
