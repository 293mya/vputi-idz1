import { useEffect, useMemo, useRef, useState } from 'react'
import Globe from 'react-globe.gl'
import { getTransportMapStyle } from './mapUtils.js'

const EARTH_TEXTURE = 'https://unpkg.com/three-globe/example/img/earth-night.jpg'
const VEHICLE_SYMBOLS = { plane: '✈', train: '🚆', bus: '🚌' }

function routeLabel(route) {
  const style = getTransportMapStyle(route.trip.transport)
  return `${style.label}: ${route.trip.originCity} — ${route.trip.destinationCity} · ${route.trip.date} · ${route.trip.time || 'Время не указано'}`
}

function midpoint(route) {
  const [startLatitude, startLongitude] = route.origin.coordinates
  const [endLatitude, endLongitude] = route.destination.coordinates
  const longitudeDelta = ((endLongitude - startLongitude + 540) % 360) - 180
  return {
    lat: (startLatitude + endLatitude) / 2,
    lng: ((startLongitude + longitudeDelta / 2 + 540) % 360) - 180,
  }
}

function routeFocus(route) {
  return {
    lat: (route.origin.coordinates[0] + route.destination.coordinates[0]) / 2,
    lng: (route.origin.coordinates[1] + route.destination.coordinates[1]) / 2,
    altitude: 1.75,
  }
}

export default function TripGlobe({ routes, selectedId, onSelect, onHover }) {
  const globeRef = useRef(null)
  const containerRef = useRef(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const selectedRoute = routes.find(({ trip }) => trip.id === selectedId) ?? routes[0]
  const arcs = useMemo(() => routes.map((route) => {
    const style = getTransportMapStyle(route.trip.transport)
    return {
      route,
      startLat: route.origin.coordinates[0],
      startLng: route.origin.coordinates[1],
      endLat: route.destination.coordinates[0],
      endLng: route.destination.coordinates[1],
      color: style.color,
      dash: style.dashArray ? 0.28 : 1,
      dashGap: style.dashArray ? 0.18 : 0,
      animateTime: style.dashArray ? 2400 : 0,
      altitude: route.trip.transport === 'plane' ? 0.3 : 0.17,
    }
  }), [routes])
  const points = useMemo(() => routes.flatMap((route) => {
    const style = getTransportMapStyle(route.trip.transport)
    return [
      { route, kind: 'Отправление', name: route.trip.originCity, lat: route.origin.coordinates[0], lng: route.origin.coordinates[1], color: style.color },
      { route, kind: 'Прибытие', name: route.trip.destinationCity, lat: route.destination.coordinates[0], lng: route.destination.coordinates[1], color: style.color },
    ]
  }), [routes])
  const routeOverlays = useMemo(() => routes.flatMap((route) => {
    const style = getTransportMapStyle(route.trip.transport)
    return [
      {
        type: 'vehicle',
        route,
        ...midpoint(route),
        color: style.color,
        symbol: VEHICLE_SYMBOLS[route.trip.transport] ?? VEHICLE_SYMBOLS.plane,
        altitude: route.trip.transport === 'plane' ? 0.3 : 0.17,
        label: routeLabel(route),
      },
      {
        type: 'destination',
        route,
        lat: route.destination.coordinates[0],
        lng: route.destination.coordinates[1],
        altitude: 0.025,
        label: `Точка прибытия: ${route.trip.destinationCity}`,
      },
    ]
  }), [routes])

  useEffect(() => {
    const element = containerRef.current
    if (!element) return undefined
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.floor(entry.contentRect.width)
      setSize({ width, height: Math.min(510, Math.max(360, Math.floor(width * 0.72))) })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const controls = globeRef.current?.controls?.()
    if (!controls) return
    controls.enablePan = false
    controls.enableZoom = true
    controls.autoRotate = false
    controls.enableDamping = true
    controls.dampingFactor = 0.08
  }, [size.width])

  useEffect(() => {
    if (!selectedRoute || !globeRef.current) return
    globeRef.current.pointOfView(routeFocus(selectedRoute), 1100)
  }, [selectedRoute])

  return (
    <div className="trip-globe" ref={containerRef} data-testid="route-globe">
      {size.width > 0 && <Globe
        ref={globeRef}
        width={size.width}
        height={size.height}
        backgroundColor="#08131f"
        globeImageUrl={EARTH_TEXTURE}
        showAtmosphere
        atmosphereColor="#579dff"
        atmosphereAltitude={0.16}
        arcsData={arcs}
        arcStartLat="startLat"
        arcStartLng="startLng"
        arcEndLat="endLat"
        arcEndLng="endLng"
        arcColor="color"
        arcAltitude="altitude"
        arcStroke={(arc) => arc.route.trip.id === selectedRoute.trip.id ? 1.7 : 0.85}
        arcDashLength="dash"
        arcDashGap="dashGap"
        arcDashAnimateTime="animateTime"
        arcLabel={(arc) => `<b>${getTransportMapStyle(arc.route.trip.transport).label}</b><br/>${arc.route.trip.originCity} — ${arc.route.trip.destinationCity}<br/>${arc.route.trip.date} · ${arc.route.trip.time || 'Время не указано'}`}
        onArcClick={(arc) => onSelect(arc.route)}
        onArcHover={(arc) => onHover(arc?.route ?? null)}
        pointsData={points}
        pointLat="lat"
        pointLng="lng"
        pointColor="color"
        pointAltitude={0.015}
        pointRadius={(point) => point.route.trip.id === selectedRoute.trip.id ? 0.18 : 0.11}
        pointLabel={(point) => `<b>${point.kind}</b><br/>${point.name}`}
        onPointClick={(point) => onSelect(point.route)}
        onPointHover={(point) => onHover(point?.route ?? null)}
        htmlElementsData={routeOverlays}
        htmlLat="lat"
        htmlLng="lng"
        htmlAltitude="altitude"
        htmlElement={(overlay) => {
          const element = document.createElement('button')
          element.type = 'button'
          element.className = overlay.type === 'destination'
            ? 'globe-destination-pin'
            : `globe-vehicle globe-vehicle--${overlay.route.trip.transport}`
          element.setAttribute('aria-label', overlay.label)
          element.title = overlay.label
          if (overlay.type === 'destination') {
            const pin = document.createElement('span')
            pin.className = 'globe-destination-pin-shape'
            element.append(pin)
          } else {
            element.style.setProperty('--vehicle-color', overlay.color)
            element.textContent = overlay.symbol
          }
          element.addEventListener('click', () => onSelect(overlay.route))
          element.addEventListener('mouseenter', () => onHover(overlay.route))
          element.addEventListener('mouseleave', () => onHover(null))
          element.addEventListener('focus', () => onHover(overlay.route))
          element.addEventListener('blur', () => onHover(null))
          return element
        }}
      />}
    </div>
  )
}
