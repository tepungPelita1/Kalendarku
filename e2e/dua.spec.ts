import { expect, test, type Browser, type Page } from '@playwright/test'
import { putarMasa } from './roda'

type Saiz = { width: number; height: number }
const phone = async (browser: Browser, saiz: Saiz, jalan = '/') => {
  const c = await browser.newContext({ viewport: saiz }), page = await c.newPage()
  await page.clock.setSystemTime(new Date()) // kod jemputan ikut masa sebenar server
  await page.goto(jalan)
  return page
}
const butang = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const tutup = async (page: Page) => { await butang(page, 'Tutup').click(); await expect(page.getByRole('dialog')).toHaveCount(0) }
const simpan = async (page: Page, nama: string) => { await page.getByLabel('Aktiviti').fill(nama); await butang(page, 'Simpan').click(); await expect(page.getByRole('dialog')).toHaveCount(0) }
const segar = (page: Page) => page.evaluate(() => { dispatchEvent(new Event('online')) })
const penukar = (page: Page) => page.getByRole('button', { name: /Tukar kalendar$/ })
const masuk = async (page: Page, kalendar: string) => { await penukar(page).click(); await page.getByRole('radio', { name: new RegExp('^' + kalendar) }).click(); await expect(page.getByRole('dialog')).toHaveCount(0) }
const buat = async (page: Page, kalendar: string, nama: string) => {
  await butang(page, 'Tetapan').click()
  await butang(page, 'Buat kalendar').click()
  await page.getByLabel('Nama kalendar').fill(kalendar)
  await page.getByLabel('Nama anda').fill(nama)
  await butang(page, 'Buat').click()
  await expect(page.locator('.kod')).toContainText('Jemputan masuk' + kalendar) // kod kalendar lain mungkin masih di skrin
  const kod = (await page.locator('.kod b').textContent())!.replace('-', '')
  await tutup(page)
  return kod
}
const sertai = async (page: Page, nama: string) => { await page.getByLabel('Nama anda').fill(nama); await butang(page, 'Masuk').click(); await expect(page.locator('.ahli').first()).toBeVisible(); await tutup(page) }
/** Tiada apa-apa melebihi lebar skrin. */
const muat = (page: Page) => expect(page.evaluate(() => [...document.querySelectorAll('html, .skrin, nav, dialog, .judul, .tukar button')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.className || e.tagName))).resolves.toEqual([])

