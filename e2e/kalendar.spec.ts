import { expect, test, type Page } from '@playwright/test'
import { medan, pilihTarikh, putarMasa, scan, siap } from './roda'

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
  await expect(page.locator('.senarai button', { hasText: 'Krismas' })).toContainText('4 hari lagi')
  await expect(page.locator('[aria-current=date]')).toHaveAccessibleName(/^Isnin, 21 Disember 2026.*hari ini$/)
})

test('hari cuti disebut pada hari itu', async ({ page }) => {
  await buka(page, '2026-12-25T09:00:00+08:00')
  await expect(page.locator('.senarai button', { hasText: 'Krismas' })).toContainText('hari ini')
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
  await page.getByRole('button', { name: 'Hari ini', exact: true }).click()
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
  await page.getByRole('button', { name: 'Tetapan', exact: true }).click()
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
  await page.getByRole('button', { name: 'Tambah pada tarikh ini' }).click()
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('alert')).toHaveText('Isi aktiviti dahulu.')
  await page.getByLabel('Aktiviti').fill('Bercuti <b>Melaka</b>')
  await expect(medan(page, 'Dari')).toHaveAccessibleName('Dari: Rab, 23 Disember 2026')
  await expect(page.getByLabel('Nota')).toBeHidden()
  await expect(page.locator('form button:visible')).toHaveCount(10) // borang kosong tak boleh jadi penuh dengan butang semula
  await expect(page.getByRole('button', { name: 'Kurang sehari' })).toBeDisabled()
  await page.getByRole('button', { name: 'Tambah sehari' }).click()
  await expect(medan(page, 'Sampai')).toHaveAccessibleName('Sampai: Kha, 24 Disember 2026')
  await putarMasa(page, { Jam: '3', Minit: '30', 'Pagi atau petang': 'petang' })
  await medan(page, 'Tempat').click()
  await expect(page.getByRole('link', { name: 'Buka di Google Maps' })).toHaveCount(0)
  await page.getByLabel('Nama tempat').fill('Hotel & Spa')
  await expect(page.getByRole('link', { name: 'Buka di Google Maps' })).toHaveAttribute('href', /query=Hotel%20%26%20Spa$/)
  await siap(page)
  await expect(medan(page, 'Tempat')).toHaveAccessibleName('Tempat: Hotel & Spa')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await muatSemula(page)
  await expect(tarikh(page, 'Khamis, 24 Disember 2026')).toHaveAccessibleName(/Bercuti <b>Melaka<\/b>/)
  await expect(page.locator('.cop.acara')).toHaveText('23–24')

  await tarikh(page, 'Khamis, 24 Disember 2026').click()
  await expect(page.getByRole('dialog')).toContainText('3.30 petang')
  expect((await page.getByRole('button', { name: 'Ubah' }).boundingBox())!.height).toBeLessThan(50) // satu baris sahaja
  await page.getByRole('button', { name: 'Ubah' }).click()
  await expect(page.getByLabel('Aktiviti')).toHaveValue('Bercuti <b>Melaka</b>')
  await expect(page.getByRole('radio')).toHaveCount(0) // warna ikut ahli, tak boleh dipilih
  await expect(page.getByLabel('Ulang')).toHaveCount(0)
  await page.getByLabel('Aktiviti').fill('Cuti Melaka')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await tarikh(page, 'Khamis, 24 Disember 2026').click()
  await page.getByRole('button', { name: 'Padam Cuti Melaka' }).click()
  await page.getByRole('button', { name: 'Betul padam Cuti Melaka?' }).click()
  await expect(page.locator('.cop.acara')).toHaveCount(0)
})

