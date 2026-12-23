import { expect, test, type Browser, type Page } from '@playwright/test'

const phone = async (browser: Browser, jalan = '/') => {
  const c = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] }), page = await c.newPage()
  await page.clock.setSystemTime(new Date()) // kod jemputan ikut masa sebenar server
  await page.goto(jalan)
  return page
}
const tetapan = (page: Page) => page.getByRole('button', { name: 'Tetapan', exact: true }).click()
/** Masuk halaman satu kalendar. QR jemputannya keluar terus untuk admin. */
const keluarga = async (page: Page) => { await tetapan(page); await page.getByRole('dialog').getByRole('button', { name: /^Keluarga/ }).click() }
const jemput = async (page: Page) => { await expect(page.locator('.qr path')).toBeAttached() }
const tutup = async (page: Page) => { await page.getByRole('button', { name: 'Tutup', exact: true }).click(); await expect(page.getByRole('dialog')).toHaveCount(0) }
const tambah = async (page: Page, nama: string, gambar?: Buffer) => {
  await page.getByRole('button', { name: 'Tambah', exact: true }).click()
  await page.getByLabel('Aktiviti').fill(nama)
  if (gambar) { await page.getByRole('button', { name: /^Rujukan: / }).click(); await expect(page.getByLabel('Ambil gambar')).toHaveAttribute('capture', 'environment'); await page.getByLabel('Ambil gambar').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: gambar }); await expect(page.getByRole('img', { name: 'Gambar 1' })).toBeVisible(); await page.getByRole('button', { name: 'Siap' }).click() }
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
}
const segar = (page: Page) => page.evaluate(() => { dispatchEvent(new Event('online')) })

