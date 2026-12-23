import { expect, test, type Page } from '@playwright/test'
import QR from 'qrcode'
import { scan as bukaScan } from './roda'

// page.route tak nampak permintaan yang melalui service worker
test.use({ serviceWorkers: 'block' })
let ralat: string[] = []
test.beforeEach(async ({ page }) => {
  ralat = []
  page.on('pageerror', (e) => ralat.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error' && !/status of 5\d\d|^Estimating resolution/.test(m.text())) ralat.push(m.text()) })
  page.on('request', (r) => { if (!/^(http:\/\/127\.0\.0\.1:4173|data:|blob:)/.test(r.url())) ralat.push('keluar: ' + r.url()) })
  await page.clock.setFixedTime(new Date('2026-12-21T10:00:00+08:00'))
  await page.goto('/')
})
test.afterEach(() => expect(ralat).toEqual([]))

const qr = (s: string) => QR.toDataURL(s, { width: 260, margin: 3 })
/** Lukis kad sebenar dalam page lain dan ambil gambarnya, macam gambar kad dari WhatsApp. */
const kad = async (page: Page, isi: string, gaya = '') => {
  const p = await page.context().newPage()
  await p.setViewportSize({ width: 360, height: 640 })
  await p.setContent(`<meta name="viewport" content="width=device-width"><body style="margin:0;padding:24px;min-height:592px;text-align:center;background:#fdf3e3;color:#4b2e1e;font:15px/1.6 Georgia;${gaya}">${isi}`)
  await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
  const buffer = await p.screenshot({ scale: 'device', fullPage: true })
  await p.close()
  return { name: 'kad.png', mimeType: 'image/png', buffer }
}
const TEKS = `<p>Walimatul Urus</p><p>Ahmad bin Ali<br>&amp;<br>Siti binti Abu</p><p>Dengan penuh kesyukuran menjemput<br>Tuan / Puan ke majlis perkahwinan puteri kami</p>
<h2 style="font-size:26px;margin:8px">Nurul Aina</h2><p style="margin:0">&amp;</p><h2 style="font-size:26px;margin:8px">Muhammad Hafiz</h2>
<p>SABTU, 13 FEBRUARI 2027<br>11.00 pagi - 4.00 petang</p><p>Dewan Seri Melati<br>No 12, Jalan Mawar, 81300 Skudai, Johor</p>`
const scan = async (page: Page, f: { name: string; mimeType: string; buffer: Buffer }) => {
  await bukaScan(page)
  await page.getByLabel('Pilih gambar dari phone').setInputFiles(f)
}
const borang = (page: Page) => page.getByRole('dialog', { name: 'Semak acara' })

test('gambar kad kahwin tanpa QR mengisi borang, dan kad disimpan', async ({ page }) => {
  await scan(page, await kad(page, TEKS))
  await expect(borang(page)).toBeVisible({ timeout: 18_000 })
  await expect(page.getByLabel('Aktiviti')).toHaveValue('Kenduri Nurul Aina & Muhammad Hafiz')
  await expect(page.getByRole('button', { name: /^Dari: / })).toHaveAccessibleName('Dari: Sab, 13 Februari 2027')
  await expect(page.getByRole('button', { name: /^Masa: / })).toHaveAccessibleName('Masa: 11 pagi')
  await expect(page.getByLabel('Nama tempat')).toHaveValue(/Dewan Seri Melati.*Skudai/)
  await expect(page.locator('.semak')).toHaveText('Sudah diisi. Semak dahulu sebelum simpan.')
  await page.getByRole('button', { name: /^Tempat: / }).click()
  await expect(page.getByRole('link', { name: 'Buka di Google Maps' })).toHaveAttribute('href', /query=Dewan%20Seri/)
  await page.getByRole('button', { name: 'Siap' }).click()
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Februari 2027')
  await page.getByRole('button', { name: /^Sabtu, 13 Februari 2027/ }).click()
  await expect(page.locator('dialog .petak-foto img')).toHaveCount(1)
  await expect(page.getByRole('link', { name: 'Buka di Google Maps' })).toHaveAttribute('href', /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=Dewan%20Seri/)
})

test('kad dengan QR peta dan DuitNow: tempat dari peta, selebihnya dari tulisan', async ({ page }) => {
  let diminta = ''
  await page.route('**/api/pautan', (r) => { diminta += r.request().postDataJSON().url; return r.fulfill({ json: { akhir: 'https://www.google.com/maps/place/Dewan+Mutiara/@1.5,103.6', tajuk: 'Google Maps', teks: '' } }) })
  await scan(page, await kad(page, `<p>Nurul Aina &amp; Muhammad Hafiz</p><p>13 Februari 2027<br>11.00 pagi</p><img src="${await qr('https://maps.app.goo.gl/abc')}"><br><img src="${await qr('00020101021126580014A000000615000101065887340212')}">`))
  await expect(borang(page)).toBeVisible({ timeout: 18_000 })
  expect(diminta).toBe('https://maps.app.goo.gl/abc')
  await expect(page.getByLabel('Nama tempat')).toHaveValue('Dewan Mutiara')
  await page.getByRole('button', { name: /^Tempat: / }).click()
  await expect(page.getByRole('link', { name: 'Buka di Google Maps' })).toHaveAttribute('href', 'https://maps.app.goo.gl/abc') // pin tepat dari QR
  await page.getByRole('button', { name: 'Siap' }).click()
  await expect(page.getByRole('button', { name: /^Dari: / })).toHaveAccessibleName('Dari: Sab, 13 Februari 2027')
  await expect(page.getByLabel('Aktiviti')).toHaveValue('Kenduri Nurul Aina & Muhammad Hafiz')
})

test('link tak dapat dibuka: borang tetap keluar dengan link dalam nota', async ({ page }) => {
  await page.route('**/api/pautan', (r) => r.fulfill({ status: 502, json: { ralat: 'gagal' } }))
  await page.route('**/scan/**', (r) => r.abort())
  await scan(page, await kad(page, `<img src="${await qr('https://kad.example/aina')}">`))
  await expect(borang(page)).toBeVisible({ timeout: 18_000 })
  await expect(page.locator('.semak')).toContainText('Isi sendiri di bawah')
  await page.getByRole('button', { name: 'Rujukan: 1 gambar, nota' }).click()
  await expect(page.getByLabel('Nota', { exact: true })).toHaveValue('https://kad.example/aina')
  await page.getByRole('button', { name: 'Siap' }).click()
  await expect(page.getByRole('button', { name: 'Dari: belum dipilih' })).toBeVisible() // jangan teka hari ini
  await page.getByLabel('Aktiviti').fill('Kenduri')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('alert')).toHaveText('Pilih tarikh.')
  ralat = ralat.filter((x) => !/ERR_FAILED/.test(x))
})

