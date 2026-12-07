import { useEffect, useMemo, useRef } from 'react'
import * as maptilersdk from '@maptiler/sdk'
import '@maptiler/sdk/dist/maptiler-sdk.css'
import { getRoutePath, getTransportMapStyle } from './mapUtils.js'

const VEHICLE_SYMBOLS = { plane: '✈', train: '🚆', bus: '🚌' }

export function createRouteFeatures(routes) {
  return routes.map((route) => ({
    type: 'Feature',
    properties: {
      id: route.trip.id,
      transport: route.trip.transport,
      color: getTransportMapStyle(route.trip.transport).color,
    },
    geometry: {
      type: 'LineString',
      // getRoutePath returns [latitude, longitude]; GeoJSON uses [longitude, latitude].
      // The intermediate points make rail and bus routes visibly follow a gentle curve.
      coordinates: getRoutePath(route).map(([latitude, longitude]) => [longitude, latitude]),
    },
  }))
}

function pointFeatures(routes) {
  return routes.flatMap((route) => {
    const color = getTransportMapStyle(route.trip.transport).color
    return [
      { type: 'Feature', properties: { id: route.trip.id, kind: 'Отправление', name: route.trip.originCity, color }, geometry: { type: 'Point', coordinates: [route.origin.coordinates[1], route.origin.coordinates[0]] } },
      { type: 'Feature', properties: { id: route.trip.id, kind: 'Прибытие', name: route.trip.destinationCity, color }, geometry: { type: 'Point', coordinates: [route.destination.coordinates[1], route.destination.coordinates[0]] } },
    ]
  })
}

function flyToRoute(map, route) {
  const [startLat, startLng] = route.origin.coordinates
  const [endLat, endLng] = route.destination.coordinates
  map.fitBounds([[startLng, startLat], [endLng, endLat]], {
    padding: 76,
    maxZoom: 5.5,
    duration: 1200,
    pitch: 42,
  })
}

