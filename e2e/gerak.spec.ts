import { expect, test, type Page } from '@playwright/test'

test.use({ contextOptions: { reducedMotion: 'no-preference' } })
test.beforeEach(async ({ page }) => { await page.clock.setSystemTime(new Date('2026-12-21T10:00:00+08:00')); await page.goto('/') })
const kini = (page: Page) => page.locator('.helai:not(.pergi) h1')

test('bulan meluncur ikut arah, dan halaman lama dibuang', async ({ page }) => {
  const gerak = await page.evaluate(async () => {
    (document.querySelector('[aria-label="Bulan seterusnya"]') as HTMLElement).click()
    await new Promise((s) => setTimeout(s))
    // Hentikan animasi pada 100 ms supaya bacaan tak bergantung pada kelajuan komputer
    const e = [...document.querySelectorAll('.helai')], a = e.flatMap((x) => x.getAnimations())
    for (const x of a) { x.pause(); x.currentTime = 100 }
    const arah = e.map((x) => Math.sign(Math.round(x.getBoundingClientRect().left - 12)))
    for (const x of a) x.play()
    return arah
  })
  expect(gerak).toEqual([1, -1]) // baru masuk dari kanan, lama keluar ke kiri
  await expect(page.locator('.helai')).toHaveCount(1)
  await expect(kini(page)).toHaveText('Januari 2027')
})

test('tekan pantas tak tertinggal', async ({ page }) => {
  await page.evaluate(async () => { for (let i = 0; i < 6; i++) { (document.querySelector('[aria-label="Bulan seterusnya"]') as HTMLElement).click(); await new Promise((s) => setTimeout(s, 40)) } })
  await expect(kini(page)).toHaveText('Jun 2027')
  await expect(page.locator('.helai')).toHaveCount(1)
  await page.getByRole('button', { name: 'Tahun', exact: true }).click()
  await page.getByRole('button', { name: 'Mac 2027' }).click()
  await expect(page.locator('main')).toHaveCount(1)
  await expect(kini(page)).toHaveText('Mac 2027')
})

test('helaian meluncur naik dan turun, dan app terus boleh ditekan', async ({ page }) => {
  await page.getByRole('button', { name: 'Tetapan', exact: true }).click()
  await expect(page.locator('.helaian')).toHaveCSS('translate', '0px')
  await page.getByRole('button', { name: 'Tutup', exact: true }).click()
  expect(await page.locator('.helaian').count()).toBe(1) // masih meluncur turun
  await page.getByRole('button', { name: 'Tahun', exact: true }).click({ timeout: 1500 })
  await expect(page.locator('.tahun')).toBeVisible()
  await expect(page.locator('.helaian')).toHaveCount(0)
  // Buka, tutup dan buka semula sebelum ia habis turun
  await page.evaluate(() => { (document.querySelector('.ke-tetapan') as HTMLElement).click() })
  await page.getByRole('button', { name: 'Tutup', exact: true }).click()
  await page.getByRole('button', { name: 'Tambah', exact: true }).click()
  await page.getByLabel('Aktiviti').fill('Uji')
  await page.waitForTimeout(400)
  await expect(page.getByLabel('Aktiviti')).toHaveValue('Uji')
})

test('halaman ikut jari, dan balik kalau tak cukup jauh', async ({ page }) => {
  const c = await page.context().newCDPSession(page)
  const sentuh = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number) => c.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] })
  await page.waitForFunction(() => innerWidth === 360 && visualViewport!.scale === 1) // sentuhan lebih awal mendarat di tempat lain
  // Hari kosong, supaya komputer yang lambat tak mengubah leret menjadi tekan lama
  const b = (await page.getByRole('button', { name: 'Rabu, 2 Disember 2026', exact: true }).boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2
  await sentuh('touchStart', x); await sentuh('touchMove', x - 15); await sentuh('touchMove', x - 35)
  expect(await page.locator('.helai').evaluate((e: HTMLElement) => parseFloat(e.style.translate))).toBeLessThan(-20)
  await sentuh('touchEnd')
  await expect(kini(page)).toHaveText('Disember 2026')
  await expect(page.locator('.helai')).toHaveCSS('translate', 'none')
  await sentuh('touchStart', x); await sentuh('touchMove', x - 30); await sentuh('touchMove', x - 80); await sentuh('touchEnd')
  await expect(kini(page)).toHaveText('Januari 2027')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