for (const saiz of [{ width: 360, height: 740 }, { width: 320, height: 640 }]) test(`dua kalendar kekal berasingan, lebar ${saiz.width}`, async ({ browser }) => {
  test.setTimeout(60_000)
  const gambar = async (p: Page, n: string, atas = true) => { if (atas) await p.locator('main').evaluate((e) => { e.scrollTop = 0 }); await p.screenshot({ path: `test-results/dua-${saiz.width}-${n}.png` }) }
  const ayah = await phone(browser, saiz)
  const kodKeluarga = await buat(ayah, 'Keluarga', 'Ayah')
  await expect(penukar(ayah)).toHaveCount(0) // satu kalendar: tiada penukar
  await butang(ayah, 'Tambah').click()
  await putarMasa(ayah, { Jam: '8', Minit: '00', 'Pagi atau petang': 'pagi' })
  await simpan(ayah, 'Kenduri rumah')
  await gambar(ayah, 'satu')
  const kodSarapan = await buat(ayah, 'Sarapan', 'Haji Man')
  await expect(penukar(ayah)).toHaveAccessibleName('Kalendar: Semua. Tukar kalendar')

  // Dalam Semua, acara baru meminta satu kalendar dahulu
  await butang(ayah, 'Tambah').click()
  await expect(ayah.getByRole('dialog', { name: 'Masuk kalendar dahulu' })).toBeVisible()
  await gambar(ayah, 'pilih')
  await ayah.getByRole('radio', { name: /^Sarapan/ }).click()
  await expect(ayah.getByRole('dialog', { name: 'Tambah: Sarapan' })).toBeVisible()
  await expect(ayah.getByLabel('Kongsi dengan Sarapan')).toBeChecked()
  await expect(ayah.getByText('Tarikh ini sudah ada: Kenduri rumah (Keluarga)')).toBeVisible()
  await muat(ayah)
  await gambar(ayah, 'borang')
  await putarMasa(ayah, { Jam: '9', Minit: '30', 'Pagi atau petang': 'pagi' })
  await simpan(ayah, 'Nasi lemak')
  await expect(ayah.locator('.senarai')).toContainText('Nasi lemak')
  await expect(ayah.locator('.senarai')).not.toContainText('Kenduri rumah')
  await expect(ayah.locator('.label-nama')).toHaveText('Haji ManSarapan')
  await gambar(ayah, 'sarapan')
  await masuk(ayah, 'Semua')
  await expect(ayah.locator('.senarai')).toContainText('Kenduri rumah')
  await expect(ayah.locator('.senarai')).toContainText('Bertembung dengan Kenduri rumah')
  await muat(ayah)
  await gambar(ayah, 'semua')
  await ayah.locator('.ke-tetapan').scrollIntoViewIfNeeded()
  await gambar(ayah, 'senarai', false)

  // Kawan hanya ada Sarapan: tiada penukar, dan tiada satu pun acara keluarga dalam phonenya
  expect(kodSarapan).not.toBe(kodKeluarga)
  expect(await ayah.evaluate(() => JSON.parse(localStorage['kalendarku.kalendar']).map((k: { nama: string; kod: { kod: string } }) => [k.nama, k.kod.kod]))).toEqual([['Keluarga', kodKeluarga], ['Sarapan', kodSarapan]])
  const kawan = await phone(browser, saiz, '/#kod=' + kodSarapan)
  await sertai(kawan, 'Pak Mat')
  await expect(kawan.locator('.senarai')).toContainText('Nasi lemak')
  await expect(penukar(kawan)).toHaveCount(0)
  expect(await kawan.evaluate(() => JSON.stringify(localStorage))).not.toMatch(/Kenduri rumah|Keluarga|"Ayah"/)
  await butang(kawan, 'Tambah').click()
  await simpan(kawan, 'Roti canai')

  // Emak hanya ada Keluarga
  const emak = await phone(browser, saiz, '/#kod=' + kodKeluarga)
  await sertai(emak, 'Emak')
  await expect(emak.locator('.senarai')).toContainText('Kenduri rumah')
  expect(await emak.evaluate(() => JSON.stringify(localStorage))).not.toMatch(/Nasi lemak|Roti canai|Sarapan|Pak Mat/)

  await expect(async () => { await segar(ayah); await expect(ayah.locator('.senarai')).toContainText('Roti canai', { timeout: 500 }) }).toPass()
  await expect(ayah.locator('.lebih')).toHaveText('+1') // tiga acara, dua pelekat
  await expect(ayah.locator('.senarai button', { hasText: 'Roti canai' }).locator('.orang')).toHaveText('Pak Mat')

  // Pilihan diingat selepas dibuka semula, dan tekan lama membuka helaian yang sama
  await masuk(ayah, 'Keluarga')
  await expect.poll(() => ayah.evaluate(() => history.state)).toBeNull()
  await ayah.reload()
  await expect(penukar(ayah)).toHaveAccessibleName('Kalendar: Keluarga. Tukar kalendar')
  await expect(ayah.locator('.senarai')).not.toContainText('Nasi lemak')
  const k = (await penukar(ayah).boundingBox())!, s = await ayah.context().newCDPSession(ayah)
  await s.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: k.x + k.width / 2, y: k.y + k.height / 2 }] })
  await ayah.waitForTimeout(700)
  await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await ayah.waitForTimeout(400)
  await expect(ayah.getByRole('dialog', { name: 'Tengok kalendar' })).toBeVisible()
  await muat(ayah)
  await gambar(ayah, 'tukar')
  await butang(ayah, 'Ahli dan kod jemputan').click()
  await muat(ayah)
  await gambar(ayah, 'tetapan')

  // Nama kalendar yang sama ditolak
  await butang(ayah, 'Buat kalendar').click()
  await ayah.getByLabel('Nama kalendar').fill('sarapan')
  await butang(ayah, 'Buat').click()
  await expect(ayah.getByRole('alert')).toHaveText('Nama ini sudah ada. Guna nama lain.')

  // Keluar dari Sarapan: Keluarga tak terusik, dan penukar hilang semula
  await butang(ayah, 'Kembali').click()
  await ayah.getByRole('button', { name: /^Sarapan/ }).click()
  await expect(ayah.getByRole('dialog', { name: 'Sarapan' })).toContainText('Pak Mat')
  await gambar(ayah, 'ahli')
  await butang(ayah, 'Keluar dari Sarapan').click()
  await ayah.getByRole('button', { name: /^Betul keluar/ }).click()
  await expect(ayah.getByRole('dialog', { name: 'Tetapan' })).toBeVisible()
  await tutup(ayah)
  await expect(penukar(ayah)).toHaveCount(0)
  await expect(ayah.locator('.senarai')).toContainText('Kenduri rumah')
  await segar(kawan)
  await expect(kawan.locator('.senarai')).toContainText('Nasi lemak')
  await butang(ayah, 'Tahun').click()
  await muat(ayah)
  await gambar(ayah, 'tahun')
})

