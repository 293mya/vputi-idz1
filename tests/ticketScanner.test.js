import { describe, expect, it } from 'vitest'
import { parseTicketText } from '../src/ticketScanner.js'

describe('распознавание текстового PDF', () => {
  it('предлагает маршрут, даты и время вылета и прилёта из демонстрационного билета', () => {
    const result = parseTicketText(`
      МАРШРУТ BCN → STN Барселона, Эль-Прат Лондон, Станстед
      ДАТА ВЫЛЕТА 1 декабря 2026 ВЫЛЕТ 06:20
      ДАТА ПРИБЫТИЯ 1 декабря 2026 ПРИЛЁТ 08:45 РЕЙС UX 2601
    `)

    expect(result.hasUsefulData).toBe(true)
    expect(result.fields).toMatchObject({
      transport: 'plane',
      originCity: 'Барселона',
      destinationCity: 'Лондон',
      date: '2026-12-01',
      time: '06:20',
      arrivalDate: '2026-12-01',
      arrivalTime: '08:45',
    })
  })

  it('возвращает ручной сценарий для PDF без известных данных', () => {
    expect(parseTicketText('Квитанция без маршрута и времени')).toEqual({
      fields: {},
      detected: [],
      hasUsefulData: false,
    })
  })

  it('распознаёт аэропорты из обезличенных тестовых билетов', () => {
    const result = parseTicketText('JFK LHR 14 января 2027 ВЫЛЕТ 21:40 ПРИБЫТИЕ 09:45 РЕЙС NS 104')

    expect(result.fields).toMatchObject({
      transport: 'plane',
      originCity: 'Нью-Йорк',
      destinationCity: 'Лондон',
      date: '2027-01-14',
      time: '21:40',
      arrivalTime: '09:45',
      travelNumber: 'NS104',
    })
  })
})
