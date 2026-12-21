import { expect, test, type Page } from '@playwright/test'

const buka = async (page: Page, masa = '2026-12-21T10:00:00+08:00') => {
  await page.clock.install({ time: new Date(masa) })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
}
const tarikh = (page: Page, t: string) => page.getByRole('button', { name: t })
const maju = async (page: Page, n: number) => { for (let i = 0; i < n; i++) await page.getByRole('button', { name: 'Bulan seterusnya' }).click() }
const tahan = async (page: Page, t: string, gerak = 0) => {
  const k = (await tarikh(page, t).boundingBox())!
  await page.mouse.move(k.x + k.width / 2, k.y + k.height / 2)
  await page.mouse.down()
  if (gerak) await page.mouse.move(k.x + k.width / 2, k.y + k.height / 2 + gerak)
  await page.waitForTimeout(750)
  await page.mouse.up()
}
/** Menutup helaian mengundur sejarah browser secara async. Tunggu ia selesai dahulu, kalau tidak reload dibatalkan. */
const muatSemula = async (page: Page) => { await expect.poll(() => page.evaluate(() => history.state)).toBeNull(); await page.reload() }
let ralat: string[] = []
test.beforeEach(({ page }) => { ralat = []; page.on('pageerror', (e) => ralat.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') ralat.push(m.text()) }) })
test.afterEach(() => expect(ralat).toEqual([]))

test('hari ini dan cuti seterusnya ikut waktu Malaysia', async ({ page }) => {
  await buka(page, '2026-12-21T00:30:00+08:00') // masih 20 Disember di New York
  await expect(page.locator('.atas')).toContainText('Isnin21 Disember4 hari lagi cuti Krismas')
  await expect(page.locator('[aria-current=date]')).toHaveAccessibleName(/^Isnin, 21 Disember 2026.*hari ini$/)
})

test('hari cuti disebut pada hari itu', async ({ page }) => {
  await buka(page, '2026-12-25T09:00:00+08:00')
  await expect(page.locator('.atas')).toContainText('Hari ini cuti Krismas')
})

test('nama hari sebaris dengan nombor dalam setiap bulan', async ({ page }) => {
  await buka(page)
  for (let i = 0; i < 13; i++) {
    expect(await page.evaluate(() => {
      const tengah = (e: Element) => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return (b.top + b.bottom) / 2 }
      const nama = [...document.querySelectorAll('.nama-hari')].map(tengah)
      const salah = [...document.querySelectorAll<HTMLElement>('.petak')].filter((p) => Math.abs(tengah(p.querySelector('.nombor')!) - nama[+p.style.gridRow.split(' ')[0] - 1]) > 1)
      return [salah.length, document.documentElement.scrollWidth, document.querySelector('.skrin')!.scrollWidth]
    })).toEqual([0, 360, 360])
    await maju(page, 1)
  }
})

test('tukar bulan dengan butang dan leret', async ({ page }) => {
  await buka(page)
  const h1 = page.getByRole('heading', { level: 1 })
  await expect(page.getByRole('button', { name: 'Bulan sebelum' })).toBeDisabled()
  const leret = (a: number, z: number) => page.locator('main').evaluate((m, [a, z]) => {
    const s = (jenis: string, x: number) => m.dispatchEvent(new TouchEvent(jenis, { bubbles: true, changedTouches: [new Touch({ identifier: 1, target: m, clientX: x, clientY: 300 })] }))
    s('touchstart', a); s('touchend', z)
  }, [a, z])
  await leret(300, 100)
  await expect(h1).toHaveText('Januari 2027')
  await leret(100, 130)
  await expect(h1).toHaveText('Januari 2027')
  await leret(100, 300)
  await expect(h1).toHaveText('Disember 2026')
  await maju(page, 13)
  await expect(h1).toHaveText('Januari 2028')
  await expect(page.getByText('Data cuti 2028 belum ada.')).toBeVisible()
  await expect(page.locator('.tarikh')).toHaveCount(31)
  await page.getByRole('button', { name: 'Balik hari ini' }).click()
  await expect(h1).toHaveText('Disember 2026')
})

test('tekan sekali buka butiran, dan butang kembali menutupnya', async ({ page }) => {
  await buka(page)
  await tarikh(page, 'Jumaat, 25 Disember 2026').click()
  const d = page.getByRole('dialog', { name: 'Jumaat, 25 Disember 2026' })
  await expect(d).toContainText('Krismas')
  await expect(d).toContainText('15 Rejab 1448')
  await page.goBack()
  await expect(d).toHaveCount(0)
  await tarikh(page, 'Jumaat, 25 Disember 2026').click()
  await expect(d).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(d).toHaveCount(0)
  await page.getByRole('button', { name: 'Tahun', exact: true }).click() // serta-merta selepas tutup
  await expect.poll(() => page.evaluate(() => history.state)).toEqual({ lapis: 1 })
  await page.goBack()
  await expect(page.locator('.bulan')).toBeVisible()
})

test('tekan lama keluarkan buih dalam skrin', async ({ page }) => {
  await buka(page)
  await maju(page, 2)
  for (const t of ['Sabtu, 6 Februari 2027', 'Ahad, 7 Februari 2027', 'Rabu, 24 Februari 2027']) {
    await tahan(page, t)
    const b = page.locator('.buih')
    await expect(b).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    const k = (await b.boundingBox())!
    expect(k.x).toBeGreaterThanOrEqual(0); expect(k.x + k.width).toBeLessThanOrEqual(360); expect(k.y).toBeGreaterThanOrEqual(0)
    await page.locator('.tirai').click({ position: { x: 5, y: 5 } })
    await expect(b).toHaveCount(0)
  }
  await tahan(page, 'Ahad, 7 Februari 2027', 20) // jari bergerak: bukan tekan lama
  await expect(page.locator('.buih')).toHaveCount(0)
})

test('cuti sekolah boleh ditutup dan pilihan diingat', async ({ page }) => {
  await buka(page)
  await maju(page, 3)
  await expect(page.locator('.jalur')).toHaveCount(9)
  await expect(page.locator('.senarai')).toContainText('6 hingga 14 Mac (9 hari)')
  await page.getByRole('button', { name: 'Tetapan' }).click()
  await page.getByRole('switch', { name: 'Cuti sekolah' }).click()
  await page.getByRole('switch', { name: 'Hari gaji kerajaan' }).click()
  await page.getByRole('button', { name: 'Tutup', exact: true }).click()
  await expect(page.locator('.jalur')).toHaveCount(0)
  await expect(page.locator('.senarai')).toContainText('Hari gaji kerajaan')
  await muatSemula(page)
  await maju(page, 3)
  await expect(page.locator('.jalur')).toHaveCount(0)
  await expect(page.locator('.senarai')).not.toContainText('6 hingga 14 Mac')
})

test('tambah, ubah dan padam acara sendiri', async ({ page }) => {
  await buka(page)
  await tarikh(page, 'Rabu, 23 Disember 2026').click()
  await page.getByRole('button', { name: '+ Tambah pada tarikh ini' }).click()
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('alert')).toHaveText('Isi nama dahulu.')
  await page.getByLabel('Nama').fill('Bercuti <b>Melaka</b>')
  await expect(page.getByLabel('Tarikh')).toHaveValue('2026-12-23')
  await page.getByLabel('Sampai').fill('2026-12-22')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('alert')).toContainText('selepas tarikh mula')
  await page.getByLabel('Sampai').fill('2026-12-24')
  await page.getByLabel('Masa').fill('15:30')
  await expect(page.getByRole('link', { name: 'Buka di Google Maps' })).toHaveCount(0)
  await page.getByLabel('Tempat').fill('Hotel & Spa')
  await expect(page.getByRole('link', { name: 'Buka di Google Maps' })).toHaveAttribute('href', /query=Hotel%20%26%20Spa$/)
  await page.locator('.warna label').nth(1).click()
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await muatSemula(page)
  await expect(tarikh(page, 'Khamis, 24 Disember 2026')).toHaveAccessibleName(/Bercuti <b>Melaka<\/b>/)
  await expect(page.locator('.cop.acara')).toHaveText('23–24')

  await tarikh(page, 'Khamis, 24 Disember 2026').click()
  await expect(page.getByRole('dialog')).toContainText('3.30 petang')
  expect((await page.getByRole('button', { name: 'Ubah' }).boundingBox())!.height).toBeLessThan(46) // satu baris sahaja
  await page.getByRole('button', { name: 'Ubah' }).click()
  await expect(page.getByLabel('Nama')).toHaveValue('Bercuti <b>Melaka</b>')
  await expect(page.getByLabel('Oren')).toBeChecked()
  await page.getByLabel('Nama').fill('Bayar bil')
  await page.getByLabel('Ulang').selectOption('bulan')
  await expect(page.getByLabel('Sampai')).toHaveCount(0)
  await expect(page.getByLabel('Nama')).toHaveValue('Bayar bil')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.locator('.cop.acara')).toHaveText('23')
  await maju(page, 1)
  await expect(tarikh(page, 'Sabtu, 23 Januari 2027')).toHaveAccessibleName(/Bayar bil/)

  await tarikh(page, 'Sabtu, 23 Januari 2027').click()
  await page.getByRole('button', { name: 'Padam Bayar bil' }).click()
  await page.getByRole('button', { name: 'Betul padam semua ulangan Bayar bil?' }).click()
  await expect(page.locator('.cop.acara')).toHaveCount(0)
  await muatSemula(page)
  await expect(page.locator('.cop.acara')).toHaveCount(0)
})

