import { expect, test, type Page } from '@playwright/test'
import PASUKAN from '../server/pasukan.json' with { type: 'json' }

// Jadual rekaan, supaya ujian sama walau apa pun pasukan yang diikut
const main = (tarikh: string, lawan = 'Kelantan Red Warrior') => ({ tarikh, masa: '21:00', lawan, piala: 'Liga Super', rumah: false, tempat: 'Stadium Sultan Muhammad Ke-IV, Kota Bharu', sumber: 'liga' })
const jadual = (page: Page, ...perlawanan: ReturnType<typeof main>[]) => page.route('**/bola.json', (r) => r.fulfill({ json: { pasukan: PASUKAN.nama, disemak: '2099-01-01T00:00:00Z', perlawanan } }))

const buka = async (page: Page) => {
  await page.clock.setFixedTime(new Date('2027-01-05T10:00:00+08:00'))
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
}
const hari = (page: Page, t: string) => page.getByRole('button', { name: t })
let ralat: string[] = []
test.beforeEach(({ page }) => { ralat = []; page.on('pageerror', (e) => ralat.push(e.message)) })
test.afterEach(() => expect(ralat).toEqual([]))

test('petak hanya tunjuk logo, lawan keluar bila ditekan', async ({ page }) => {
  await jadual(page, main('2027-01-09'))
  await buka(page)
  const petak = hari(page, 'Sabtu, 9 Januari 2027')
  const logo = petak.locator('.logo-bola')
  await expect(logo).toBeVisible()
  expect(await logo.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0)
  expect(await petak.innerText()).not.toContain('Kelantan')
  await petak.click()
  const tiket = page.locator('.tiket-bola')
  await expect(tiket).toContainText('Kelantan Red Warrior')
  await expect(tiket).toContainText('9 malam')
  await expect(tiket).toContainText('Stadium Sultan Muhammad Ke-IV, Kota Bharu')
  await expect(tiket).toContainText('Main di tempat lawan')
})

test('logo perlawanan yang sudah lepas kecil dan pudar, hari ini dan akan datang tidak', async ({ page }) => {
  await jadual(page, main('2027-01-04'), main('2027-01-05'), main('2027-01-09'))
  await buka(page)
  for (const p of [page.locator('.logo-bola'), page.locator('.cop.bola img')]) {
    await expect(p).toHaveCount(3)
    expect(await p.evaluateAll((e) => e.map((x) => getComputedStyle(x).opacity))).toEqual(['0.3', '1', '1'])
    const [lepas, ini, nanti] = await p.evaluateAll((e) => e.map((x) => x.getBoundingClientRect().height))
    expect(lepas).toBeLessThan(ini * 0.75)
    expect(nanti).toBeCloseTo(ini, 0)
  }
})

test('jadual baru dari server menggantikan yang lama tanpa berganda', async ({ page }) => {
  await page.addInitScript((j) => localStorage.setItem('kalendarku.bola', j), JSON.stringify({ pasukan: PASUKAN.nama, disemak: '2098-01-01T00:00:00Z', perlawanan: [main('2027-01-09')] }))
  await jadual(page, main('2027-01-12'))
  await buka(page)
  await expect(hari(page, 'Selasa, 12 Januari 2027').locator('.logo-bola')).toBeVisible()
  await expect(page.locator('.logo-bola')).toHaveCount(1)
})

test('suis Perlawanan menyembunyikan semua perlawanan', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('kalendarku.tetapan', JSON.stringify({ ...JSON.parse(localStorage.getItem('kalendarku.tetapan') ?? '{}'), bola: false })))
  await jadual(page, main('2027-01-09'))
  await buka(page)
  await expect(hari(page, 'Sabtu, 9 Januari 2027')).toBeVisible()
  await expect(page.locator('.logo-bola')).toHaveCount(0)
})

for (const [lebar, tulisan] of [[320, 100], [360, 100], [360, 200], [390, 100]]) test(`logo melekat pada tarikhnya sendiri, lebar ${lebar}, tulisan ${tulisan}%`, async ({ page }) => {
  await page.setViewportSize({ width: lebar, height: 740 })
  await jadual(page, ...['09', '16', '19', '26'].map((h) => main('2027-01-' + h)))
  await page.addInitScript((t) => addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = t + '%' }), tulisan)
  await buka(page)
  await expect(page.locator('.logo-bola')).toHaveCount(4)
  const jarak = await page.evaluate(() => {
    const angka = (e: Element) => { const r = document.createRange(); r.selectNodeContents(e.querySelector('.nombor')!); return r.getBoundingClientRect() }
    const semua = [...document.querySelectorAll('.tarikh')]
    return [...document.querySelectorAll('.logo-bola')].map((l) => {
      const k = l.getBoundingClientRect(), sendiri = l.closest('.tarikh')!, a = angka(sendiri)
      const sebelah = semua.filter((t) => t !== sendiri).map(angka).filter((b) => Math.abs(b.top - a.top) < 2 && b.left > a.left).map((b) => b.left - k.right)
      return { sendiri: k.left - a.right, sebelah: Math.min(innerWidth, ...sebelah), lebar: k.width, tepi: innerWidth - k.right }
    })
  })
  for (const j of jarak) {
    expect(j.sendiri).toBeGreaterThanOrEqual(0)
    expect(j.sebelah).toBeGreaterThan(j.sendiri)
    expect(j.lebar).toBeGreaterThan(12)
    expect(j.tepi).toBeGreaterThanOrEqual(0)
  }
})