test('dua phone berkongsi acara dan gambar melalui kod', async ({ browser }) => {
  const a = await phone(browser)
  await tambah(a, 'Acara peribadi lama')
  await tetapan(a)
  await a.getByRole('button', { name: 'Kalendar baru' }).click()
  await a.getByRole('button', { name: 'Buat', exact: true }).click()
  await expect(a.getByRole('alert')).toHaveText('Isi nama anda dahulu.')
  await a.getByLabel('Nama anda').fill('Abang')
  await a.getByLabel('Kongsi juga 1 acara').uncheck()
  await a.getByRole('button', { name: 'Buat', exact: true }).click()
  await expect(a.locator('.ahli')).toHaveCount(1)
  await jemput(a)
  const kod = (await a.locator('.kod b').textContent())!
  expect(kod).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/)
  await tutup(a)
  await tambah(a, 'Kenduri Along', await a.screenshot())

  const b = await phone(browser, '/#kod=' + kod.replace('-', ''))
  await expect(b.getByLabel('Kod jemputan')).toHaveValue(kod)
  expect(new URL(b.url()).hash).toBe('')
  await b.getByLabel('Nama anda').fill('Mak')
  await b.getByRole('button', { name: 'Masuk', exact: true }).click()
  await expect(b.locator('.ahli')).toHaveText([/Abang.*Admin/, /Mak \(anda\)/])
  await expect(b.locator('.kod')).toHaveCount(0) // hanya admin menjemput
  await tutup(b)
  await expect(b.locator('.senarai')).toContainText('Kenduri Along')
  await expect(b.locator('.senarai')).not.toContainText('Acara peribadi lama')
  await expect(b.locator('.senarai img.foto')).toBeVisible()
  await expect(b.locator('.label-nama')).toHaveText('Mak')
  await expect(a.locator('.label-nama')).toHaveText('Abang')
  await expect(b.locator('.senarai .orang')).toHaveText('Abang')
  await expect(a.locator('.senarai .orang')).toHaveText('Abang')
  await expect(a.locator('.senarai button', { hasText: 'Acara peribadi lama' }).locator('.orang')).toHaveCount(0)
  await b.screenshot({ path: 'test-results/milik.png' })

  await tambah(b, 'Hari jadi Mak')
  await expect(async () => { await segar(a); await expect(a.locator('.senarai')).toContainText('Hari jadi Mak', { timeout: 500 }) }).toPass()
  await a.locator('.senarai button', { hasText: 'Hari jadi Mak' }).click()
  await expect(a.locator('dialog section.acara', { hasText: 'Hari jadi Mak' }).locator('.orang')).toHaveText('Mak')
  await a.getByRole('button', { name: 'Ubah Hari jadi Mak' }).click()
  // Tambah Abang pada aktiviti Mak: kedua-duanya kongsi tarikh yang sama, dengan warna masing-masing
  await expect(a.getByRole('button', { name: 'Mak', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await a.getByRole('button', { name: 'Mak', exact: true }).click()
  await a.getByRole('button', { name: 'Simpan' }).click()
  await expect(a.getByRole('alert')).toHaveText('Pilih siapa yang ikut.')
  await a.getByRole('button', { name: 'Mak', exact: true }).click()
  await a.getByRole('button', { name: 'Abang', exact: true }).click()
  await a.getByRole('button', { name: /^Tempat: / }).click()
  await a.getByLabel('Nama tempat').fill('Rumah')
  await a.getByRole('button', { name: 'Siap' }).click()
  await a.getByRole('button', { name: 'Simpan' }).click()
  await expect(async () => { await segar(b); await expect(b.locator('.senarai')).toContainText('Rumah', { timeout: 500 }) }).toPass()
  await expect(b.locator('.senarai button', { hasText: 'Hari jadi Mak' }).locator('.orang > span')).toHaveText(['Abang', 'Mak'])
  const warna = (p: Page) => p.locator('.senarai button', { hasText: 'Hari jadi Mak' }).locator('.orang > span').evaluateAll((e) => e.map((x) => getComputedStyle(x).backgroundColor))
  expect(new Set(await warna(a)).size).toBe(2)
  expect(await warna(b)).toEqual(await warna(a)) // warna sama di semua phone
  await a.locator('.senarai button', { hasText: 'Hari jadi Mak' }).click()
  await a.getByRole('button', { name: 'Padam Hari jadi Mak' }).click()
  await a.getByRole('button', { name: 'Betul padam Hari jadi Mak?' }).click()
  await expect(async () => { await segar(b); await expect(b.locator('.senarai')).not.toContainText('Hari jadi Mak', { timeout: 500 }) }).toPass()

  // Dikeluarkan: acara lama kekal, tetapi tiada lagi yang baru
  await keluarga(a)
  await jemput(a)
  await a.getByRole('button', { name: 'Buang Mak' }).click()
  await a.getByRole('button', { name: 'Betul buang Mak?' }).click()
  await expect(a.locator('.kod b')).not.toHaveText(kod)
  await tutup(a)
  await segar(b)
  await tetapan(b)
  await expect(b.getByText('bukan lagi ahli Keluarga')).toBeVisible()
  await expect(b.locator('.label-nama')).toHaveCount(0)
  await tutup(b)
  await tambah(a, 'Rahsia')
  await segar(b)
  await expect(b.locator('.senarai')).toContainText('Kenduri Along')
  await expect(b.locator('.senarai')).not.toContainText('Rahsia')
})

test('perubahan semasa tiada internet dihantar kemudian', async ({ browser }) => {
  const a = await phone(browser)
  await tetapan(a)
  await a.getByRole('button', { name: 'Kalendar baru' }).click()
  await a.getByLabel('Nama anda').fill('Abang')
  await a.getByRole('button', { name: 'Buat', exact: true }).click()
  await jemput(a)
  const kod = (await a.locator('.kod b').textContent())!
  await tutup(a)
  await a.context().setOffline(true)
  await tambah(a, 'Tambah masa offline')
  await keluarga(a)
  await expect(a.getByText('1 perubahan belum dihantar.')).toBeVisible()
  await tutup(a)
  await a.context().setOffline(false)
  await expect.poll(() => a.evaluate(() => JSON.parse(localStorage['kalendarku.kalendar'])[0].belum)).toEqual([])
  const b = await phone(browser)
  await tetapan(b)
  await b.getByRole('button', { name: 'Masukkan kod' }).click()
  await b.getByLabel('Nama anda').fill('Mak')
  await b.getByLabel('Kod jemputan').fill('AAAA-AAAA')
  await b.getByRole('button', { name: 'Masuk', exact: true }).click()
  await expect(b.getByRole('alert')).toContainText('Kod ini salah')
  await b.getByLabel('Kod jemputan').fill(kod.toLowerCase())
  await b.getByRole('button', { name: 'Masuk', exact: true }).click()
  await tutup(b)
  await expect(b.locator('.senarai')).toContainText('Tambah masa offline')
})

test('phone tanpa kebenaran hanya nampak tempat isi kod', async ({ browser }) => {
  const a = await phone(browser)
  await a.route('**/api/keluarga/senarai', (r) => r.fulfill({ json: { ok: true, boleh: false, kalendar: [] } }))
  const jawab = a.waitForResponse('**/api/keluarga/senarai')
  await tetapan(a)
  await jawab
  await expect(a.getByRole('button', { name: 'Masukkan kod' })).toBeVisible()
  await expect(a.getByRole('button', { name: 'Kalendar baru' })).toHaveCount(0)
  await a.screenshot({ path: 'test-results/tanpa-izin.png' })
  await a.getByRole('button', { name: 'Masukkan kod' }).click()
  await expect(a.getByLabel('Kod jemputan')).toBeVisible()
})

test('simpanan phone hilang: kalendar kembali bila Tetapan dibuka', async ({ browser }) => {
  const a = await phone(browser)
  await tetapan(a)
  await a.getByRole('button', { name: 'Kalendar baru' }).click()
  await a.getByLabel('Nama anda').fill('Ayah')
  await a.getByRole('button', { name: 'Buat', exact: true }).click()
  await expect(a.locator('.ahli')).toHaveCount(1)
  await tutup(a)
  await tambah(a, 'Kenduri rumah')
  await expect.poll(() => a.evaluate(() => JSON.parse(localStorage['kalendarku.kalendar'])[0].belum)).toEqual([])
  await a.evaluate(() => localStorage.clear())
  await a.reload()
  await expect(a.locator('.senarai')).not.toContainText('Kenduri rumah')
  await tetapan(a)
  await expect(a.getByRole('dialog').getByRole('button', { name: /^Keluarga/ })).toBeVisible()
  await expect(a.getByRole('button', { name: 'Kalendar baru' })).toBeVisible()
  await a.screenshot({ path: 'test-results/dengan-izin.png' })
  await tutup(a)
  await expect(a.locator('.senarai')).toContainText('Kenduri rumah')
})

const buatKeluarga = async (page: Page) => {
  await tetapan(page)
  await page.getByRole('button', { name: 'Kalendar baru' }).click()
  await page.getByLabel('Nama anda').fill('Ayah')
  await page.getByRole('button', { name: 'Buat', exact: true }).click()
  await jemput(page)
}

test('QR di skrin boleh discan dari gambar oleh app di phone lain', async ({ browser }) => {
  const a = await phone(browser), b = await phone(browser)
  await buatKeluarga(a)
  const kod = (await a.locator('.kod b').textContent())!
  await a.locator('.qr').scrollIntoViewIfNeeded()
  await a.waitForTimeout(400)
  const gambar = await a.screenshot({ path: 'test-results/qr.png' })
  await tetapan(b)
  await b.getByRole('button', { name: 'Masukkan kod' }).click()
  await b.getByRole('button', { name: 'Scan QR jemputan' }).click()
  await b.getByLabel('Pilih gambar dari phone').setInputFiles({ name: 'qr.png', mimeType: 'image/png', buffer: gambar })
  await expect(b.getByLabel('Kod jemputan')).toHaveValue(kod)
  await b.getByLabel('Nama anda').fill('Mak')
  await b.getByRole('button', { name: 'Masuk', exact: true }).click()
  await expect(b.locator('.ahli')).toHaveText([/Ayah/, /Mak \(anda\)/])
})

test('membuka halaman kalendar membuat kod baru kalau yang lama sudah tiada', async ({ browser }) => {
  const a = await phone(browser)
  let baru = 0
  await a.route('**/api/keluarga/kod', (r) => { baru++; return r.continue() })
  await a.route('**/api/keluarga/segerak', async (r) => { const j = await r.fetch(), x = await j.json(); await r.fulfill({ response: j, json: baru ? x : { ...x, kod: null } }) })
  await buatKeluarga(a)
  expect(baru).toBe(1)
  await tutup(a)
  await keluarga(a)
  await jemput(a)
  expect(baru).toBe(1) // kod yang masih sah tak diganti
})

test('QR hilang sendiri selepas sejam, dan admin boleh buat yang baru', async ({ browser }) => {
  const a = await (await browser.newContext()).newPage()
  await a.clock.install({ time: new Date() })
  await a.goto('/')
  await buatKeluarga(a)
  const lama = await a.locator('.kod b').textContent()
  await expect(a.locator('.kod')).toContainText(/Tamat\d/)
  await a.clock.fastForward(58 * 60_000)
  await expect(a.locator('.qr')).toBeVisible()
  await a.clock.fastForward(3 * 60_000)
  await expect(a.locator('.kod')).toHaveCount(0)
  await a.screenshot({ path: 'test-results/qr-tamat.png' })
  await a.clock.setSystemTime(new Date())
  await a.getByRole('button', { name: 'Tunjuk QR' }).click()
  await jemput(a)
  await expect(a.locator('.kod b')).not.toHaveText(lama!)
})

for (const [lebar, besar] of [[320, 100], [360, 100], [360, 200]]) test(`tiket QR muat pada lebar ${lebar}, tulisan ${besar}%`, async ({ browser }) => {
  const p = await (await browser.newContext({ viewport: { width: lebar, height: 640 } })).newPage()
  await p.goto('/')
  await buatKeluarga(p)
  await p.evaluate((b) => document.documentElement.style.setProperty('font-size', b + '%', 'important'), besar)
  await p.locator('.qr').scrollIntoViewIfNeeded()
  await p.waitForTimeout(400)
  await p.screenshot({ path: `test-results/tiket-${lebar}-${besar}.png` })
  const [q, k] = [(await p.locator('.qr').boundingBox())!, (await p.locator('.kod').boundingBox())!]
  expect(q.width).toBeGreaterThan(200); expect(Math.abs(q.width - q.height)).toBeLessThan(1)
  expect([q.x >= k.x, q.x + q.width <= k.x + k.width]).toEqual([true, true])
  expect(await p.locator('dialog').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0)
})
