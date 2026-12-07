import { describe, expect, it } from 'vitest'
import { getRoutePath, getTransportMapStyle, getTripMapRoute } from '../src/mapUtils.js'
import { createRouteFeatures } from '../src/MapTilerGlobe.jsx'

describe('данные для карты маршрутов', () => {
  it('использует сохранённые координаты места без приближения', () => {
    const route = getTripMapRoute({
      originCity: 'Барселона', originLatitude: 41.3, originLongitude: 2.1,
      destinationCity: 'Лондон', destinationLatitude: 51.4, destinationLongitude: -0.1,
    })

    expect(route).toMatchObject({
      isApproximate: false,
      origin: { coordinates: [41.3, 2.1] },
      destination: { coordinates: [51.4, -0.1] },
    })
  })

  it('показывает центр известного города, если в старой поездке нет координат', () => {
    const route = getTripMapRoute({ originCity: 'Барселона', destinationCity: 'Лондон' })

    expect(route).toMatchObject({ isApproximate: true })
    expect(route.origin.coordinates).toEqual([41.3851, 2.1734])
    expect(route.destination.coordinates).toEqual([51.5072, -0.1276])
  })

  it('не создаёт линию, когда нельзя определить обе точки', () => {
    expect(getTripMapRoute({ originCity: 'Неизвестно', destinationCity: 'Лондон' })).toBeNull()
  })

  it('строит плавную траекторию и сохраняет её начальную и конечную точки', () => {
    const route = getTripMapRoute({ originCity: 'Барселона', destinationCity: 'Лондон', transport: 'train' })
    const path = getRoutePath(route)

    expect(path).toHaveLength(29)
    expect(path[0]).toEqual(route.origin.coordinates)
    expect(path.at(-1)).toEqual(route.destination.coordinates)
    expect(path[14]).not.toEqual([
      (route.origin.coordinates[0] + route.destination.coordinates[0]) / 2,
      (route.origin.coordinates[1] + route.destination.coordinates[1]) / 2,
    ])
  })

  it('использует разные стили для самолёта, поезда и автобуса', () => {
    expect(getTransportMapStyle('plane').color).not.toBe(getTransportMapStyle('train').color)
    expect(getTransportMapStyle('train').dashArray).toBe('2 9')
    expect(getTransportMapStyle('bus').dashArray).toBe('10 9')
  })

  it('передаёт автобус и поезд в MapTiler с отдельными типами и плавной геометрией', () => {
    const routes = ['train', 'bus'].map((transport) => getTripMapRoute({
      id: `${transport}-test`, transport, originCity: 'Мадрид', destinationCity: 'Валенсия',
    }))
    const features = createRouteFeatures(routes)

    expect(features.map((feature) => feature.properties.transport)).toEqual(['train', 'bus'])
    expect(features[0].geometry.coordinates).toHaveLength(29)
    expect(features[0].geometry.coordinates[0]).toEqual([-3.7038, 40.4168])
    expect(features[1].geometry.coordinates.at(-1)).toEqual([-0.3763, 39.4699])
  })
})
