export const CITY_COORDINATES = {
  'Барселона': [41.3851, 2.1734],
  'Лондон': [51.5072, -0.1276],
  'Мадрид': [40.4168, -3.7038],
  'Валенсия': [39.4699, -0.3763],
  'Париж': [48.8566, 2.3522],
  'Берлин': [52.52, 13.405],
  'Рим': [41.9028, 12.4964],
  'Милан': [45.4642, 9.19],
  'Лиссабон': [38.7223, -9.1393],
  'Вена': [48.2082, 16.3738],
  'Прага': [50.0755, 14.4378],
  'Амстердам': [52.3676, 4.9041],
  'Брюссель': [50.8503, 4.3517],
  'Москва': [55.7558, 37.6173],
  'Нью-Йорк': [40.7128, -74.006],
  'Токио': [35.6762, 139.6503],
  'Сидней': [-33.8688, 151.2093],
  'Дубай': [25.2048, 55.2708],
}

function isCoordinate(value, min, max) {
  return Number.isFinite(value) && value >= min && value <= max
}

function pointForTrip(trip, prefix) {
  const latitude = trip[`${prefix}Latitude`]
  const longitude = trip[`${prefix}Longitude`]
  if (isCoordinate(latitude, -90, 90) && isCoordinate(longitude, -180, 180)) {
    return { coordinates: [latitude, longitude], approximate: false }
  }

  const city = trip[`${prefix}City`]
  const fallback = CITY_COORDINATES[city]
  return fallback ? { coordinates: fallback, approximate: true } : null
}

export function getTripMapRoute(trip) {
  const origin = pointForTrip(trip, 'origin')
  const destination = pointForTrip(trip, 'destination')
  if (!origin || !destination) return null

  return {
    trip,
    origin,
    destination,
    isApproximate: origin.approximate || destination.approximate,
  }
}

const TRANSPORT_STYLES = {
  plane: { color: '#5aa9ff', dashArray: undefined, weight: 3.5, label: 'Воздушный маршрут' },
  train: { color: '#c7a5ff', dashArray: '2 9', weight: 4, label: 'Железнодорожный маршрут' },
  bus: { color: '#ffb86b', dashArray: '10 9', weight: 3.5, label: 'Автобусный маршрут' },
}

export function getTransportMapStyle(transport) {
  return TRANSPORT_STYLES[transport] ?? TRANSPORT_STYLES.plane
}

export function getRoutePath(route) {
  const [startLatitude, startLongitude] = route.origin.coordinates
  const [endLatitude, endLongitude] = route.destination.coordinates
  const latitudeDelta = endLatitude - startLatitude
  const longitudeDelta = endLongitude - startLongitude
  const distance = Math.hypot(latitudeDelta, longitudeDelta)
  if (!distance) return [route.origin.coordinates, route.destination.coordinates]

  const transport = route.trip.transport
  const curveAmount = transport === 'plane' ? Math.min(12, distance * 0.14) : Math.min(3.5, distance * 0.055)
  const normalLatitude = -longitudeDelta / distance
  const normalLongitude = latitudeDelta / distance
  const direction = startLongitude <= endLongitude ? 1 : -1
  const segments = transport === 'plane' ? 36 : 28

  return Array.from({ length: segments + 1 }, (_, index) => {
    if (index === 0) return route.origin.coordinates
    if (index === segments) return route.destination.coordinates
    const progress = index / segments
    const bend = Math.sin(Math.PI * progress) * curveAmount * direction
    return [
      startLatitude + latitudeDelta * progress + normalLatitude * bend,
      startLongitude + longitudeDelta * progress + normalLongitude * bend,
    ]
  })
}
