import { useEffect, useMemo, useRef } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { formatDuration } from './tripUtils.js'

const CITY_COORDINATES = {
  Барселона: [2.1734, 41.3851], Лондон: [-0.1276, 51.5072], Мадрид: [-3.7038, 40.4168],
  Париж: [2.3522, 48.8566], Берлин: [13.405, 52.52], Рим: [12.4964, 41.9028],
  Милан: [9.19, 45.4642], Амстердам: [4.9041, 52.3676], Брюссель: [4.3517, 50.8503],
  Вена: [16.3738, 48.2082], Прага: [14.4378, 50.0755], Цюрих: [8.5417, 47.3769],
  Варшава: [21.0122, 52.2297], Лиссабон: [-9.1393, 38.7223], Валенсия: [-0.3763, 39.4699],
  Севилья: [-5.9845, 37.3891], Москва: [37.6173, 55.7558], Стамбул: [28.9784, 41.0082],
  Афины: [23.7275, 37.9838], Будапешт: [19.0402, 47.4979], Копенгаген: [12.5683, 55.6761],
  Стокгольм: [18.0686, 59.3293], Осло: [10.7522, 59.9139], Хельсинки: [24.9384, 60.1699],
  Дублин: [-6.2603, 53.3498], Эдинбург: [-3.1883, 55.9533], Мюнхен: [11.582, 48.1351],
  Франкфурт: [8.6821, 50.1109], Роттердам: [4.4777, 51.9244], Антверпен: [4.4025, 51.2194],
}

function pointFor(trip, prefix) {
  const longitude = trip[`${prefix}Longitude`]
  const latitude = trip[`${prefix}Latitude`]
  if (Number.isFinite(longitude) && Number.isFinite(latitude)) return [longitude, latitude]
  return CITY_COORDINATES[trip[`${prefix}City`]] ?? null
}

function arc(from, to) {
  const [fromLng, fromLat] = from
  const [toLng, toLat] = to
  const distance = Math.hypot(toLng - fromLng, toLat - fromLat)
  const bend = Math.min(18, distance * 0.18)
  const midpoint = [(fromLng + toLng) / 2, (fromLat + toLat) / 2]
  const control = [midpoint[0], midpoint[1] + bend]

  return Array.from({ length: 33 }, (_, index) => {
    const t = index / 32
    const inverse = 1 - t
    return [
      inverse ** 2 * fromLng + 2 * inverse * t * control[0] + t ** 2 * toLng,
      inverse ** 2 * fromLat + 2 * inverse * t * control[1] + t ** 2 * toLat,
    ]
  })
}

function markerElement(letter) {
  const element = document.createElement('span')
  element.className = `map-route-marker map-route-marker-${letter.toLowerCase()}`
  element.textContent = letter
  return element
}

export default function TripMap({ trips }) {
  const containerRef = useRef(null)
  const routes = useMemo(() => trips
    .map((trip) => {
      const origin = pointFor(trip, 'origin')
      const destination = pointFor(trip, 'destination')
      return origin && destination ? { trip, origin, destination } : null
    })
    .filter(Boolean), [trips])

  useEffect(() => {
    if (!containerRef.current || routes.length === 0) return undefined

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: [10, 43],
      zoom: 2.3,
      minZoom: 1.4,
      maxZoom: 15,
      dragRotate: true,
      pitchWithRotate: false,
      attributionControl: true,
    })
    const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 14 })

    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right')
    map.on('load', () => {
      const features = routes.map(({ trip, origin, destination }) => ({
        type: 'Feature',
        properties: {
          id: trip.id,
          summary: `${trip.originCity} → ${trip.destinationCity}\n${trip.date} · ${trip.time}${formatDuration(trip) ? ` · ${formatDuration(trip)}` : ''}`,
        },
        geometry: { type: 'LineString', coordinates: arc(origin, destination) },
      }))

      map.addSource('trip-routes', { type: 'geojson', data: { type: 'FeatureCollection', features } })
      map.addLayer({ id: 'trip-routes-shadow', type: 'line', source: 'trip-routes', paint: { 'line-color': '#0c73fe', 'line-opacity': 0.18, 'line-width': 8, 'line-blur': 3 } })
      map.addLayer({ id: 'trip-routes-line', type: 'line', source: 'trip-routes', paint: { 'line-color': '#0c73fe', 'line-opacity': 0.9, 'line-width': 3.5 } })

      routes.forEach(({ trip, origin, destination }) => {
        new maplibregl.Marker({ element: markerElement('A'), anchor: 'center' }).setLngLat(origin).setPopup(new maplibregl.Popup({ offset: 16 }).setText(`${trip.originCity} · ${trip.originPlace}`)).addTo(map)
        new maplibregl.Marker({ element: markerElement('B'), anchor: 'center' }).setLngLat(destination).setPopup(new maplibregl.Popup({ offset: 16 }).setText(`${trip.destinationCity} · ${trip.destinationPlace}`)).addTo(map)
      })

      map.on('mouseenter', 'trip-routes-line', (event) => {
        map.getCanvas().style.cursor = 'pointer'
        popup.setLngLat(event.lngLat).setText(event.features?.[0]?.properties?.summary ?? '').addTo(map)
      })
      map.on('mouseleave', 'trip-routes-line', () => {
        map.getCanvas().style.cursor = ''
        popup.remove()
      })

      const bounds = new maplibregl.LngLatBounds()
      routes.forEach(({ origin, destination }) => { bounds.extend(origin); bounds.extend(destination) })
      if (routes.length === 1) map.fitBounds(bounds, { padding: 80, maxZoom: 5 })
      else map.fitBounds(bounds, { padding: 70, maxZoom: 4.5 })
    })

    return () => map.remove()
  }, [routes])

  if (routes.length === 0) return null

  return (
    <section className="trip-map-section" aria-labelledby="trip-map-title">
      <div className="trip-map-heading">
        <div><p className="eyebrow">ВАШИ ПЕРЕМЕЩЕНИЯ</p><h2 id="trip-map-title">Карта маршрутов</h2></div>
        <p>Наведите на линию для деталей. Перетаскивайте карту, используйте зум и компас для поворота.</p>
      </div>
      <div ref={containerRef} className="trip-map" aria-label="Интерактивная карта маршрутов" />
    </section>
  )
}