test('acara berulang dari versi lama kekal berulang selepas diubah', async ({ page }) => {
  await buka(page)
  await page.evaluate(() => { localStorage['kalendarku.acara'] = JSON.stringify([{ id: 'a', nama: 'Bil', mula: '2026-12-23', tamat: '2026-12-23', masa: '', tempat: '', nota: '', ulang: 'bulan', warna: '#e8500c' }]) })
  await muatSemula(page)
  await tarikh(page, 'Rabu, 23 Disember 2026').click()
  await page.getByRole('button', { name: 'Ubah' }).click()
  await expect(page.getByText('Acara ini berulang setiap bulan.')).toBeVisible()
  await expect(medan(page, 'Sampai')).toHaveCount(0)
  await page.getByLabel('Aktiviti').fill('Bayar bil')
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

test('Ramadan dan Syawal berwarna, dan ikut suis tarikh Islam', async ({ page }) => {
  await buka(page, '2027-03-12T10:00:00+08:00')
  await expect(page.locator('.grid .ramadan')).toHaveCount(9)
  await expect(page.locator('.grid .syawal')).toHaveCount(22)
  await expect(page.locator('.julat')).toHaveText('Ramadan – Syawal 1448')
  // Kapsul tak menyentuh bulatan di atasnya atau garisan di bawahnya
  expect(await page.locator('.grid .khas').evaluateAll((e) => e.filter((x) => { const k = x.getBoundingClientRect(), n = x.parentElement!.querySelector('.nombor')!.getBoundingClientRect(), p = x.parentElement!.getBoundingClientRect(); return k.top < n.bottom - .5 || k.bottom > p.bottom - 1 || k.width > p.width || x.scrollWidth > x.clientWidth + 1 }).length)).toBe(0)
  await expect(page.locator('.senarai')).toContainText('Bulan Syawal 1448')
  await page.getByRole('button', { name: 'Tahun', exact: true }).click()
  await expect(page.locator('.mini .ramadan')).toHaveCount(30)
  await expect(page.locator('.mini .syawal')).toHaveCount(29)
  await page.getByRole('button', { name: 'Bulan', exact: true }).click()
  await page.getByRole('button', { name: 'Tetapan', exact: true }).click()
  await page.getByText('Tarikh Islam').click()
  await page.getByRole('button', { name: 'Tutup' }).click()
  await expect(page.locator('.pentas').locator('.ramadan, .syawal')).toHaveCount(0)
})

test('dua kad tarikh: tempoh kekal, tarikh jauh, dan tamat tak boleh sebelum mula', async ({ page }) => {
  await buka(page, '2027-01-31T10:00:00+08:00')
  await page.getByRole('button', { name: 'Tambah', exact: true }).click()
  await expect(medan(page, 'Dari')).toHaveAccessibleName('Dari: Ahd, 31 Januari 2027')
  await pilihTarikh(page, 'Sampai', 'Selasa, 2 Februari 2027', '2027-02')
  await expect(page.locator('output')).toHaveText('3 hari')
  await pilihTarikh(page, 'Dari', 'Isnin, 10 April 2028', '2028-04')
  await expect(medan(page, 'Sampai')).toHaveAccessibleName('Sampai: Rab, 12 April 2028')
  await medan(page, 'Sampai').click()
  const k = page.locator('.pilih-tarikh')
  await expect(k.getByRole('button', { name: 'Ahad, 9 April 2028' })).toBeDisabled()
  await expect(k.getByRole('button', { name: 'Bulan sebelum' })).toBeDisabled()
  await expect(k.locator('.antara')).toHaveCount(3)
  await k.getByRole('button', { name: 'Bulan seterusnya' }).click()
  await k.getByRole('button', { name: 'Isnin, 1 Mei 2028' }).click()
  await expect(page.locator('output')).toHaveText('22 hari')
  await pilihTarikh(page, 'Sampai', 'Isnin, 10 April 2028', '2028-04')
  await page.getByLabel('Aktiviti').fill('Umrah')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('April 2028')
  await expect(page.locator('.cop.acara')).toHaveText('10')
})

test('minggu mula Isnin, dan Sabtu Ahad berwarna lain', async ({ page }) => {
  await buka(page)
  await expect(page.locator('.nama-hari')).toHaveText(['Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab', 'Ahd'])
  const warna = (t: string) => tarikh(page, t).evaluate((e) => getComputedStyle(e).color)
  const [jum, sab, ahd] = [await warna('Jumaat, 18 Disember 2026'), await warna('Sabtu, 19 Disember 2026'), await warna('Ahad, 20 Disember 2026')]
  expect(sab).toBe(ahd); expect(sab).not.toBe(jum)
  const b = (await page.locator('.grid').boundingBox())!, n = (await page.locator('nav').boundingBox())!
  expect(b.y + b.height).toBeLessThanOrEqual(n.y) // sebulan penuh nampak tanpa skrol
})

for (const width of [320, 360]) test(`roda ikut jari dan berhenti tepat, lebar ${width}`, async ({ browser, baseURL }) => {
  const c = await browser.newContext({ baseURL, viewport: { width, height: 740 }, hasTouch: true, isMobile: true }), page = await c.newPage()
  await buka(page, '2026-12-22T10:00:00+08:00')
  await page.getByRole('button', { name: 'Tambah', exact: true }).click()
  await medan(page, 'Masa').click()
  const l = page.getByRole('spinbutton', { name: 'Minit' })
  await expect.poll(() => l.evaluate((e) => Promise.all(e.closest('dialog')!.getAnimations({ subtree: true }).map((x) => x.finished)).then(() => true))).toBe(true)
  const b = (await l.boundingBox())!, x = b.x + b.width / 2, y = b.y + 110, s = await c.newCDPSession(page)
  await s.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  for (let i = 1; i <= 12; i++) await s.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - i * 8 }] })
  await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(medan(page, 'Masa')).not.toHaveAccessibleName('Masa: 10 pagi')
  await expect.poll(() => l.evaluate((e) => e.scrollTop % 44)).toBe(0)
  await expect(medan(page, 'Masa')).toContainText((await l.getAttribute('aria-valuetext'))!)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
  await page.screenshot({ path: `test-results/roda-${width}.png` })
  await c.close()
})