export default function MapTilerGlobe({ routes, selectedId, onSelect, onHover }) {
  const mapElement = useRef(null)
  const mapRef = useRef(null)
  const callbacks = useRef({ onSelect, onHover })
  callbacks.current = { onSelect, onHover }
  const routesGeoJson = useMemo(() => ({ type: 'FeatureCollection', features: createRouteFeatures(routes) }), [routes])
  const pointsGeoJson = useMemo(() => ({ type: 'FeatureCollection', features: pointFeatures(routes) }), [routes])

  useEffect(() => {
    if (!mapElement.current || mapRef.current) return undefined
    maptilersdk.config.apiKey = import.meta.env.VITE_MAPTILER_API_KEY
    const map = new maptilersdk.Map({
      container: mapElement.current,
      style: maptilersdk.MapStyle.STREETS.LIGHT,
      projection: 'globe',
      center: [10, 35],
      zoom: 1.15,
      pitch: 0,
      terrain: true,
      terrainExaggeration: 1.1,
      navigationControl: false,
      geolocateControl: false,
      fullscreenControl: false,
      attributionControl: true,
    })
    mapRef.current = map
    map.addControl(new maptilersdk.NavigationControl({ visualizePitch: true }), 'top-right')

    map.on('load', () => {
      map.addSource('trip-routes', { type: 'geojson', data: routesGeoJson })
      map.addLayer({
        id: 'trip-routes-glow', type: 'line', source: 'trip-routes',
        paint: { 'line-color': ['get', 'color'], 'line-width': 8, 'line-opacity': 0.16, 'line-blur': 3 },
      })
      map.addLayer({
        id: 'trip-routes-plane', type: 'line', source: 'trip-routes',
        filter: ['==', ['get', 'transport'], 'plane'],
        paint: { 'line-color': ['get', 'color'], 'line-width': 3.5, 'line-opacity': 0.96 },
      })
      map.addLayer({
        id: 'trip-routes-train', type: 'line', source: 'trip-routes',
        filter: ['==', ['get', 'transport'], 'train'],
        paint: { 'line-color': ['get', 'color'], 'line-width': 4, 'line-opacity': 0.96, 'line-dasharray': [1.2, 2] },
      })
      map.addLayer({
        id: 'trip-routes-bus', type: 'line', source: 'trip-routes',
        filter: ['==', ['get', 'transport'], 'bus'],
        paint: { 'line-color': ['get', 'color'], 'line-width': 3.5, 'line-opacity': 0.96, 'line-dasharray': [3, 2.5] },
      })
      map.addSource('trip-points', { type: 'geojson', data: pointsGeoJson })
      map.addLayer({
        id: 'trip-points-halo', type: 'circle', source: 'trip-points',
        paint: { 'circle-radius': 11, 'circle-color': ['get', 'color'], 'circle-opacity': 0.2, 'circle-blur': 0.35 },
      })
      map.addLayer({
        id: 'trip-points', type: 'circle', source: 'trip-points',
        paint: { 'circle-radius': 6, 'circle-color': ['get', 'color'], 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 },
      })
      for (const layer of ['trip-routes-plane', 'trip-routes-train', 'trip-routes-bus', 'trip-points']) {
        map.on('click', layer, (event) => {
          const id = event.features?.[0]?.properties?.id
          const route = routes.find(({ trip }) => trip.id === id)
          if (route) callbacks.current.onSelect(route)
        })
        map.on('mouseenter', layer, () => { map.getCanvas().style.cursor = 'pointer' })
        map.on('mouseleave', layer, () => { map.getCanvas().style.cursor = ''; callbacks.current.onHover(null) })
        map.on('mousemove', layer, (event) => {
          const id = event.features?.[0]?.properties?.id
          callbacks.current.onHover(routes.find(({ trip }) => trip.id === id) ?? null)
        })
      }
      routes.forEach((route) => {
        const el = document.createElement('button')
        el.className = 'maptiler-vehicle'
        el.type = 'button'
        el.style.setProperty('--vehicle-color', getTransportMapStyle(route.trip.transport).color)
        el.textContent = VEHICLE_SYMBOLS[route.trip.transport] ?? VEHICLE_SYMBOLS.plane
        const style = getTransportMapStyle(route.trip.transport)
        const label = `${style.label}: ${route.trip.originCity} — ${route.trip.destinationCity} · ${route.trip.date} · ${route.trip.time || 'Время не указано'}`
        el.setAttribute('aria-label', label)
        el.title = label
        el.addEventListener('click', () => callbacks.current.onSelect(route))
        el.addEventListener('mouseenter', () => callbacks.current.onHover(route))
        el.addEventListener('mouseleave', () => callbacks.current.onHover(null))
        el.addEventListener('focus', () => callbacks.current.onHover(route))
        el.addEventListener('blur', () => callbacks.current.onHover(null))
        new maptilersdk.Marker({ element: el, anchor: 'center' })
          .setLngLat([(route.origin.coordinates[1] + route.destination.coordinates[1]) / 2, (route.origin.coordinates[0] + route.destination.coordinates[0]) / 2])
          .addTo(map)
      })
    })
    return () => { map.remove(); mapRef.current = null }
  }, []) // MapTiler owns its WebGL lifecycle; data updates are handled below.

  useEffect(() => {
    const map = mapRef.current
    const source = map?.getSource('trip-routes')
    if (source) source.setData(routesGeoJson)
    const pointSource = map?.getSource('trip-points')
    if (pointSource) pointSource.setData(pointsGeoJson)
  }, [routesGeoJson, pointsGeoJson])

  useEffect(() => {
    const route = routes.find(({ trip }) => trip.id === selectedId)
    if (mapRef.current?.loaded() && route) flyToRoute(mapRef.current, route)
  }, [routes, selectedId])

  return <div ref={mapElement} className="trip-maptiler" data-testid="maptiler-globe" />
}
