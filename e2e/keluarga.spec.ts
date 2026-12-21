import { expect, test, type Browser, type Page } from '@playwright/test'

const phone = async (browser: Browser, jalan = '/') => {
  const c = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] }), page = await c.newPage()
  await page.clock.setSystemTime(new Date()) // kod jemputan ikut masa sebenar server
  await page.goto(jalan)
  return page
}
const tetapan = (page: Page) => page.getByRole('button', { name: 'Tetapan' }).click()
const tutup = async (page: Page) => { await page.getByRole('button', { name: 'Tutup', exact: true }).click(); await expect(page.getByRole('dialog')).toHaveCount(0) }
const tambah = async (page: Page, nama: string, gambar?: Buffer) => {
  await page.getByRole('button', { name: 'Tambah', exact: true }).click()
  await page.getByLabel('Nama').fill(nama)
  if (gambar) { await expect(page.getByLabel('Ambil gambar')).toHaveAttribute('capture', 'environment'); await page.getByLabel('Ambil gambar').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: gambar }); await expect(page.getByRole('img', { name: 'Gambar 1' })).toBeVisible() }
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
}
const segar = (page: Page) => page.evaluate(() => { dispatchEvent(new Event('online')) })

test('dua phone berkongsi acara dan gambar melalui kod', async ({ browser }) => {
  const a = await phone(browser)
  await tambah(a, 'Acara peribadi lama')
  await tetapan(a)
  await a.getByRole('button', { name: 'Buat kod jemputan' }).click()
  await a.getByRole('button', { name: 'Buat kod', exact: true }).click()
  await expect(a.getByRole('alert')).toHaveText('Isi nama dahulu.')
  await a.getByLabel('Nama anda').fill('Abang')
  await a.getByLabel('Kongsi juga 1 acara').uncheck()
  await a.getByRole('button', { name: 'Buat kod', exact: true }).click()
  const kod = (await a.locator('.kod b').textContent())!
  expect(kod).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/)
  await tutup(a)
  await tambah(a, 'Kenduri Along', await a.screenshot())

  const b = await phone(browser, '/#kod=' + kod.replace('-', ''))
  await expect(b.getByLabel('Kod jemputan')).toHaveValue(kod)
  expect(new URL(b.url()).hash).toBe('')
  await b.getByLabel('Nama anda').fill('Mak')
  await b.getByRole('button', { name: 'Masuk' }).click()
  await expect(b.locator('.ahli')).toHaveText([/Abang.*Admin/, /Mak \(anda\)/])
  await expect(b.getByText('Minta kod daripada Abang')).toBeVisible()
  await tutup(b)
  await expect(b.locator('.senarai')).toContainText('Kenduri Along')
  await expect(b.locator('.senarai')).not.toContainText('Acara peribadi lama')
  await expect(b.locator('.senarai img.foto')).toBeVisible()

  await tambah(b, 'Hari jadi Mak')
  await expect(async () => { await segar(a); await expect(a.locator('.senarai')).toContainText('Hari jadi Mak', { timeout: 500 }) }).toPass()
  await a.locator('.senarai button', { hasText: 'Hari jadi Mak' }).click()
  await expect(a.getByRole('dialog')).toContainText('Dengan keluarga, ditambah oleh Mak')
  await a.getByRole('button', { name: 'Padam Hari jadi Mak' }).click()
  await a.getByRole('button', { name: 'Betul padam Hari jadi Mak?' }).click()
  await expect(async () => { await segar(b); await expect(b.locator('.senarai')).not.toContainText('Hari jadi Mak', { timeout: 500 }) }).toPass()

  // Dikeluarkan: acara lama kekal, tetapi tiada lagi yang baru
  await tetapan(a)
  await a.getByRole('button', { name: 'Buang Mak' }).click()
  await a.getByRole('button', { name: 'Betul buang Mak?' }).click()
  await expect(a.locator('.kod b')).not.toHaveText(kod)
  await tutup(a)
  await segar(b)
  await tetapan(b)
  await expect(b.getByText('bukan lagi ahli keluarga')).toBeVisible()
  await tutup(b)
  await tambah(a, 'Rahsia')
  await segar(b)
  await expect(b.locator('.senarai')).toContainText('Kenduri Along')
  await expect(b.locator('.senarai')).not.toContainText('Rahsia')
})

test('perubahan semasa tiada internet dihantar kemudian', async ({ browser }) => {
  const a = await phone(browser)
  await tetapan(a)
  await a.getByRole('button', { name: 'Buat kod jemputan' }).click()
  await a.getByLabel('Nama anda').fill('Abang')
  await a.getByRole('button', { name: 'Buat kod', exact: true }).click()
  const kod = (await a.locator('.kod b').textContent())!
  await tutup(a)
  await a.context().setOffline(true)
  await tambah(a, 'Tambah masa offline')
  await tetapan(a)
  await expect(a.getByText('1 perubahan belum dihantar.')).toBeVisible()
  await tutup(a)
  await a.context().setOffline(false)
  await expect.poll(() => a.evaluate(() => JSON.parse(localStorage['kalendarku.keluarga']).belum)).toEqual([])
  const b = await phone(browser)
  await tetapan(b)
  await b.getByRole('button', { name: 'Saya ada kod' }).click()
  await b.getByLabel('Nama anda').fill('Mak')
  await b.getByLabel('Kod jemputan').fill('AAAA-AAAA')
  await b.getByRole('button', { name: 'Masuk' }).click()
  await expect(b.getByRole('alert')).toContainText('Kod ini salah')
  await b.getByLabel('Kod jemputan').fill(kod.toLowerCase())
  await b.getByRole('button', { name: 'Masuk' }).click()
  await tutup(b)
  await expect(b.locator('.senarai')).toContainText('Tambah masa offline')
})
