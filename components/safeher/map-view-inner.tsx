'use client'

import 'leaflet/dist/leaflet.css'
import { useEffect } from 'react'
import { Circle, CircleMarker, MapContainer, TileLayer, Tooltip, useMap } from 'react-leaflet'
import type { MapViewProps } from './map-view'

function FitView({ center, points }: Pick<MapViewProps, 'center' | 'points'>) {
  const map = useMap()
  useEffect(() => {
    if (points && points.length > 0) {
      const all: [number, number][] = [[center.lat, center.lon], ...points.map((p) => [p.lat, p.lon] as [number, number])]
      map.fitBounds(all, { padding: [32, 32], maxZoom: 16 })
    } else {
      map.setView([center.lat, center.lon], Math.max(map.getZoom(), 15))
    }
  }, [map, center.lat, center.lon, points])
  return null
}

export default function MapViewInner({ center, accuracy, points, centerLabel, className }: MapViewProps) {
  return (
    <MapContainer
      center={[center.lat, center.lon]}
      zoom={15}
      scrollWheelZoom={false}
      className={className}
      attributionControl
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {accuracy ? (
        <Circle
          center={[center.lat, center.lon]}
          radius={accuracy}
          pathOptions={{ color: '#8b5cf6', fillColor: '#8b5cf6', fillOpacity: 0.12, weight: 1 }}
        />
      ) : null}
      <CircleMarker
        center={[center.lat, center.lon]}
        radius={9}
        pathOptions={{ color: '#ffffff', weight: 3, fillColor: '#7c3aed', fillOpacity: 1 }}
      >
        <Tooltip>{centerLabel ?? 'Selected location'}</Tooltip>
      </CircleMarker>
      {points?.map((p) => (
        <CircleMarker
          key={p.id}
          center={[p.lat, p.lon]}
          radius={8}
          pathOptions={{ color: '#ffffff', weight: 2, fillColor: '#2563eb', fillOpacity: 1 }}
        >
          <Tooltip>{p.label}</Tooltip>
        </CircleMarker>
      ))}
      <FitView center={center} points={points} />
    </MapContainer>
  )
}
