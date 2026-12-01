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
  const pastToggle = page.getByRole('button', { name: /Прошедшие/ })
  if (await pastToggle.count()) await pastToggle.click()
  const route = page.getByRole('heading', { name: 'Барселона — Лондон' })
  await expect(route).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Карта маршрутов' })).toBeVisible()

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Мои поездки' })).toBeVisible()
  if (await pastToggle.count()) await pastToggle.click()
  await expect(route).toBeVisible()
})
