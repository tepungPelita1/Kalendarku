import { readFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname } from 'node:path'
import { expect, test } from '@playwright/test'
import { scan as bukaScan } from './roda'

// Server sendiri, supaya ujian boleh mematikannya dan menukar versi app
const JENIS: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }
let server: Server, alamat = '', versi2 = false
test.beforeEach(async () => {
  versi2 = false
  server = createServer((q, r) => {
    const p = q.url === '/' ? '/index.html' : q.url!.split('?')[0]
    try {
      let b: Buffer | string = readFileSync('dist' + p)
      if (versi2 && p === '/index.html') b = b.toString().replace('<title>Kalendarku', '<title>Versi 2')
      if (versi2 && p === '/sw.js') b = b.toString().replace("VERSI = \"", "VERSI = \"v2")
      r.writeHead(200, { 'content-type': JENIS[extname(p)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(b)
    } catch { r.writeHead(404).end() }
  })
  await new Promise<void>((s) => server.listen(0, '127.0.0.1', s))
  alamat = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`
})
test.afterEach(() => { server.closeAllConnections(); server.close() })

test('kalendar penuh masih keluar bila server mati', async ({ page }) => {
  await page.goto(alamat)
  await page.evaluate(() => navigator.serviceWorker.ready)
  server.closeAllConnections()
  await new Promise((s) => server.close(s))
  await page.reload()
  await expect(page.locator('.tarikh')).not.toHaveCount(0)
  for (let i = 0; i < 12; i++) {
    await page.getByRole('button', { name: 'Bulan seterusnya' }).click()
    expect(await page.locator('.gambar img').evaluateAll((x) => Promise.all((x as HTMLImageElement[]).map((i) => i.decode().then(() => i.naturalWidth > 0, () => false))))).toEqual([true, true])
  }
  await page.evaluate(() => document.fonts.ready)
  expect(await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'error').length)).toBe(0)
})

test('scan kad jalan tanpa internet selepas kali pertama', async ({ page }) => {
  test.setTimeout(40_000)
  await page.goto(alamat)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  const p = await page.context().newPage()
  await p.setContent('<meta name="viewport" content="width=device-width"><body style="font:22px Georgia;text-align:center;padding:30px"><p>Kenduri Kesyukuran</p><p>13 Februari 2027</p><p>8.30 malam</p>')
  const buffer = await p.screenshot()
  await p.close()
  const scan = async () => {
    await bukaScan(page)
    await page.getByLabel('Pilih gambar dari phone').setInputFiles({ name: 'kad.png', mimeType: 'image/png', buffer })
    await expect(page.getByRole('button', { name: /^Dari: / })).toHaveAccessibleName('Dari: Sab, 13 Februari 2027', { timeout: 15_000 })
    await expect(page.getByRole('button', { name: /^Masa: / })).toHaveAccessibleName('Masa: 8.30 malam')
    await expect(page.getByLabel('Aktiviti')).toHaveValue('Kenduri Kesyukuran')
  }
  await scan()
  server.closeAllConnections()
  await new Promise((s) => server.close(s))
  await page.reload()
  await scan()
})

test('versi baru dipakai hanya bila app disorok dan tiada borang terbuka', async ({ page }) => {
  const nampak = (s: string) => page.evaluate((s) => { Object.defineProperty(document, 'visibilityState', { value: s, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) }, s)
  const menunggu = () => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting)
  await page.goto(alamat)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await expect(page).toHaveTitle('Kalendarku')
  versi2 = true
  await nampak('visible')
  await expect.poll(menunggu).toBe(true)
  await page.getByRole('button', { name: 'Tambah' }).click()
  await page.getByLabel('Aktiviti').fill('Separuh siap')
  await nampak('hidden')
  await page.waitForTimeout(500)
  await expect(page.getByLabel('Aktiviti')).toHaveValue('Separuh siap')
  await expect(page).toHaveTitle('Kalendarku')
  await page.getByRole('button', { name: 'Tutup', exact: true }).click()
  await nampak('hidden')
  await expect(page).toHaveTitle('Versi 2')
})

test('manifest dan icon untuk install', async ({ page }) => {
  await page.goto(alamat)
  const m = await (await page.request.get(alamat + 'manifest.webmanifest')).json()
  expect(m).toMatchObject({ name: 'Kalendarku', start_url: '/', display: 'standalone' })
  for (const i of m.icons) {
    const saiz = await page.evaluate(async (s) => { const g = new Image(); g.src = s; await g.decode(); return `${g.naturalWidth}x${g.naturalHeight}` }, i.src)
    expect(saiz).toBe(i.sizes)
  }
})