test('butang kembali dan Enter menutup halaman kecil sahaja', async ({ page }) => {
  await buka(page)
  await page.getByRole('button', { name: 'Tambah', exact: true }).click()
  await page.getByLabel('Aktiviti').fill('Kenduri')
  await medan(page, 'Tempat').click()
  const kotak = page.getByLabel('Nama tempat')
  await expect(kotak).toBeFocused()
  await kotak.fill('Rumah Tok')
  await page.goBack()
  await expect(page.getByRole('dialog', { name: 'Tempat' })).toHaveCount(0)
  await expect(page.getByLabel('Aktiviti')).toHaveValue('Kenduri')
  await expect(medan(page, 'Tempat')).toHaveAccessibleName('Tempat: Rumah Tok')
  await medan(page, 'Masa').click() // buka dan undur tanpa memilih: masa kekal kosong
  await page.goBack()
  await expect(medan(page, 'Masa')).toHaveAccessibleName('Masa: belum diisi')
  await medan(page, 'Tempat').click()
  await kotak.press('Enter') // Enter ialah Siap, bukan Simpan
  await expect(page.getByRole('dialog', { name: 'Tambah', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.senarai')).toContainText('Rumah Tok')
})

test('beritahu kalau phone tak dapat simpan', async ({ page }) => {
  await buka(page)
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('penuh') } })
  await page.getByRole('button', { name: 'Tambah' }).click()
  await page.getByLabel('Aktiviti').fill('Uji')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('alert')).toContainText('Tak dapat simpan')
  await expect(page.getByLabel('Aktiviti')).toHaveValue('Uji')
})

test('paparan setahun dan cuti panjang', async ({ page }) => {
  await buka(page)
  await page.getByRole('button', { name: 'Tahun', exact: true }).click()
  await expect(page.locator('.bulan-bulan > button')).toHaveCount(12)
  await expect(page.locator('.mini .cuti')).toHaveCount(22)
  await page.getByRole('button', { name: 'Cuti panjang', exact: true }).click()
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
  await expect(page.locator('.kini .nombor')).toHaveText('31')
  await page.clock.fastForward('03:00')
  await expect(page.locator('.kini .nombor')).toHaveText('1')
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
  for (const m of ['Dari', 'Masa', 'Tempat', 'Rujukan']) { await medan(page, m).click(); expect(await semak(), m).toEqual(bersih); if (m !== 'Dari') await siap(page) }
  expect(await semak()).toEqual(bersih)
  await page.getByRole('button', { name: 'Tutup', exact: true }).click()
  await scan(page)
  await expect(page.getByLabel('Pilih gambar dari phone')).toBeEnabled()
  expect(await semak()).toEqual(bersih)
  await page.getByRole('button', { name: 'Tutup', exact: true }).click()
  await page.getByRole('button', { name: 'Tetapan', exact: true }).click()
  await expect(page.getByRole('switch', { name: 'Tulisan lebih besar' })).toHaveCount(0)
  expect(await semak()).toEqual(bersih)
  await page.getByRole('button', { name: 'Masukkan kod' }).click()
  expect(await semak()).toEqual(bersih)
  await page.getByRole('button', { name: 'Tutup', exact: true }).click()
  await page.getByRole('button', { name: 'Tahun', exact: true }).click()
  expect(await semak()).toEqual(bersih)
})

for (const lebar of [320, 360, 390]) test(`pelekat acara tak menyentuh nombor di sebelah, lebar ${lebar}`, async ({ page }) => {
  await page.setViewportSize({ width: lebar, height: 740 })
  await page.addInitScript(() => localStorage.setItem('kalendarku.acara2', JSON.stringify(['08', '15', '22', '29'].map((h) => ({ id: h, nama: 'Kenduri', mula: '2026-12-' + h, tamat: '2026-12-' + h, masa: '', tempat: '', nota: '', ulang: '' })))))
  await buka(page)
  const x = await page.evaluate(() => {
    const angka = (e: Element) => { const r = document.createRange(); r.selectNodeContents(e.querySelector('.nombor')!); return r.getBoundingClientRect() }
    const semua = [...document.querySelectorAll('.tarikh')].map(angka)
    return [...document.querySelectorAll('.tarikh > .pelekat')].map((p) => {
      const k = p.getBoundingClientRect(), a = angka(p.parentElement!)
      return { lebar: k.width, tepi: innerWidth - k.right, sebelah: Math.min(innerWidth, ...semua.filter((b) => Math.abs(b.top - a.top) < 2 && b.left > a.left + 5).map((b) => b.left)) - k.right }
    })
  })
  expect(x).toHaveLength(4)
  for (const p of x) { expect(p.lebar).toBeGreaterThan(lebar === 320 ? 20 : 23); expect(p.tepi).toBeGreaterThanOrEqual(0); expect(p.sebelah).toBeGreaterThanOrEqual(0) }
})
