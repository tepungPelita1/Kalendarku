import http from 'node:http'
import { buka, Ralat } from './pautan.mjs'
import { cari } from './tempat.mjs'

const jawab = (r, kod, isi) => r.writeHead(kod, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(isi))
let sibuk = 0

const server = http.createServer(async (q, r) => {
  if (q.url === '/healthz') return jawab(r, 200, { ok: true })
  if (q.method !== 'POST' || !['/api/pautan', '/api/tempat'].includes(q.url)) return jawab(r, 404, { ralat: 'tiada' })
  // JSON sahaja, supaya laman lain tak boleh memanggil dari browser orang tanpa kebenaran CORS
  if (!/^application\/json/i.test(q.headers['content-type'] ?? '')) return jawab(r, 415, { ralat: 'jenis' })
  if (sibuk >= 8) return jawab(r, 503, { ralat: 'sibuk' })
  sibuk++
  try {
    let isi = ''
    for await (const c of q) { isi += c; if (isi.length > 4096) return jawab(r, 413, { ralat: 'besar' }) }
    let x
    try { x = JSON.parse(isi) } catch { /* ditolak di bawah */ }
    if (q.url === '/api/tempat') return typeof x?.cari === 'string' ? jawab(r, 200, await cari(x.cari)) : jawab(r, 400, { ralat: 'cari' })
    const url = x?.url
    if (typeof url !== 'string') return jawab(r, 400, { ralat: 'alamat' })
    jawab(r, 200, await buka(url))
  } catch (e) {
    // Jangan pulangkan butiran sambungan: ia boleh digunakan untuk meninjau rangkaian
    jawab(r, e instanceof Ralat ? 400 : 502, { ralat: e instanceof Ralat ? e.message : 'gagal' })
  } finally { sibuk-- }
})
server.requestTimeout = 15_000
server.listen(3001, '0.0.0.0')
process.on('SIGTERM', () => server.close(() => process.exit(0)))
