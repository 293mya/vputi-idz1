import { describe, expect, it } from 'vitest'
import { hasEnoughTicketData, parseTicketText } from '../src/ticketScanner.js'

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

  it('распознаёт маршрут и номер поезда', () => {
    const result = parseTicketText(`
      Электронный билет РЖД. Поезд № 724
      МАРШРУТ: Москва — Санкт-Петербург
      14 января 2027 ОТПРАВЛЕНИЕ 06:45 ПРИБЫТИЕ 10:35
    `)

    expect(result.fields).toMatchObject({
      transport: 'train',
      originCity: 'Москва',
      originPlace: 'Москва',
      destinationCity: 'Санкт-Петербург',
      destinationPlace: 'Санкт-Петербург',
      date: '2027-01-14',
      time: '06:45',
      arrivalTime: '10:35',
      travelNumber: '724',
    })
  })

  it('распознаёт маршрут и номер автобуса', () => {
    const result = parseTicketText(`
      BUS № A12 ОТКУДА: Казань КУДА: Чебоксары
      3 марта 2027 ОТПРАВЛЕНИЕ 09:10 ПРИБЫТИЕ 12:30
    `)

    expect(result.fields).toMatchObject({
      transport: 'bus',
      originCity: 'Казань',
      originPlace: 'Казань',
      destinationCity: 'Чебоксары',
      destinationPlace: 'Чебоксары',
      date: '2027-03-03',
      time: '09:10',
      arrivalTime: '12:30',
      travelNumber: 'A12',
    })
  })

  it('распознаёт поля испанского автобусного билета Omio/ALSA', () => {
    const result = parseTicketText(`
      BUS 21 TRAVEL DATE 23/11/2026 TIME 22:15
      Departure Point: BILBAO INTERMODAL Calle Gurtubay, 1 -
      Destination station: ESTACION DEL NORTE CALLE ALI BEI, 80 - Price
    `)

    expect(result.fields).toMatchObject({
      transport: 'bus',
      originCity: 'BILBAO INTERMODAL',
      destinationCity: 'ESTACION DEL NORTE',
      date: '2026-11-23',
      time: '22:15',
      travelNumber: '21',
    })
    expect(hasEnoughTicketData(result.fields)).toBe(true)
  })

  it('считает частично извлечённый номер транспорта недостаточным для отказа от OCR', () => {
    expect(hasEnoughTicketData({ transport: 'bus', travelNumber: '21' })).toBe(false)
  })

  it('распознаёт коды, дату и рейс в формате Аэрофлота и S7', () => {
    const aeroflot = parseTicketText('SVO KJA BOARDING PASS FLIGHT SU 1482 11SEP13 DEP TIME 00:45')
    const s7 = parseTicketText('LED OVB BOARDING PASS FLIGHT S7 5008 04JUN23 TIME 19:20')

    expect(aeroflot.fields).toMatchObject({
      transport: 'plane',
      originCity: 'Москва',
      destinationCity: 'Красноярск',
      date: '2013-09-11',
      time: '00:45',
      travelNumber: 'SU1482',
    })
    expect(s7.fields).toMatchObject({
      transport: 'plane',
      originCity: 'Санкт-Петербург',
      destinationCity: 'Новосибирск',
      date: '2023-06-04',
      time: '19:20',
      travelNumber: 'S75008',
    })
  })

  it('сохраняет буквенный суффикс номера поезда РЖД', () => {
    expect(parseTicketText('Электронный билет РЖД. Поезд 035Г 24.06.2019').fields.travelNumber).toBe('035Г')
  })

  it('распознаёт маршрут и рейс на посадочном easyJet', () => {
    const result = parseTicketText('easyJet Boarding Pass Sun 6 Dec Lisbon LIS EJU7693 Barcelona BCN Terminal 2C Departs 18:35 Arrives 21:25', { fallbackYear: 2026 })

    expect(result.fields).toMatchObject({
      transport: 'plane',
      originCity: 'Лиссабон',
      destinationCity: 'Барселона',
      terminal: '2C',
      travelNumber: 'EJU7693',
      date: '2026-12-06',
      time: '18:35',
      arrivalTime: '21:25',
    })
    expect(hasEnoughTicketData(result.fields)).toBe(true)
  })
})
