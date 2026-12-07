import { expect, test } from '@playwright/test'

test('демовход, распознавание билета и сохранение поездки после обновления', async ({ page }) => {
  await page.goto('./')

  await page.getByLabel('Почта').fill('demo@vputi.test')
  await page.getByLabel('Пароль').fill('Vputi2026!')
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Мои поездки' })).toBeVisible()

  await page.getByRole('link', { name: 'Добавить билет', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Добавить билет' })).toBeVisible()

  await page.locator('#ticket').setInputFiles('output/pdf/demo-travel-ticket.pdf')
  await page.getByRole('button', { name: 'Подставить данные', exact: true }).click()
  await expect(page.getByText('Данные подставлены.')).toBeVisible()

  await page.getByRole('button', { name: 'Добавить поездку', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Мои поездки' })).toBeVisible()
  const pastTrips = page.getByRole('button', { name: /Прошедшие/ })
  if (await pastTrips.isVisible()) await pastTrips.click()
  const route = page.getByRole('heading', { name: 'Барселона — Лондон' })
  await expect(route).toBeVisible()

  await page.reload()
  await expect(page.getByText('Все поездки: 1 поездка')).toBeVisible()
  if (await pastTrips.isVisible()) await pastTrips.click()
  await expect(route).toBeVisible()

  await page.getByRole('button', { name: 'Карта', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Карта' })).toBeVisible()
  await expect(page.getByTestId('route-map')).toBeVisible()
  await expect(page.getByTestId('route-globe')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Барселона — Лондон' })).toBeVisible()
  const aircraftMarker = page.getByRole('button', { name: /Воздушный маршрут: Барселона — Лондон/ })
  await expect(aircraftMarker).toHaveAttribute('title', /Барселона — Лондон · 2026-12-01 · 06:20/)
})

test('восстанавливает проверенную локальную резервную копию', async ({ page }) => {
  await page.goto('./')
  await page.getByLabel('Почта').fill('demo@vputi.test')
  await page.getByLabel('Пароль').fill('Vputi2026!')
  await page.getByRole('button', { name: 'Войти', exact: true }).click()

  const backup = {
    format: 'vputi-backup',
    version: 1,
    exportedAt: '2026-11-30T00:00:00.000Z',
    trips: [{
      id: 'backup-e2e-trip',
      transport: 'train',
      originCity: 'Мадрид',
      originPlace: 'Madrid Atocha',
      originAddress: '',
      destinationCity: 'Валенсия',
      destinationPlace: 'València Joaquín Sorolla',
      destinationAddress: '',
      date: '2026-12-20',
      time: '09:00',
      arrivalDate: '2026-12-20',
      arrivalTime: '11:00',
      ticket: { name: 'backup-ticket.pdf', type: 'application/pdf', data: 'JVBERi0xLjQ=' },
    }],
  }
  await page.getByLabel('Выбрать резервную копию').setInputFiles({
    name: 'vputi-backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup)),
  })
  await expect(page.getByText('Файл проверен. Подтвердите восстановление.')).toBeVisible()
  await page.getByRole('button', { name: 'Восстановить', exact: true }).click()
  await expect(page.getByText('Поездки и PDF восстановлены из резервной копии.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Мадрид — Валенсия' })).toBeVisible()
})

test('показывает на карте разные маршруты поезда и автобуса', async ({ page }) => {
  await page.goto('./')
  await page.getByLabel('Почта').fill('demo@vputi.test')
  await page.getByLabel('Пароль').fill('Vputi2026!')
  await page.getByRole('button', { name: 'Войти', exact: true }).click()

  const backup = {
    format: 'vputi-backup', version: 1, exportedAt: '2026-12-07T00:00:00.000Z',
    trips: [
      { id: 'train-map-test', transport: 'train', originCity: 'Мадрид', originPlace: 'Madrid Atocha', destinationCity: 'Валенсия', destinationPlace: 'València Joaquín Sorolla', date: '2026-12-20', time: '09:00', ticket: { name: 'train.pdf', type: 'application/pdf', data: 'JVBERi0xLjQ=' } },
      { id: 'bus-map-test', transport: 'bus', originCity: 'Барселона', originPlace: 'Estació del Nord', destinationCity: 'Мадрид', destinationPlace: 'Méndez Álvaro', date: '2026-12-21', time: '10:00', ticket: { name: 'bus.pdf', type: 'application/pdf', data: 'JVBERi0xLjQ=' } },
    ],
  }
  await page.getByLabel('Выбрать резервную копию').setInputFiles({ name: 'routes.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) })
  await page.getByRole('button', { name: 'Восстановить', exact: true }).click()
  await page.getByRole('button', { name: 'Карта', exact: true }).click()

  await expect(page.getByTestId('route-globe')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Мадрид — Валенсия', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Барселона — Мадрид', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Барселона — Мадрид', exact: true }).click()
  await expect(page.getByText('Автобус', { exact: true })).toBeVisible()
})
