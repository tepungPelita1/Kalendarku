import { writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium, expect, test, type Page } from '@playwright/test'
import QR from 'qrcode'
import { scan as bukaScan } from './roda'

/** Video kamera palsu: satu QR hitam putih di tengah bingkai 640x480 (format Y4M). */
function video(nama: string, isi: string) {
  const L = 640, T = 480, m = QR.create(isi).modules, s = Math.floor(380 / m.size), x0 = (L - m.size * s) >> 1, y0 = (T - m.size * s) >> 1
  const y = Buffer.alloc(L * T, 235), uv = Buffer.alloc((L * T) / 2, 128)
  for (let j = 0; j < m.size * s; j++) for (let i = 0; i < m.size * s; i++) if (m.get((j / s) | 0, (i / s) | 0)) y[(y0 + j) * L + x0 + i] = 16
  const fail = join(tmpdir(), `kalendarku-${process.pid}-${nama}.y4m`)
  writeFileSync(fail, Buffer.concat([Buffer.from(`YUV4MPEG2 W${L} H${T} F10:1 Ip A1:1 C420mpeg2\n`), ...Array.from({ length: 5 }, () => [Buffer.from('FRAME\n'), y, uv]).flat()]))
  return fail
}
/** Kamera palsu perlukan browser sendiri kerana videonya dipilih semasa browser dibuka. */
const denganKamera = (tajuk: string, nama: string, isi: string, uji: (page: Page) => Promise<void>) => test(tajuk, async ({ baseURL }) => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-video-capture=${video(nama, isi)}`] })
  try { await uji(await (await b.newContext({ baseURL, viewport: { width: 360, height: 740 }, permissions: ['camera'] })).newPage()) } finally { await b.close() }
})

denganKamera('halakan kamera pada QR mengisi borang', 'acara', 'BEGIN:VEVENT\nSUMMARY:Kenduri Aina\nDTSTART:20270213T030000Z\nLOCATION:Dewan Melati\nEND:VEVENT', async (page) => {
  await page.goto('/')
  await bukaScan(page)
  await expect(page.getByRole('dialog', { name: 'Semak acara' })).toBeVisible({ timeout: 12_000 })
  await expect(page.getByLabel('Aktiviti')).toHaveValue('Kenduri Aina')
  await expect(page.getByRole('button', { name: /^Dari: / })).toHaveAccessibleName('Dari: Sab, 13 Februari 2027')
  await expect(page.getByRole('button', { name: /^Masa: / })).toHaveAccessibleName('Masa: 11 pagi')
  await expect(page.getByLabel('Nama tempat')).toHaveValue('Dewan Melati')
})

denganKamera('DuitNow ditolak dengan penjelasan, dan kamera dimatikan bila ditutup', 'bayar', '00020101021126580014A000000615000101065887340212', async (page) => {
  await page.addInitScript(() => { const a = navigator.mediaDevices, b = a.getUserMedia.bind(a); a.getUserMedia = async (x) => { const s = await b(x); (window as unknown as { arus: MediaStream }).arus = s; return s } })
  await page.goto('/')
  await bukaScan(page)
  await expect(page.getByRole('alert')).toContainText('QR bayaran', { timeout: 12_000 })
  await page.getByRole('button', { name: 'Tutup', exact: true }).click()
  await expect.poll(() => page.evaluate(() => (window as unknown as { arus: MediaStream }).arus.getTracks().every((t) => t.readyState === 'ended')), { timeout: 1000 }).toBe(true)
})

test('tanpa kebenaran kamera, gambar masih boleh dipilih', async ({ page }) => {
  await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('x', 'NotAllowedError')) })
  await page.goto('/')
  await bukaScan(page)
  await expect(page.getByText('Kamera tak dapat dibuka.')).toBeVisible()
  await expect(page.getByLabel('Pilih gambar dari phone')).toBeEnabled()
})

denganKamera('halakan kamera pada QR jemputan membuka tempat masuk kalendar', 'jemput', 'http://127.0.0.1:4173/#kod=ABCDEFGH', async (page) => {
  await page.goto('/')
  await bukaScan(page)
  await expect(page.getByLabel('Kod jemputan')).toHaveValue('ABCD-EFGH', { timeout: 12_000 })
})
denganKamera('QR laman lain yang meniru jemputan tak diterima sebagai kod', 'tiru', 'https://jahat.example/#kod=ABCDEFGH', async (page) => {
  await page.route('**/api/pautan', (r) => r.fulfill({ status: 502, json: { ralat: 'gagal' } }))
  await page.goto('/')
  await bukaScan(page)
  await expect(page.getByRole('dialog', { name: 'Semak acara' })).toBeVisible({ timeout: 12_000 })
  await expect(page.getByLabel('Kod jemputan')).toHaveCount(0)
})