test('nama orang tak dipotong oleh nama kalendar yang panjang', async ({ browser }) => {
  const p = await phone(browser, { width: 320, height: 640 })
  await buat(p, 'Keluarga', 'Ayah')
  await buat(p, 'Sarapan Taman Melati', 'Haji Man')
  await masuk(p, 'Sarapan')
  expect(await p.locator('.label-nama button > span').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0)
  expect(await p.locator('.judul').evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0)
})

test('data versi lama berpindah tanpa kehilangan acara', async ({ browser }) => {
  const a = await phone(browser, { width: 360, height: 740 })
  await buat(a, 'Keluarga', 'Ayah')
  await butang(a, 'Tambah').click()
  await simpan(a, 'Acara keluarga lama')
  await expect.poll(() => a.evaluate(() => JSON.parse(localStorage['kalendarku.kalendar'])[0].belum)).toEqual([])
  // Bina semula simpanan dan cookie seperti yang ditulis oleh versi lama
  await a.evaluate(() => {
    const [k] = JSON.parse(localStorage['kalendarku.kalendar']), acara = JSON.parse(localStorage['kalendarku.acara2'])
    const { id: _i, nama: _n, ...lama } = k
    localStorage.clear()
    localStorage['kalendarku.keluarga'] = JSON.stringify(lama)
    localStorage['kalendarku.acara'] = JSON.stringify([...acara.map(({ kal, ...x }: { kal: number }) => ({ ...x, kongsi: true })), { ...acara[0], kal: undefined, id: 'peribadi', nama: 'Acara peribadi lama' }])
  })
  const pas = (await a.context().cookies()).find((c) => c.name.startsWith('kalendarku-'))!
  await a.context().clearCookies()
  await a.context().addCookies([{ ...pas, name: 'kalendarku' }])
  await a.reload()
  await expect(a.locator('.senarai')).toContainText('Acara keluarga lama')
  await expect(a.locator('.senarai')).toContainText('Acara peribadi lama')
  await expect(a.locator('.label-nama')).toHaveText('Ayah')
  await expect.poll(() => a.evaluate(() => JSON.parse(localStorage['kalendarku.kalendar'])[0].id)).toBeGreaterThan(0)
  await butang(a, 'Tambah').click()
  await simpan(a, 'Selepas pindah')
  await expect.poll(() => a.evaluate(() => JSON.parse(localStorage['kalendarku.kalendar'])[0].belum)).toEqual([])
  const kod = await buat(a, 'Sarapan', 'Haji Man')
  expect(kod).toHaveLength(8)
  await expect(a.locator('.senarai')).toContainText('Acara keluarga lama')
  expect(await a.evaluate(() => !!localStorage['kalendarku.keluarga'] && !!localStorage['kalendarku.acara'])).toBe(true) // salinan lama tak disentuh
})
