import { expect, test, type Page } from '@playwright/test'

const MESEJ = `Undangan Majlis Perkahwinan
Suria & Iman💍

NUR SURIA CONTOH BINTI REKAAN
                   🤍
MUHAMMAD IMAN BIN REKAAN

📅 Tarikh
 10 JANUARI 2027 (AHAD)

⏰ Masa
11AM - 4PM

🏡 Lokasi
The Garden 9 , Jalan Contoh Taiping  (https://maps.google.com/?q=4.5,100.5)`
const buka = async (page: Page) => {
  await page.clock.setFixedTime(new Date('2026-12-22T10:00:00+08:00'))
  await page.goto('/')
  await page.getByRole('button', { name: 'Tambah', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Tambah', exact: true })).toBeVisible()
}
const tampal = (page: Page) => page.getByRole('button', { name: 'Tampal mesej jemputan' }).click()

test('mesej yang disalin mengisi borang Tambah, kemudian disimpan', async ({ browser, baseURL }) => {
  const c = await browser.newContext({ baseURL, viewport: { width: 360, height: 740 }, permissions: ['clipboard-read', 'clipboard-write'] }), page = await c.newPage(), minta: string[] = [], ralat: string[] = []
  page.on('request', (r) => { if (r.url().includes('/api/')) minta.push(r.url()) })
  page.on('console', (m) => { if (m.type() === 'error') ralat.push(m.text()) })
  await buka(page)
  await page.evaluate((s) => navigator.clipboard.writeText(s), MESEJ)
  await page.screenshot({ path: 'test-results/tampal-1.png' })
  await tampal(page)
  await expect(page.getByLabel('Mesej jemputan')).toHaveValue(/Suria & Iman/)
  await page.screenshot({ path: 'test-results/tampal-2.png' })
  await page.getByRole('button', { name: 'Isi borang' }).click()
  await expect(page.getByLabel('Aktiviti')).toHaveValue('Kenduri Suria & Iman')
  await expect(page.getByRole('button', { name: /^Tarikh: / })).toHaveText('Ahd, 10 Jan 2027')
  await expect(page.getByRole('button', { name: /^Masa: / })).toHaveText('11 pagi')
  await expect(page.getByLabel('Tempat')).toHaveValue('The Garden 9, Jalan Contoh Taiping')
  await expect(page.getByRole('link', { name: 'Buka di Google Maps' })).toHaveAttribute('href', 'https://maps.google.com/?q=4.5,100.5')
  await expect(page.locator('.semak')).toHaveText('Semak dahulu sebelum simpan, terutama aktiviti.')
  await expect(page.getByRole('button', { name: 'Tampal mesej jemputan' })).toHaveCount(0)
  await page.waitForTimeout(300)
  await page.screenshot({ path: 'test-results/tampal-3.png' })
  await page.getByRole('button', { name: 'Simpan' }).click()
  await page.getByRole('button', { name: /^Ahad, 10 Januari 2027.*Kenduri Suria & Iman/ }).click()
  await expect(page.locator('dialog .nota')).toContainText('Undangan Majlis Perkahwinan')
  expect(minta).toEqual([]) // semua butiran ada, jadi tiada link dibuka
  expect(ralat).toEqual([])
  await c.close()
})

test('tampal sendiri bila clipboard tak dibenarkan; mesej santai dan mesej tanpa acara', async ({ page }) => {
  await buka(page)
  await tampal(page)
  await page.getByRole('button', { name: 'Isi borang' }).click()
  await expect(page.getByRole('alert')).toHaveText('Tampal mesej dahulu.')
  await page.getByLabel('Mesej jemputan').fill('ok noted, terima kasih')
  await page.getByRole('button', { name: 'Isi borang' }).click()
  await expect(page.getByRole('alert')).toContainText('Tak jumpa butiran acara')
  await page.getByLabel('Mesej jemputan').fill('Jom gotong royong Sabtu ni pukul 8 di surau taman kita')
  await page.getByRole('button', { name: 'Isi borang' }).click()
  await expect(page.locator('.semak')).toHaveText('Tarikh dikira dari hari ini. Semak dahulu sebelum simpan, terutama aktiviti. Tak jumpa: masa.')
  await expect(page.getByRole('button', { name: /^Tarikh: / })).toHaveText('Sab, 26 Dis 2026')
  await expect(page.getByLabel('Aktiviti')).toHaveValue('Gotong royong')
})

test('butiran yang tiada dalam mesej diambil dari link', async ({ page }) => {
  await page.route('**/api/pautan', (r) => r.fulfill({ json: { akhir: 'https://kad.example/x', tajuk: 'Kad', teks: 'Dahlia & Rayyan\n16 Januari 2027\n11.00 pagi\nDewan Melati, Skudai' } }))
  await buka(page)
  await tampal(page)
  await page.getByLabel('Mesej jemputan').fill('Jemput datang ya, ini kad kami https://kad.example/x')
  await page.getByRole('button', { name: 'Isi borang' }).click()
  await expect(page.getByLabel('Aktiviti')).toHaveValue('Kenduri Dahlia & Rayyan')
  await expect(page.getByRole('button', { name: /^Tarikh: / })).toHaveText('Sab, 16 Jan 2027')
  await expect(page.getByLabel('Tempat')).toHaveValue('Dewan Melati, Skudai')
})
