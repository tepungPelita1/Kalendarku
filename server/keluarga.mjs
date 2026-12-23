// Acara yang dikongsi satu kalendar (jadual `keluarga`). Phone masuk dengan kod jemputan, kemudian dikenali melalui cookie rawak.
// Satu phone boleh ada beberapa kalendar, dengan satu cookie setiap satu. Header x-kalendar memilih yang mana; tanpa header, ia app versi lama.
// Phone tetap menyimpan salinan penuh, jadi server ini hanya tempat bertukar perubahan.
import { createHash, randomBytes, randomInt } from 'node:crypto'
import { mkdirSync, rmSync } from 'node:fs'
import { readFile, rename, rm, statfs, writeFile } from 'node:fs/promises'
import http from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'

const HARI = 864e5, JAM = 36e5, HURUF = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // tiada I, L, O, 0 dan 1 kerana mudah tersalah baca
const HAD = { keluarga: 50, ahli: 30, acara: 3000, ubah: 100, foto: 1e6, ruangKeluarga: 5e9, ruang: 20e9, bebas: 20e9, phone: 5, kod: JAM, terbuka: false }

class Ralat extends Error { constructor(kod, ralat) { super(ralat); this.kod = kod } }
const cincang = (s) => createHash('sha256').update(s).digest('hex')
const teks = (x, had) => (typeof x === 'string' ? x.trim().slice(0, had) : '')
const tarikh = (x) => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) && !Number.isNaN(Date.parse(x)) && new Date(x).toISOString().startsWith(x)
const idSah = (x) => typeof x === 'string' && /^[a-z0-9-]{8,60}$/.test(x)

/** Hanya medan yang dikenali, dalam had saiz. null kalau tak boleh dipakai. */
export function bersih(a) {
  if (!a || typeof a !== 'object' || !idSah(a.id) || !teks(a.nama, 80) || !tarikh(a.mula) || !tarikh(a.tamat) || a.tamat < a.mula) return null
  const gambar = Array.isArray(a.gambar) ? a.gambar.filter(idSah).slice(0, 10) : [], siapa = Array.isArray(a.siapa) ? [...new Set(a.siapa.map((s) => teks(s, 30)).filter(Boolean))].slice(0, 30) : []
  return {
    id: a.id, nama: teks(a.nama, 80), mula: a.mula, tamat: a.tamat, masa: /^\d\d:\d\d$/.test(a.masa) ? a.masa : '', tempat: teks(a.tempat, 160), nota: teks(a.nota, 1000),
    ulang: ['bulan', 'tahun'].includes(a.ulang) ? a.ulang : '', warna: /^#[\da-f]{6}$/i.test(a.warna) ? a.warna : '#0b8a45', ...(gambar.length && { gambar }), ...(siapa.length && { siapa }),
  }
}