test('beritahu kalau phone tak dapat simpan', async ({ page }) => {
  await buka(page)
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('penuh') } })
  await page.getByRole('button', { name: 'Tambah' }).click()
  await page.getByLabel('Nama').fill('Uji')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('alert')).toContainText('Tak dapat simpan')
  await expect(page.getByLabel('Nama')).toHaveValue('Uji')
})

test('paparan setahun dan cuti panjang', async ({ page }) => {
  await buka(page)
  await page.getByRole('button', { name: 'Tahun', exact: true }).click()
  await expect(page.locator('.dua-belas > button')).toHaveCount(12)
  await expect(page.locator('.mini .cuti')).toHaveCount(22)
  await page.getByRole('button', { name: 'Senarai cuti panjang' }).click()
  await expect(page.getByRole('dialog')).toContainText('4 hari, Tahun Baru Cina')
  await page.getByRole('button', { name: 'Tutup', exact: true }).click()
  await page.getByRole('button', { name: 'Tahun seterusnya' }).click()
  await expect(page.getByText('Data cuti 2028 belum ada.')).toBeVisible()
  await page.getByRole('button', { name: 'Tahun sebelum' }).click()
  await page.getByRole('button', { name: 'Oktober 2027' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Oktober 2027')
})

test('hari ini bertukar lepas tengah malam', async ({ page }) => {
  await buka(page, '2026-12-31T23:58:00+08:00')
  await expect(page.locator('.tarikh-kini')).toHaveText('31 Disember')
  await page.clock.fastForward('03:00')
  await expect(page.locator('.tarikh-kini')).toHaveText('1 Januari')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Januari 2027')
})

for (const saiz of ['112.5%', '200%']) test(`tulisan ${saiz}: tiada yang bertindih atau terkeluar`, async ({ page }) => {
  await buka(page)
  await page.evaluate((s) => document.documentElement.style.setProperty('font-size', s, 'important'), saiz)
  const semak = () => page.evaluate(() => {
    const skop = document.querySelector('dialog') ?? document.body
    const kecil = [...skop.querySelectorAll('button')].filter((b) => b.checkVisibility()).map((b) => ({ n: b.ariaLabel || b.textContent, r: b.getBoundingClientRect() })).filter(({ r }) => r.width < 43.5 || r.height < 43.5).map((x) => `${x.n} ${x.r.width}x${x.r.height}`)
    const lebar = [...document.querySelectorAll('body, .skrin, nav, dialog')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.className || e.tagName)
    const n = [...document.querySelectorAll('.nombor, .islam')].map((e) => e.getBoundingClientRect())
    const tindih = n.filter((a, i) => n.some((b, j) => j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 3 && b.top < a.bottom - 3)).length
    const potong = [...document.querySelectorAll('nav button, h1')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent)
    return { kecil, lebar, tindih, potong }
  })
  const bersih = { kecil: [], lebar: [], tindih: 0, potong: [] }
  expect(await semak()).toEqual(bersih)
  await maju(page, 9)
  expect(await semak()).toEqual(bersih)
  await page.getByRole('button', { name: 'Tambah' }).click()
  expect(await semak()).toEqual(bersih)
  await page.getByRole('button', { name: 'Tutup', exact: true }).click()
  await page.getByRole('button', { name: 'Scan' }).click()
  await expect(page.getByLabel('Pilih gambar dari phone')).toBeEnabled()
  expect(await semak()).toEqual(bersih)
  await page.getByRole('button', { name: 'Tutup', exact: true }).click()
  await page.getByRole('button', { name: 'Tetapan' }).click()
  await expect(page.getByRole('switch', { name: 'Tulisan lebih besar' })).toHaveCount(0)
  expect(await semak()).toEqual(bersih)
  await page.getByRole('button', { name: 'Saya ada kod' }).click()
  expect(await semak()).toEqual(bersih)
  await page.getByRole('button', { name: 'Tutup', exact: true }).click()
  await page.getByRole('button', { name: 'Tahun', exact: true }).click()
  expect(await semak()).toEqual(bersih)
})
