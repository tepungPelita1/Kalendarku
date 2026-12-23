import { expect, test, type Page } from '@playwright/test'

test.use({ contextOptions: { reducedMotion: 'no-preference' } })
test.beforeEach(async ({ page }) => { await page.clock.setSystemTime(new Date('2026-12-21T10:00:00+08:00')); await page.goto('/') })
const popup = (page: Page) => page.locator('.berjaya')
const tambah = async (page: Page, nama: string) => {
  await page.getByRole('button', { name: 'Selasa, 22 Disember 2026' }).click()
  await page.getByRole('button', { name: 'Tambah pada tarikh ini' }).click()
  await page.getByLabel('Aktiviti').fill(nama)
  await page.getByRole('button', { name: 'Simpan', exact: true }).click()
}

test('popup keluar selepas simpan, kemudian hilang sendiri', async ({ page }) => {
  await tambah(page, 'Kenduri Mak Long')
  await expect(popup(page)).toContainText('Berjaya disimpan')
  await expect(popup(page)).toContainText('Kenduri Mak Long')
  await expect(popup(page).locator('.lembar')).toHaveText('Selasa22Disember')
  await expect(page.getByRole('status')).toHaveCount(1)
  await expect(page.locator('.tarikh .pelekat.tunggu')).toBeHidden()
  await expect(page.locator('.tarikh .pelekat.baru')).toBeVisible({ timeout: 4000 })
  await expect(popup(page)).toHaveCount(0, { timeout: 6000 })
  await expect(page.locator('.pelekat.siap')).toHaveCount(0)
  await expect(page.locator('.tarikh .pelekat')).toBeVisible()
})

test('ubah acara menyebut dikemas kini', async ({ page }) => {
  await tambah(page, 'Futsal')
  await page.getByRole('button', { name: /^Selasa, 22 Disember 2026/ }).click()
  await page.getByRole('button', { name: 'Ubah Futsal' }).click()
  await page.getByLabel('Aktiviti').fill('Futsal malam')
  await page.getByRole('button', { name: 'Simpan', exact: true }).click()
  await expect(popup(page)).toContainText('Berjaya dikemas kini')
  await expect(popup(page)).toContainText('Futsal malam')
  await expect(popup(page)).toHaveCount(1)
})

test('tiada popup kalau phone tak dapat simpan', async ({ page }) => {
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('penuh') } })
  await tambah(page, 'Gagal')
  await expect(page.getByRole('alert')).toContainText('Tak dapat simpan')
  await expect(popup(page)).toHaveCount(0)
})

test('popup tak melebihi skrin walaupun nama panjang', async ({ page }) => {
  await tambah(page, 'Mesyuarat agung tahunan persatuan penduduk Taman Seri Austin dan jamuan')
  const b = (await popup(page).locator('.kad-berjaya').boundingBox())!
  expect(b.x).toBeGreaterThanOrEqual(0)
  expect(b.x + b.width).toBeLessThanOrEqual(360)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
})

test('helaian terbang tepat ke tarikhnya', async ({ page }) => {
  await tambah(page, 'Futsal')
  await page.locator('.berjaya').waitFor()
  const jarak = await page.evaluate(async () => {
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    const tengah = (e: Element) => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2] }
    while (!document.querySelector('.pelekat.baru')) await new Promise(requestAnimationFrame)
    const kad = document.querySelector('.kad-berjaya')!, terbang = kad.getAnimations().find((a) => !(a instanceof CSSAnimation))!
    const sasar = document.querySelector('.pelekat.baru')!
    for (const a of sasar.getAnimations()) a.finish()
    terbang.finish()
    const [x, y] = tengah(kad), [p, q] = tengah(sasar)
    return Math.hypot(x - p, y - q)
  })
  expect(jarak).toBeLessThan(3)
})

test('app boleh terus ditekan semasa popup ada, dan popup di Tahun pudar', async ({ page }) => {
  await tambah(page, 'Futsal')
  await popup(page).waitFor()
  await page.getByRole('button', { name: 'Tahun', exact: true }).click({ timeout: 1500 })
  await expect(page.locator('.tahun')).toBeVisible()
  await expect(popup(page)).toHaveCount(0, { timeout: 3000 })
})

test('kurangkan gerakan: pelekat terus nampak dan popup masih keluar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await tambah(page, 'Futsal')
  await expect(popup(page)).toContainText('Berjaya disimpan')
  await expect(page.locator('.tarikh .pelekat')).toBeVisible()
  await expect(popup(page)).toHaveCount(0, { timeout: 6000 })
})

test('tekan lama: gelang semasa menahan, kemudian bulatan dan bukan petak', async ({ page }) => {
  const t = page.getByRole('button', { name: /^Jumaat, 25 Disember 2026/ }), b = (await t.boundingBox())!
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await page.mouse.down()
  await expect(t).toHaveClass(/tahan/)
  await expect(page.locator('.buih')).toBeVisible()
  await page.mouse.up()
  await expect(t).not.toHaveClass(/tahan/)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const g = await t.evaluate((e) => { const s = getComputedStyle(e, '::before'); return { latar: getComputedStyle(e).backgroundColor, sama: Math.abs(parseFloat(s.width) - parseFloat(s.height)), bucu: parseFloat(s.borderTopLeftRadius) } })
  expect(g.latar).toBe('rgba(0, 0, 0, 0)')
  expect(g.sama).toBeLessThan(1)
  expect(g.bucu).toBeGreaterThan(40)
})
