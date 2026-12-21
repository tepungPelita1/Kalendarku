import { expect, test, type Page } from '@playwright/test'

test.use({ contextOptions: { reducedMotion: 'no-preference' } })
test.beforeEach(async ({ page }) => { await page.clock.setSystemTime(new Date('2026-12-21T10:00:00+08:00')); await page.goto('/') })
const kini = (page: Page) => page.locator('.helai:not(.pergi) h1')

test('bulan meluncur ikut arah, dan halaman lama dibuang', async ({ page }) => {
  const gerak = await page.evaluate(() => {
    (document.querySelector('[aria-label="Bulan seterusnya"]') as HTMLElement).click()
    return new Promise<number[]>((s) => {
      // Animasi bermula pada frame seterusnya, jadi tunggu sehingga halaman lama mula bergerak
      const f = () => { const x = [...document.querySelectorAll('.helai')].map((e) => Math.sign(Math.round(e.getBoundingClientRect().left - 12))); if (x[1]) s(x); else requestAnimationFrame(f) }
      f()
    })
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
  await page.getByRole('button', { name: 'Tetapan' }).click()
  await expect(page.locator('.helaian')).toHaveCSS('translate', '0px')
  await page.getByRole('button', { name: 'Tutup', exact: true }).click()
  expect(await page.locator('.helaian').count()).toBe(1) // masih meluncur turun
  await page.getByRole('button', { name: 'Tahun', exact: true }).click({ timeout: 1500 })
  await expect(page.locator('.tahun')).toBeVisible()
  await expect(page.locator('.helaian')).toHaveCount(0)
  // Buka, tutup dan buka semula sebelum ia habis turun
  await page.evaluate(() => { const b = [...document.querySelectorAll('nav button')].at(-1) as HTMLElement; b.click() })
  await page.getByRole('button', { name: 'Tutup', exact: true }).click()
  await page.getByRole('button', { name: 'Tambah', exact: true }).click()
  await page.getByLabel('Aktiviti').fill('Uji')
  await page.waitForTimeout(400)
  await expect(page.getByLabel('Aktiviti')).toHaveValue('Uji')
})

test('halaman ikut jari, dan balik kalau tak cukup jauh', async ({ page }) => {
  const c = await page.context().newCDPSession(page)
  const sentuh = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number) => c.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y: 330 }] })
  await sentuh('touchStart', 250); await sentuh('touchMove', 235); await sentuh('touchMove', 215)
  expect(await page.locator('.helai').evaluate((e: HTMLElement) => parseFloat(e.style.translate))).toBeLessThan(-20)
  await sentuh('touchEnd')
  await expect(kini(page)).toHaveText('Disember 2026')
  await expect(page.locator('.helai')).toHaveCSS('translate', 'none')
  await sentuh('touchStart', 300); await sentuh('touchMove', 260); await sentuh('touchMove', 150); await sentuh('touchEnd')
  await expect(kini(page)).toHaveText('Januari 2027')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
