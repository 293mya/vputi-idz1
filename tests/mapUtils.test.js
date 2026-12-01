import { describe, expect, it } from 'vitest'
import { getTripMapRoute } from '../src/mapUtils.js'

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
})
