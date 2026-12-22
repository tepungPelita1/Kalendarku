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
  await expect(page.getByLabel('Aktiviti')).toHaveValue('Kenduri Suria & Iman')
  await expect(page.getByRole('button', { name: /^Dari: / })).toHaveAccessibleName('Dari: Ahd, 10 Januari 2027')
  await expect(page.getByRole('button', { name: /^Masa: / })).toHaveAccessibleName('Masa: 11 pagi')
  await expect(page.getByLabel('Nama tempat')).toHaveValue('The Garden 9, Jalan Contoh Taiping')
  await page.getByRole('button', { name: /^Tempat: / }).click()
  await expect(page.getByRole('link', { name: 'Buka di Google Maps' })).toHaveAttribute('href', 'https://maps.google.com/?q=4.5,100.5')
  await page.getByRole('button', { name: 'Siap' }).click()
  await expect(page.locator('.semak')).toHaveText('Sudah diisi. Semak dahulu sebelum simpan.')
  await page.waitForTimeout(300)
  await page.screenshot({ path: 'test-results/tampal-3.png' })
  await page.getByRole('button', { name: 'Simpan' }).click()
  await page.getByRole('button', { name: /^Ahad, 10 Januari 2027.*Kenduri Suria & Iman/ }).click()
  await expect(page.locator('dialog .nota')).toHaveText('https://maps.google.com/?q=4.5,100.5')
  expect(minta).toEqual([]) // semua butiran ada, jadi tiada link dibuka
  expect(ralat).toEqual([])
  await c.close()
})

/** Tampal terus dalam kotak Aktiviti, macam tekan lama dan pilih Tampal. */
const tampalDalam = (page: Page, teks: string) => page.getByLabel('Aktiviti').evaluate((e, t) => {
  const d = new DataTransfer(); d.setData('text/plain', t)
  if (e.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true }))) { (e as HTMLInputElement).value = t; e.dispatchEvent(new Event('input', { bubbles: true })) }
}, teks)

test('clipboard tak dibenarkan: tampal dalam kotak Aktiviti; mesej santai, nama biasa dan mesej tanpa acara', async ({ page }) => {
  await page.addInitScript(() => { navigator.clipboard.readText = () => Promise.reject(new DOMException('x', 'NotAllowedError')) })
  await buka(page)
  await tampal(page)
  await expect(page.locator('.semak')).toContainText('Tekan lama dalam kotak Aktiviti')
  await expect(page.getByLabel('Aktiviti')).toBeFocused()
  await tampalDalam(page, 'ok noted, terima kasih\n🙏')
  await expect(page.getByRole('alert')).toContainText('Tak jumpa butiran acara')
  await tampalDalam(page, 'Lawatan ke rumah Contoh sekeluarga') // nama sahaja: jangan sentuh tarikh
  await expect(page.getByLabel('Aktiviti')).toHaveValue('Lawatan ke rumah Contoh sekeluarga')
  await expect(page.getByRole('button', { name: /^Dari: / })).toHaveAccessibleName('Dari: Sel, 22 Disember 2026')
  await tampalDalam(page, 'Jom gotong royong Sabtu ni pukul 8 di surau taman kita')
  await expect(page.locator('.semak')).toHaveText('Tarikh dikira dari hari ini. Sudah diisi. Semak dahulu sebelum simpan. Tak jumpa: masa.')
  await expect(page.getByRole('button', { name: /^Dari: / })).toHaveAccessibleName('Dari: Sab, 26 Disember 2026')
  await expect(page.getByLabel('Aktiviti')).toHaveValue('Gotong royong')
})

test('mesej tanpa tarikh tak meneka hari ini, tetapi menghormati tarikh yang sudah dipilih', async ({ page }) => {
  await buka(page)
  await tampalDalam(page, 'Kenduri doa selamat\nTempat: Surau Contoh')
  await expect(page.getByRole('button', { name: 'Dari: belum dipilih' })).toBeVisible()
  await expect(page.locator('.semak')).toContainText('Tak jumpa: tarikh, masa.')
  await page.getByRole('button', { name: 'Tutup' }).click()
  await page.getByRole('button', { name: /^Khamis, 24 Disember 2026/ }).click()
  await page.getByRole('button', { name: 'Tambah pada tarikh ini' }).click()
  await tampalDalam(page, 'Kenduri doa selamat\nTempat: Surau Contoh')
  await expect(page.locator('.semak')).toContainText('Tak jumpa: masa.')
  await expect(page.getByRole('button', { name: /^Dari: / })).toHaveAccessibleName('Dari: Kha, 24 Disember 2026')
})

test('butiran yang tiada dalam mesej diambil dari link', async ({ page }) => {
  await page.route('**/api/pautan', (r) => r.fulfill({ json: { akhir: 'https://kad.example/x', tajuk: 'Kad', teks: 'Dahlia & Rayyan\n16 Januari 2027\n11.00 pagi\nDewan Melati, Skudai' } }))
  await buka(page)
  await tampalDalam(page, 'Jemput datang ya, ini kad kami https://kad.example/x')
  await expect(page.getByLabel('Aktiviti')).toHaveValue('Kenduri Dahlia & Rayyan')
  await expect(page.getByRole('button', { name: /^Dari: / })).toHaveAccessibleName('Dari: Sab, 16 Januari 2027')
  await expect(page.getByLabel('Nama tempat')).toHaveValue('Dewan Melati, Skudai')
})
