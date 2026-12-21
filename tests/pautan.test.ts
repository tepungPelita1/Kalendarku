import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { awam, buka, ringkas } from '../server/pautan.mjs'
import { cariDariTeks } from '../src/lib/kad'

const KAD = `<html><head><title>Kad Aina &amp; Hafiz</title><meta property="og:description" content="Majlis pada 13 Februari 2027"><style>.x{}</style></head>
<body><script>var rahsia=1</script><h1>Aina &amp; Hafiz</h1><p>11.00 pagi<br>Dewan Seri&nbsp;Melati</p></body></html>`
let s: http.Server, asal = '', port = ''
beforeAll(async () => {
  s = http.createServer((q, r) => {
    if (q.url === '/kad') r.writeHead(200, { 'content-type': 'text/html' }).end(KAD)
    else if (q.url === '/pendek') r.writeHead(302, { location: '/kad' }).end()
    else if (q.url === '/pusing') r.writeHead(302, { location: '/pusing' }).end()
    else if (q.url === '/dalam') r.writeHead(302, { location: 'http://169.254.169.254/' }).end()
    else if (q.url === '/fail') r.writeHead(302, { location: 'file:///etc/passwd' }).end()
    else if (q.url === '/besar') { r.writeHead(200, { 'content-type': 'text/html' }); r.write('<p>13 Mac 2027</p>'); r.end(' '.repeat(4e6)) }
    else r.writeHead(200, { 'content-type': 'image/png' }).end('x')
  })
  await new Promise<void>((ok) => s.listen(0, '127.0.0.1', ok))
  port = String((s.address() as AddressInfo).port); asal = `http://127.0.0.1:${port}`
})
afterAll(() => { s.closeAllConnections(); s.close() })
// Ujian sahaja: benarkan server ujian di localhost, tetapi tolak alamat dalaman lain
const uji = () => ({ benar: (ip: string) => ip === '127.0.0.1' || awam(ip), port: [port, ''] })

test('hanya alamat awam', () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '172.20.0.1', '192.168.0.1', '100.100.0.1', '169.254.169.254', '0.0.0.0', '224.0.0.1', '255.255.255.255', '::1', '::', 'fe80::1', 'fd00::1', '::ffff:127.0.0.1', '::ffff:8.8.8.8', '64:ff9b::7f00:1', '2002:7f00:1::', 'bukan ip']) expect(awam(ip), ip).toBe(false)
  for (const ip of ['8.8.8.8', '1.1.1.1', '172.67.1.1', '2606:4700::1111']) expect(awam(ip), ip).toBe(true)
})
test('tolak alamat dalaman dan alamat pelik', async () => {
  for (const u of [`${asal}/kad`, 'http://localhost/', 'http://127.1/', 'http://2130706433/', 'http://0x7f.1/', 'http://[::1]/', 'http://[::ffff:127.0.0.1]/', 'http://192.168.0.1/', 'https://8.8.8.8:8443/', 'file:///etc/passwd', 'ftp://8.8.8.8/', 'http://a:b@8.8.8.8/', 'bukan alamat']) await expect(buka(u), u).rejects.toThrow('alamat')
})
test('buka kad, ikut link pendek, dan tolak redirect ke dalam', async () => {
  const r = await buka(`${asal}/pendek`, uji())
  expect(r.akhir).toBe(`${asal}/kad`)
  expect(r.tajuk).toBe('Kad Aina & Hafiz')
  expect(r.teks).not.toContain('rahsia')
  expect(cariDariTeks(r.teks, '2026-12-21')).toMatchObject({ mula: '2027-02-13', masa: '11:00', tempat: 'Dewan Seri Melati' })
  await expect(buka(`${asal}/dalam`, uji())).rejects.toThrow('alamat')
  await expect(buka(`${asal}/fail`, uji())).rejects.toThrow('alamat')
  await expect(buka(`${asal}/pusing`, uji())).rejects.toThrow('lompat')
  expect((await buka(`${asal}/gambar`, uji())).teks).toBe('')
  expect((await buka(`${asal}/besar`, uji())).teks).toBe('13 Mac 2027')
})
test('HTML rosak tak menjatuhkan server', () => {
  expect(ringkas('<title>A &#99999999999; &tak; B').tajuk).toBe('A &tak; B')
  // Paling besar yang diterima ialah 1.5 MB (HAD), dan tiada satu pun tag ditutup
  for (const x of ['<script>', '<meta ', '<!--', '<title', '<', '<p ', '</script ', '<meta name="description" content="', '<svg><head><style>', '&#', ' ']) {
    const t = Date.now(); ringkas(x.repeat(1.5e6 / x.length)); expect(Date.now() - t, x).toBeLessThan(1000)
  }
  expect(ringkas('<script>a<p>Isi</p><!-- x --><style>b</style>Dewan').teks).toBe('a\nIsi\nDewan')
})
