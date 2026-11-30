import { describe, expect, it } from 'vitest'
import { createBackup, parseBackup } from '../src/backup.js'

const trip = {
  id: 'backup-trip',
  transport: 'train',
  originCity: 'Барселона',
  originPlace: 'Barcelona Sants',
  destinationCity: 'Мадрид',
  destinationPlace: 'Madrid Atocha',
  date: '2026-12-01',
  time: '09:00',
  ticketName: 'route.pdf',
  ticketBlob: new Blob(['PDF ticket contents'], { type: 'application/pdf' }),
  ticketUrl: 'blob:temporary-url',
}

describe('резервные копии', () => {
  it('сохраняет и восстанавливает поездку вместе с PDF без временного URL', async () => {
    const restoredTrips = parseBackup(await createBackup([trip]))

    expect(restoredTrips).toHaveLength(1)
    expect(restoredTrips[0]).toMatchObject({
      id: 'backup-trip',
      originCity: 'Барселона',
      ticketName: 'route.pdf',
    })
    expect(restoredTrips[0].ticketUrl).toBeUndefined()
    expect(restoredTrips[0].ticketBlob).toBeInstanceOf(Blob)
    expect(await restoredTrips[0].ticketBlob.text()).toBe('PDF ticket contents')
  })

  it('отклоняет файл не из приложения и дублирующиеся идентификаторы', async () => {
    expect(() => parseBackup('{"trips":[]}')).toThrow('не является резервной копией')

    const backup = JSON.parse(await createBackup([trip]))
    backup.trips.push({ ...backup.trips[0] })
    expect(() => parseBackup(JSON.stringify(backup))).toThrow('некорректные идентификаторы')
  })
})