export function cipta(folder, had = {}) {
  const H = { ...HAD, ...had }
  mkdirSync(folder + '/gambar', { recursive: true })
  const db = new DatabaseSync(folder + '/keluarga.db')
  db.exec(`PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;
    CREATE TABLE IF NOT EXISTS keluarga (id INTEGER PRIMARY KEY AUTOINCREMENT, seq INTEGER NOT NULL DEFAULT 0, kod TEXT UNIQUE, tamat INTEGER, nama TEXT);
    CREATE TABLE IF NOT EXISTS ahli (id INTEGER PRIMARY KEY AUTOINCREMENT, keluarga INTEGER NOT NULL REFERENCES keluarga ON DELETE CASCADE, nama TEXT NOT NULL, admin INTEGER NOT NULL, token TEXT NOT NULL UNIQUE, nampak INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS acara (keluarga INTEGER NOT NULL REFERENCES keluarga ON DELETE CASCADE, id TEXT NOT NULL, seq INTEGER NOT NULL, data TEXT, oleh TEXT NOT NULL, PRIMARY KEY (keluarga, id));
    CREATE INDEX IF NOT EXISTS acara_seq ON acara (keluarga, seq);
    CREATE TABLE IF NOT EXISTS gambar (keluarga INTEGER NOT NULL REFERENCES keluarga ON DELETE CASCADE, id TEXT NOT NULL, saiz INTEGER NOT NULL, PRIMARY KEY (keluarga, id));`)
  const siap = new Map()
  const q = (sql) => { let s = siap.get(sql); if (!s) siap.set(sql, (s = db.prepare(sql))); return s }
  const urus = (buat) => { db.exec('BEGIN IMMEDIATE'); try { const h = buat(); db.exec('COMMIT'); return h } catch (e) { db.exec('ROLLBACK'); throw e } }
  const letak = (k, id) => `${folder}/gambar/${k}/${id}.jpg`
  const buangFoto = (k, id) => { q('DELETE FROM gambar WHERE keluarga = ? AND id = ?').run(k, id); void rm(letak(k, id), { force: true }).catch(() => {}) }
  const buangKeluarga = (k) => { q('DELETE FROM keluarga WHERE id = ?').run(k); rmSync(`${folder}/gambar/${k}`, { recursive: true, force: true }) }

  /** Warna tetap setiap ahli: nombor terkecil yang belum diguna. Nama yang sama ialah orang yang sama di phone lain. */
  const warnaBaru = (k, nama) => {
    const ada = q('SELECT nama, warna FROM ahli WHERE keluarga = ? AND warna IS NOT NULL').all(k), guna = new Set(ada.map((a) => a.warna))
    let w = 0
    while (guna.has(w)) w++
    return ada.find((a) => a.nama === nama)?.warna ?? w
  }
  // Database sebelum ada warna ahli: tambah lajur, dan beri warna ikut susunan mereka masuk
  if (!q("SELECT 1 FROM pragma_table_info('ahli') WHERE name = 'warna'").get()) urus(() => {
    db.exec('ALTER TABLE ahli ADD COLUMN warna INTEGER')
    for (const a of q('SELECT id, keluarga, nama FROM ahli ORDER BY id').all()) q('UPDATE ahli SET warna = ? WHERE id = ?').run(warnaBaru(a.keluarga, a.nama), a.id)
  })

  if (!q("SELECT 1 FROM pragma_table_info('keluarga') WHERE name = 'nama'").get()) db.exec('ALTER TABLE keluarga ADD COLUMN nama TEXT')
  // Siapa boleh buat kalendar: tiada sesiapa sehingga ditanda dengan izin.mjs
  if (!q("SELECT 1 FROM pragma_table_info('ahli') WHERE name = 'cipta'").get()) db.exec('ALTER TABLE ahli ADD COLUMN cipta INTEGER NOT NULL DEFAULT 0')
  // Kod yang dibuat semasa ia masih sah seminggu
  q('UPDATE keluarga SET tamat = ? WHERE tamat > ?').run(Date.now() + H.kod, Date.now() + H.kod)
  const namaKalendar = (k) => q('SELECT nama FROM keluarga WHERE id = ?').get(k).nama ?? 'Keluarga' // dibuat sebelum kalendar ada nama

  const kodBaru = (k) => {
    const kod = Array.from({ length: 8 }, () => HURUF[randomInt(HURUF.length)]).join('')
    q('UPDATE keluarga SET kod = ?, tamat = ? WHERE id = ?').run(kod, Date.now() + H.kod, k)
  }
  const ahliBaru = (k, nama, admin, cipta) => {
    const token = randomBytes(32).toString('base64url')
    q('INSERT INTO ahli (keluarga, nama, admin, token, nampak, warna, cipta) VALUES (?, ?, ?, ?, ?, ?, ?)').run(k, nama, admin ? 1 : 0, cincang(token), Date.now(), warnaBaru(k, nama), cipta ? 1 : 0)
    return token
  }
  const keadaan = (saya) => {
    const k = q('SELECT kod, tamat FROM keluarga WHERE id = ?').get(saya.keluarga)
    return {
      nama: namaKalendar(saya.keluarga),
      ahli: q('SELECT id, nama, admin, warna FROM ahli WHERE keluarga = ? ORDER BY id').all(saya.keluarga).map((a) => ({ id: a.id, nama: a.nama, admin: !!a.admin, saya: a.id === saya.id, warna: a.warna })),
      kod: saya.admin && k.kod && k.tamat > Date.now() ? { kod: k.kod, tamat: k.tamat } : null,
    }
  }

  // pas = setiap keahlian phone ini, atau null untuk app versi lama yang hanya tahu satu kalendar
  /** Tanda ikut phone: kalendar yang dibuat atau dimasukinya turut ditanda, jadi keluar dari satu kalendar tak menghilangkannya. */
  const ditanda = (pas) => !!pas?.some((p) => p.cipta)
  const buat = {
    senarai(_, __, pas) {
      if (!pas) throw new Ralat(404, 'tiada')
      return { boleh: H.terbuka || ditanda(pas), kalendar: pas.map((p) => ({ id: p.keluarga, nama: namaKalendar(p.keluarga), lama: p.lama })), kuki: pas.filter((p) => p.lama).map((p) => [p.keluarga, p.token]) }
    },
    baru(saya, x, pas) {
      if (saya) throw new Ralat(409, 'sudah')
      if (!H.terbuka && !ditanda(pas)) throw new Ralat(403, 'cipta')
      const nama = teks(x.nama, 30), kalendar = teks(x.kalendar, 20)
      if (!nama || (pas && !kalendar)) throw new Ralat(400, 'nama')
      if (pas?.length >= H.phone) throw new Ralat(409, 'had')
      return urus(() => {
        // Keluarga kosong yang ditinggalkan tak patut menghabiskan had
        for (const k of q('SELECT id FROM keluarga k WHERE NOT EXISTS (SELECT 1 FROM acara WHERE keluarga = k.id AND data IS NOT NULL) AND NOT EXISTS (SELECT 1 FROM ahli WHERE keluarga = k.id AND nampak > ?)').all(Date.now() - 30 * HARI)) buangKeluarga(k.id)
        if (q('SELECT count(*) n FROM keluarga').get().n >= H.keluarga) throw new Ralat(503, 'penuh')
        const k = Number(q('INSERT INTO keluarga (nama) VALUES (?)').run(kalendar || null).lastInsertRowid)
        kodBaru(k)
        return { id: k, nama: namaKalendar(k), token: ahliBaru(k, nama, true, true) }
      })
    },
    masuk(saya, x, pas) {
      const nama = teks(x.nama, 30), kod = teks(x.kod, 40).toUpperCase().replace(/[^A-Z0-9]/g, '')
      if (!nama) throw new Ralat(400, 'nama')
      const k = kod.length === 8 && q('SELECT id FROM keluarga WHERE kod = ? AND tamat > ?').get(kod, Date.now())
      if (!k) throw new Ralat(404, 'kod')
      if (saya) throw new Ralat(409, 'sudah')
      if (pas?.some((p) => p.keluarga === k.id)) return { id: k.id, nama: namaKalendar(k.id) }
      if (pas?.length >= H.phone) throw new Ralat(409, 'had')
      if (q('SELECT count(*) n FROM ahli WHERE keluarga = ?').get(k.id).n >= H.ahli) throw new Ralat(503, 'penuh')
      return { id: k.id, nama: namaKalendar(k.id), token: ahliBaru(k.id, nama, false, ditanda(pas)) }
    },
    segerak(saya, x) {
      const k = saya.keluarga, ubah = Array.isArray(x.ubah) ? x.ubah : [], id = new Set()
      if (ubah.length > H.ubah) throw new Ralat(413, 'banyak')
      const buang = []
      let penuh = false
      const h = urus(() => {
        let { seq } = q('SELECT seq FROM keluarga WHERE id = ?').get(k)
        // Nombor yang lebih besar daripada server bermakna database dipulihkan dari backup: hantar semua semula
        const sejak = Number.isInteger(x.sejak) && x.sejak <= seq ? x.sejak : 0
        let hidup = ubah.length ? q('SELECT count(*) n FROM acara WHERE keluarga = ? AND data IS NOT NULL').get(k).n : 0
        for (const u of ubah) {
          if (!idSah(u?.id)) continue
          const lama = q('SELECT data FROM acara WHERE keluarga = ? AND id = ?').get(k, u.id), a = u.acara ? bersih({ ...u.acara, id: u.id }) : null
          if ((u.acara && !a) || (!a && !lama?.data)) continue
          if (a && !lama?.data && hidup >= H.acara) { penuh = true; continue }
          hidup += (a ? 1 : 0) - (lama?.data ? 1 : 0)
          q('INSERT INTO acara (keluarga, id, seq, data, oleh) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET seq = excluded.seq, data = excluded.data').run(k, u.id, ++seq, a && JSON.stringify(a), saya.nama)
          if (a) id.add(u.id)
          if (lama?.data) buang.push(...(JSON.parse(lama.data).gambar ?? []).filter((g) => !a?.gambar?.includes(g)))
        }
        q('UPDATE keluarga SET seq = ? WHERE id = ?').run(seq, k)
        q('UPDATE ahli SET nampak = ? WHERE id = ?').run(Date.now(), saya.id)
        const semua = q('SELECT id, data, oleh FROM acara WHERE keluarga = ? AND seq > ? ORDER BY seq').all(k, sejak).map((r) => ({ id: r.id, acara: r.data && JSON.parse(r.data), oleh: r.oleh }))
        const tiada = semua.filter((r) => id.has(r.id)).flatMap((r) => r.acara?.gambar ?? []).filter((g) => !q('SELECT 1 FROM gambar WHERE keluarga = ? AND id = ?').get(k, g))
        return { seq, acara: semua, tiada, penuh, ...keadaan(saya) }
      })
      for (const g of buang) if (!dirujuk(k, g)) buangFoto(k, g)
      return h
    },
    kod(saya) { if (!saya.admin) throw new Ralat(403, 'admin'); kodBaru(saya.keluarga); return keadaan(saya) },
    ahli(saya, x) {
      if (!saya.admin) throw new Ralat(403, 'admin')
      if (x.id === saya.id || !Number.isInteger(x.id)) throw new Ralat(400, 'ahli')
      if (x.aksi === 'buang') urus(() => { if (q('DELETE FROM ahli WHERE id = ? AND keluarga = ?').run(x.id, saya.keluarga).changes) kodBaru(saya.keluarga) }) // kod lama mungkin masih ada pada orang itu
      else if (x.aksi === 'admin') q('UPDATE ahli SET admin = 1 WHERE id = ? AND keluarga = ?').run(x.id, saya.keluarga)
      else throw new Ralat(400, 'aksi')
      return keadaan(saya)
    },
    keluar(saya) {
      urus(() => {
        q('DELETE FROM ahli WHERE id = ?').run(saya.id)
        const lain = q('SELECT id FROM ahli WHERE keluarga = ? ORDER BY admin DESC, id LIMIT 1').get(saya.keluarga)
        if (!lain) buangKeluarga(saya.keluarga)
        else q('UPDATE ahli SET admin = 1 WHERE id = ?').run(lain.id) // sentiasa ada seorang admin
      })
      return {}
    },
  }
  const dirujuk = (k, g) => q("SELECT 1 FROM acara, json_each(acara.data, '$.gambar') g WHERE keluarga = ? AND data IS NOT NULL AND g.value = ?").get(k, g)

  const badan = async (r, saiz) => { const b = []; let n = 0; for await (const c of r) { n += c.length; if (n > saiz) throw new Ralat(413, 'besar'); b.push(c) } return Buffer.concat(b) }
  const foto = async (r, w, saya, id) => {
    const k = saya.keluarga, ada = q('SELECT saiz FROM gambar WHERE keluarga = ? AND id = ?').get(k, id)
    if (r.method === 'GET') {
      if (!ada) throw new Ralat(404, 'tiada')
      const b = await readFile(letak(k, id))
      return w.writeHead(200, { 'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff', 'cache-control': 'private, no-store' }).end(b)
    }
    if (ada) return w.writeHead(204).end()
    if (!dirujuk(k, id)) throw new Ralat(409, 'acara')
    const b = await badan(r, H.foto)
    if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) throw new Ralat(415, 'jenis')
    const s = await statfs(folder), jumlah = (sql, ...a) => q(sql).get(...a).n + b.length
    if (s.bavail * s.bsize < H.bebas || jumlah('SELECT coalesce(sum(saiz), 0) n FROM gambar') > H.ruang || jumlah('SELECT coalesce(sum(saiz), 0) n FROM gambar WHERE keluarga = ?', k) > H.ruangKeluarga) throw new Ralat(507, 'penuh')
    mkdirSync(`${folder}/gambar/${k}`, { recursive: true })
    const sementara = letak(k, id) + '.' + randomBytes(4).toString('hex')
    await writeFile(sementara, b)
    await rename(sementara, letak(k, id))
    // Acara mungkin dipadam, atau keluarga dibubarkan, semasa gambar dimuat naik
    if (dirujuk(k, id)) q('INSERT OR IGNORE INTO gambar (keluarga, id, saiz) VALUES (?, ?, ?)').run(k, id, b.length)
    else await rm(letak(k, id), { force: true })
    w.writeHead(204).end()
  }

  const ahliPas = (token) => q('SELECT id, keluarga, nama, admin, cipta FROM ahli WHERE token = ?').get(cincang(token))
  /** Setiap cookie yang masih sah. Nama cookie bukan bukti: kalendar diambil daripada tokennya, dan kedua-duanya mesti sama. */
  const semuaPas = (kuki = '') => {
    const m = new Map()
    for (const [, id, token] of kuki.matchAll(/(?:^|; )kalendarku(?:-(\d{1,9}))?=([\w-]{43})(?=;|$)/g)) {
      const a = ahliPas(token)
      if (a && (!id || +id === a.keluarga) && !(m.has(a.keluarga) && !id)) m.set(a.keluarga, { ...a, token, lama: !id })
    }
    return [...m.values()].sort((x, y) => x.keluarga - y.keluarga)
  }
  const kuki = (id, token) => `kalendarku${id === null ? '' : '-' + id}=${token}; Path=/api/keluarga; HttpOnly; Secure; SameSite=Strict; Max-Age=${token ? 34560000 : 0}`

  const server = http.createServer(async (r, w) => {
    const jawab = (kod, isi, cookie = []) => w.writeHead(kod, { 'content-type': 'application/json', 'cache-control': 'no-store', ...(cookie.length && { 'set-cookie': cookie }) }).end(JSON.stringify(isi))
    try {
      if (r.url === '/healthz') { q('SELECT 1').get(); return jawab(200, { ok: true }) }
      const h = r.headers['x-kalendar'], lama = h === undefined
      if (!lama && !/^\d{1,9}$/.test(h)) throw new Ralat(400, 'kalendar')
      const pas = lama ? null : semuaPas(r.headers.cookie), token = lama && r.headers.cookie?.match(/(?:^|; )kalendarku=([\w-]{43})(?:;|$)/)?.[1]
      const saya = lama ? token && ahliPas(token) : pas.find((p) => p.keluarga === +h)
      const gambar = r.url.match(/^\/api\/keluarga\/gambar\/([a-z0-9-]{8,60})$/)?.[1]
      if (gambar && (r.method === 'GET' || r.method === 'PUT')) { if (!saya) throw new Ralat(401, 'ahli'); return await foto(r, w, saya, gambar) }
      const nama = r.method === 'POST' && r.url.match(/^\/api\/keluarga\/(\w+)$/)?.[1]
      if (!nama || !Object.hasOwn(buat, nama)) throw new Ralat(404, 'tiada')
      if (!/^application\/json/i.test(r.headers['content-type'] ?? '')) throw new Ralat(415, 'jenis')
      if (!saya && !['baru', 'masuk', 'senarai'].includes(nama)) throw new Ralat(401, 'ahli')
      let x
      try { x = JSON.parse((await badan(r, nama === 'segerak' ? 5e5 : 2000)).toString('utf8')) } catch (e) { throw e instanceof Ralat ? e : new Ralat(400, 'json') }
      if (!x || typeof x !== 'object') throw new Ralat(400, 'json')
      const { token: tokenBaru, kuki: tambahan = [], ...isi } = buat[nama](saya, x, pas)
      const cookie = tambahan.map(([id, t]) => kuki(id, t))
      if (tokenBaru) cookie.push(kuki(lama ? null : isi.id, tokenBaru))
      if (nama === 'segerak') cookie.push(kuki(lama ? null : saya.keluarga, lama ? token : saya.token)) // diperbaharui supaya phone yang selalu guna tak terkeluar
      if (nama === 'keluar') { // cookie lama mungkin pas yang sama
        if (!lama) cookie.push(kuki(saya.keluarga, ''))
        if (lama || r.headers.cookie.includes('kalendarku=' + saya.token)) cookie.push(kuki(null, ''))
      }
      jawab(200, { ok: true, ...isi }, cookie)
    } catch (e) {
      if (!(e instanceof Ralat)) console.error(e)
      if (w.headersSent) return w.destroy()
      if (e instanceof Ralat && e.kod === 413) w.setHeader('connection', 'close')
      jawab(e instanceof Ralat ? e.kod : 500, { ralat: e instanceof Ralat ? e.message : 'gagal' })
    }
  })
  server.requestTimeout = 60_000
  server.on('close', () => db.close())
  return server
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = cipta(process.env.DATA ?? '/data', { terbuka: process.env.TERBUKA === '1' })
  server.listen(+(process.env.PORT ?? 3002), process.env.HOST ?? '0.0.0.0')
  process.on('SIGTERM', () => { server.close(() => process.exit(0)); server.closeIdleConnections() })
}