test('gambar pada tarikh: tambah, besarkan, buang dan padam', async ({ page }) => {
  const besar = await page.evaluate(async () => {
    const k = document.createElement('canvas'); k.width = 3000; k.height = 2000
    const c = k.getContext('2d')!, d = c.createImageData(3000, 2000)
    for (let i = 0; i < d.data.length; i++) d.data[i] = i % 4 === 3 ? 255 : (i * 7919) % 251
    c.putImageData(d, 0, 0)
    return k.toDataURL('image/jpeg', 0.9).split(',')[1]
  })
  const foto = (n: number) => Array.from({ length: n }, (_, i) => ({ name: `${i}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from(besar, 'base64') }))
  const simpanan = () => page.evaluate(() => new Promise<number[]>((s) => { const q = indexedDB.open('kalendarku', 1); q.onsuccess = () => { const g = q.result.transaction('gambar').objectStore('gambar').getAll(); g.onsuccess = () => { q.result.close(); s(g.result.map((b: Blob) => b.size)) } } }))
  await page.getByRole('button', { name: 'Tambah' }).click()
  await page.getByLabel('Aktiviti').fill('Cuti Melaka')
  await page.getByRole('button', { name: /^Rujukan: / }).click()
  await page.getByLabel('Pilih gambar', { exact: true }).setInputFiles([...foto(2), { name: 'rosak.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('bukan gambar') }])
  await expect(page.locator('.petak-foto img')).toHaveCount(2)
  await expect(page.getByRole('alert')).toHaveText('1 gambar tak dapat dibaca.')
  await page.getByRole('button', { name: 'Siap' }).click()
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.locator('.senarai .foto')).toBeVisible()
  const saiz = await simpanan()
  expect(saiz.length).toBe(2)
  await expect.poll(() => page.evaluate(() => history.state)).toBeNull()
  await page.reload()
  await expect(page.locator('.senarai img.foto')).toBeVisible()

  await page.locator('.senarai > button', { hasText: 'Cuti Melaka' }).click()
  await page.getByRole('button', { name: 'Besarkan gambar 2' }).click()
  const penuh = page.getByRole('dialog', { name: 'Gambar Cuti Melaka' })
  await expect(penuh.getByRole('img', { name: 'Cuti Melaka, gambar 2 daripada 2' })).toBeInViewport()
  await page.goBack() // tutup gambar sahaja, bukan butiran
  await expect(penuh).toHaveCount(0)
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await page.getByRole('button', { name: 'Ubah Cuti Melaka' }).click()
  await page.getByRole('button', { name: 'Rujukan: 2 gambar' }).click()
  await page.getByRole('button', { name: 'Buang gambar 1' }).click()
  await page.getByRole('button', { name: 'Siap' }).click()
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect.poll(async () => (await simpanan()).length).toBe(1)

  await page.locator('.senarai > button', { hasText: 'Cuti Melaka' }).click()
  await page.getByRole('button', { name: 'Padam Cuti Melaka' }).click()
  await page.getByRole('button', { name: 'Betul padam Cuti Melaka?' }).click()
  await expect.poll(async () => (await simpanan()).length).toBe(0)
})
