import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { DatabaseSync } from 'node:sqlite'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { izin } from '../server/izin.mjs'
import { bersih, cipta } from '../server/keluarga.mjs'

const A = (id: string, lain = {}) => ({ id, nama: 'Kenduri', mula: '2027-01-02', tamat: '2027-01-02', masa: '', tempat: '', nota: '', ulang: '', warna: '#0b8a45', ...lain })
const JPG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])
let server: ReturnType<typeof cipta>, folder: string, asas: string
const hidup = async (had = {}) => {
  server = cipta(folder, { bebas: 0, terbuka: true, ...had })
  await new Promise<void>((s) => server.listen(0, '127.0.0.1', s))
  asas = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/keluarga/`
}
beforeEach(async () => { folder = mkdtempSync(join(tmpdir(), 'keluarga-')); await hidup() })
afterEach(async () => { vi.useRealTimers(); server.closeAllConnections(); await new Promise((s) => server.close(s)); rmSync(folder, { recursive: true, force: true }) })

/** Satu phone dengan cookie sendiri. */
const phone = () => {
  let cookie = ''
  const minta = async (jalan: string, o: RequestInit = {}) => { const r = await fetch(asas + jalan, { ...o, headers: { cookie, ...o.headers } }); const c = r.headers.get('set-cookie'); if (c) cookie = c.split(';')[0]; return r }
  const post = async (jalan: string, isi: unknown = {}) => { const r = await minta(jalan, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(isi) }); return { s: r.status, ...(await r.json()) } }
  return { minta, post, segerak: (sejak = 0, ubah: unknown[] = []) => post('segerak', { sejak, ubah }) }
}
const duaPhone = async () => {
  const a = phone(), b = phone()
  await a.post('baru', { nama: 'Abang' })
  const { kod } = (await a.segerak()).kod
  expect((await b.post('masuk', { nama: 'Mak', kod: `${kod.slice(0, 4)}-${kod.slice(4).toLowerCase()} ` })).s).toBe(200)
  return { a, b, kod }
}

test('ahli keluarga nampak, tambah, ubah dan padam acara yang sama', async () => {
  const { a, b } = await duaPhone()
  await a.segerak(0, [{ id: 'acara-satu', acara: A('acara-satu') }])
  const x = await b.segerak()
  expect(x.acara).toMatchObject([{ id: 'acara-satu', oleh: 'Abang', acara: { nama: 'Kenduri' } }])
  expect(x.ahli.map((o: { nama: string; saya: boolean }) => [o.nama, o.saya])).toEqual([['Abang', false], ['Mak', true]])
  await b.segerak(x.seq, [{ id: 'acara-satu', acara: A('acara-satu', { nama: 'Kenduri Along' }) }, { id: 'acara-dua', acara: A('acara-dua') }])
  const y = await a.segerak(x.seq)
  expect(y.acara.map((r: { acara: { nama: string }; oleh: string }) => [r.acara.nama, r.oleh])).toEqual([['Kenduri Along', 'Abang'], ['Kenduri', 'Mak']])
  await a.segerak(y.seq, [{ id: 'acara-dua', acara: null }])
  const z = await b.segerak(y.seq)
  expect(z.acara).toEqual([{ id: 'acara-dua', acara: null, oleh: 'Mak' }])
  expect((await b.segerak(z.seq)).acara).toEqual([])
  expect((await b.segerak(9999)).acara).toHaveLength(2) // database dipulihkan: mula semula
})

test('orang luar dan keluarga lain tak nampak apa-apa', async () => {
  const { a } = await duaPhone(), luar = phone(), jiran = phone()
  await a.segerak(0, [{ id: 'acara-satu', acara: A('acara-satu', { gambar: ['gambar-satu'] }) }])
  expect((await a.minta('gambar/gambar-satu', { method: 'PUT', body: JPG })).status).toBe(204)
  expect((await luar.segerak()).s).toBe(401)
  expect((await luar.minta('gambar/gambar-satu')).status).toBe(401)
  await jiran.post('baru', { nama: 'Jiran' })
  expect((await jiran.segerak()).acara).toEqual([])
  expect((await jiran.minta('gambar/gambar-satu')).status).toBe(404)
  await jiran.segerak(0, [{ id: 'acara-satu', acara: null }])
  expect((await a.segerak()).acara[0].acara.nama).toBe('Kenduri')
})

test('kod salah, tamat atau diganti ditolak', async () => {
  const { a, b, kod } = await duaPhone()
  for (const k of ['', 'AAAAAAAA', kod.slice(0, 7), null, { a: 1 }]) expect((await phone().post('masuk', { nama: 'X', kod: k })).s).toBe(404)
  expect((await b.segerak()).kod).toBeNull()
  expect((await b.post('kod')).s).toBe(403)
  const baru = (await a.post('kod')).kod.kod
  expect((await phone().post('masuk', { nama: 'X', kod })).s).toBe(404)
  const kini = Date.now()
  vi.useFakeTimers({ toFake: ['Date'], now: kini + 59 * 60_000 })
  expect((await phone().post('masuk', { nama: 'Sempat', kod: baru })).s).toBe(200)
  vi.setSystemTime(kini + 61 * 60_000) // QR, link dan kod mati selepas sejam
  expect((await phone().post('masuk', { nama: 'X', kod: baru })).s).toBe(404)
  expect((await a.segerak()).kod).toBeNull()
})

test('admin buang ahli; sentiasa ada seorang admin', async () => {
  const { a, b, kod } = await duaPhone(), saya = (x: { ahli: { id: number; saya: boolean }[] }) => x.ahli.find((o) => o.saya)!.id
  const idA = saya(await a.segerak() as never), idB = saya(await b.segerak() as never)
  expect((await b.post('ahli', { id: idA, aksi: 'buang' })).s).toBe(403)
  expect((await a.post('ahli', { id: idA, aksi: 'buang' })).s).toBe(400)
  expect((await a.post('ahli', { id: idB, aksi: 'buang' })).ahli).toHaveLength(1)
  expect((await b.segerak()).s).toBe(401)
  expect((await phone().post('masuk', { nama: 'Mak', kod })).s).toBe(404)
  const c = phone()
  await c.post('masuk', { nama: 'Ayah', kod: (await a.segerak()).kod.kod })
  await a.post('keluar')
  expect((await a.segerak()).s).toBe(401)
  expect((await c.segerak()).ahli).toMatchObject([{ nama: 'Ayah', admin: true }])
  await c.segerak(0, [{ id: 'acara-satu', acara: A('acara-satu', { gambar: ['gambar-satu'] }) }])
  await c.minta('gambar/gambar-satu', { method: 'PUT', body: JPG })
  await c.post('keluar')
  expect(readdirSync(folder + '/gambar')).toEqual([]) // orang terakhir keluar: semua dibuang
})

test('gambar', async () => {
  const { a, b } = await duaPhone(), put = (id: string, body: BodyInit = JPG) => a.minta('gambar/' + id, { method: 'PUT', body }).then((r) => r.status)
  expect(await put('gambar-satu')).toBe(409) // tiada acara yang menggunakannya
  const acara = A('acara-satu', { gambar: ['gambar-satu', 'gambar-dua'] })
  expect((await a.segerak(0, [{ id: 'acara-satu', acara }])).tiada).toEqual(['gambar-satu', 'gambar-dua'])
  expect(await put('gambar-satu', '<svg onload=alert(1)>')).toBe(415)
  expect(await put('gambar-satu', new Uint8Array(1.1e6).fill(255))).toBe(413)
  expect(await put('gambar-satu')).toBe(204)
  expect((await a.segerak(0, [{ id: 'acara-satu', acara }])).tiada).toEqual(['gambar-dua'])
  const r = await b.minta('gambar/gambar-satu')
  expect([r.headers.get('content-type'), new Uint8Array(await r.arrayBuffer())]).toEqual(['image/jpeg', JPG])
  await b.segerak(0, [{ id: 'acara-satu', acara: A('acara-satu') }])
  expect((await a.minta('gambar/gambar-satu')).status).toBe(404)
  for (const j of ['gambar/..%2f..%2fkeluarga.db', 'gambar/../../keluarga.db', 'gambar/x']) expect((await a.minta(j)).status).toBe(404)
})

test('had dan input rosak', async () => {
  const { a } = await duaPhone()
  expect((await a.segerak(0, [null, 1, { id: 'x' }, { id: '../../etc/pw' }, { id: 'acara-satu', acara: { nama: 'X' } }, { id: 'acara-dua', acara: A('acara-dua', { mula: '2027-02-30' }) }])).acara).toEqual([])
  expect((await a.segerak(0, Array(101).fill(null))).s).toBe(413)
  expect((await a.minta('segerak', { method: 'POST', body: '{}' })).status).toBe(415)
  expect((await a.minta('segerak', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{' })).status).toBe(400)
  expect((await a.post('constructor')).s).toBe(404)
  expect((await phone().post('baru', { nama: '  ' })).s).toBe(400)
  expect(bersih(A('acara-satu', { warna: 'url(//x)', nama: 'a'.repeat(200), jahat: 1, masa: '1', gambar: ['../x', 'gambar-satu'] }))).toEqual(A('acara-satu', { nama: 'a'.repeat(80), gambar: ['gambar-satu'] }))
  server.closeAllConnections(); await new Promise((s) => server.close(s))
  await hidup({ acara: 1, keluarga: 1, ruang: 5 })
  const x = await a.segerak(0, [{ id: 'acara-satu', acara: A('acara-satu', { gambar: ['gambar-satu'] }) }, { id: 'acara-dua', acara: A('acara-dua') }])
  expect([x.acara.length, x.penuh]).toEqual([1, true]) // masih ahli selepas server dimulakan semula
  expect((await a.minta('gambar/gambar-satu', { method: 'PUT', body: JPG })).status).toBe(507)
  expect((await phone().post('baru', { nama: 'X' })).s).toBe(503)
})

test('siapa ikut dibersihkan dan sampai ke ahli lain', async () => {
  const { a, b } = await duaPhone()
  await a.segerak(0, [{ id: 'acara-satu', acara: A('acara-satu', { siapa: [' Mak ', 'Mak', 1, '', 'x'.repeat(99)] }) }])
  expect((await b.segerak()).acara[0].acara.siapa).toEqual(['Mak', 'x'.repeat(30)])
  expect(bersih(A('acara-satu', { siapa: 'Mak' }))).not.toHaveProperty('siapa')
})

test('setiap ahli dapat warna sendiri yang tak bertukar', async () => {
  const { a, b, kod } = await duaPhone(), c = phone(), d = phone(), warna = (x: { ahli: { nama: string; warna: number }[] }) => x.ahli.map((o) => [o.nama, o.warna])
  await c.post('masuk', { nama: 'Ayah', kod })
  expect(warna(await a.segerak() as never)).toEqual([['Abang', 0], ['Mak', 1], ['Ayah', 2]])
  await b.post('keluar')
  expect(warna(await a.segerak() as never)).toEqual([['Abang', 0], ['Ayah', 2]])
  await d.post('masuk', { nama: 'Ayah', kod }) // phone kedua orang yang sama
  expect(warna(await a.segerak() as never)).toEqual([['Abang', 0], ['Ayah', 2], ['Ayah', 2]])
})

test('database lama tanpa warna dinaik taraf, dan ahli serta acara kekal', async () => {
  const { a, b, kod } = await duaPhone()
  await phone().post('masuk', { nama: 'Ayah', kod })
  await a.segerak(0, [{ id: 'acara-satu', acara: A('acara-satu') }])
  const semula = async () => { server.closeAllConnections(); await new Promise((s) => server.close(s)) }
  await semula()
  const db = new DatabaseSync(folder + '/keluarga.db')
  db.exec('ALTER TABLE ahli DROP COLUMN warna'); db.close()
  for (let i = 0; i < 2; i++) { // kali kedua tak mengubah apa-apa
    await hidup()
    const x = await b.segerak()
    expect(x.ahli.map((o: { nama: string; warna: number }) => [o.nama, o.warna])).toEqual([['Abang', 0], ['Mak', 1], ['Ayah', 2]])
    expect(x.acara).toHaveLength(1)
    if (!i) await semula()
  }
})

/** Phone dengan app baru: beberapa cookie, dan header yang memilih kalendar. */
const phoneBaru = (kuki: Record<string, string> = {}) => {
  const minta = async (kal: number | string, jalan: string, o: RequestInit = {}) => {
    const r = await fetch(asas + jalan, { ...o, headers: { cookie: Object.entries(kuki).map(([k, v]) => `${k}=${v}`).join('; '), 'x-kalendar': String(kal), ...o.headers } })
    for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split('='); if (v) kuki[k] = v; else delete kuki[k] }
    return r
  }
  const post = async (kal: number | string, jalan: string, isi: unknown = {}) => { const r = await minta(kal, jalan, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(isi) }); return { s: r.status, ...(await r.json()) } }
  return { kuki, minta, post, segerak: (kal: number, ubah: unknown[] = []) => post(kal, 'segerak', { sejak: 0, ubah }) }
}
const duaKalendar = async () => {
  const ayah = phoneBaru(), ali = phoneBaru()
  const k = (await ayah.post(0, 'baru', { nama: 'Ayah', kalendar: 'Keluarga' })).id as number, s = (await ayah.post(0, 'baru', { nama: 'Ayah', kalendar: ' Sarapan ' })).id as number
  const kod = (await ayah.segerak(s)).kod.kod as string
  await ali.post(0, 'masuk', { nama: 'Pak Ali', kod })
  await ayah.segerak(k, [{ id: 'acara-rumah', acara: A('acara-rumah', { gambar: ['gambar-rumah'] }) }])
  await ayah.minta(k, 'gambar/gambar-rumah', { method: 'PUT', body: JPG })
  await ayah.segerak(s, [{ id: 'acara-sarapan', acara: A('acara-sarapan') }])
  return { ayah, ali, k, s, kod }
}

test('satu phone, dua kalendar yang terasing', async () => {
  const { ayah, ali, k, s } = await duaKalendar()
  expect((await ayah.post(0, 'senarai')).kalendar).toEqual([{ id: k, nama: 'Keluarga', lama: false }, { id: s, nama: 'Sarapan', lama: false }])
  const id = (x: { acara: { id: string }[] }) => x.acara.map((a) => a.id)
  expect([id(await ayah.segerak(k) as never), id(await ayah.segerak(s) as never), id(await ali.segerak(s) as never)]).toEqual([['acara-rumah'], ['acara-sarapan'], ['acara-sarapan']])
  expect((await ali.segerak(s)).nama).toBe('Sarapan')
})

test('pas satu kalendar ditolak oleh kalendar lain, walaupun cookie dinamakan semula', async () => {
  const { ayah, ali, k, s } = await duaKalendar(), idAyah = (await ayah.segerak(k)).ahli[0].id
  const curi = phoneBaru({ ...ali.kuki, ['kalendarku-' + k]: ali.kuki['kalendarku-' + s], kalendarku: ali.kuki['kalendarku-' + s] })
  for (const p of [ali, curi]) {
    expect((await p.segerak(k, [{ id: 'acara-rumah', acara: null }])).s).toBe(401)
    expect((await p.minta(k, 'gambar/gambar-rumah')).status).toBe(401)
    expect((await p.minta(k, 'gambar/gambar-rumah', { method: 'PUT', body: JPG })).status).toBe(401)
    expect((await p.minta(s, 'gambar/gambar-rumah')).status).toBe(404)
    for (const j of ['kod', 'keluar']) expect((await p.post(k, j)).s).toBe(401)
    expect((await p.post(k, 'ahli', { id: idAyah, aksi: 'buang' })).s).toBe(401)
  }
  expect((await ayah.post(s, 'ahli', { id: idAyah, aksi: 'buang' })).ahli).toHaveLength(2) // id ahli kalendar lain tak terkesan
  expect((await ayah.segerak(k)).acara[0].acara.nama).toBe('Kenduri')
  for (const h of ['x', '-1', '1.5', '1e3', ' ', '9'.repeat(30)]) expect((await ayah.post(h, 'segerak')).s).toBe(400)
  expect((await ayah.post(999, 'segerak')).s).toBe(401)
  expect((await ayah.post(0, 'segerak')).s).toBe(401)
})

test('masuk dua kali kekal seorang ahli; kalendar keenam ditolak', async () => {
  const { ali, ayah, s, kod } = await duaKalendar()
  expect(await ali.post(0, 'masuk', { nama: 'Ali lagi', kod })).toMatchObject({ s: 200, id: s, nama: 'Sarapan' })
  expect((await ali.segerak(s)).ahli).toHaveLength(2)
  expect((await ayah.post(0, 'baru', { nama: 'Ayah', kalendar: ' ' })).s).toBe(400)
  for (const n of ['Tiga', 'Empat', 'Lima']) expect((await ayah.post(0, 'baru', { nama: 'Ayah', kalendar: n })).s).toBe(200)
  expect(await ayah.post(0, 'baru', { nama: 'Ayah', kalendar: 'Enam' })).toMatchObject({ s: 409, ralat: 'had' })
  expect((await ayah.post(0, 'masuk', { nama: 'Ayah', kod })).s).toBe(200) // sudah ahli, jadi had tak berkaitan
})

test('keluar dari satu kalendar tak menyentuh yang lain', async () => {
  const { ayah, k, s } = await duaKalendar()
  await ayah.post(s, 'keluar')
  expect(Object.keys(ayah.kuki)).toEqual(['kalendarku-' + k])
  expect((await ayah.segerak(s)).s).toBe(401)
  expect((await ayah.segerak(k)).acara).toHaveLength(1)
})

test('phone lama: kelakuan kekal, dan pasnya diterima oleh app baru', async () => {
  const { a, b } = await duaPhone(), lain = phoneBaru()
  await lain.post(0, 'baru', { nama: 'Jiran', kalendar: 'Jiran' })
  const kod = (await lain.segerak((await lain.post(0, 'senarai')).kalendar[0].id)).kod.kod
  expect((await b.post('masuk', { nama: 'Mak', kod })).s).toBe(409) // tanpa header: cookie lama tak boleh ditimpa
  expect((await b.post('baru', { nama: 'Mak' })).s).toBe(409)
  expect((await b.post('senarai')).s).toBe(404)
  await a.segerak(0, [{ id: 'acara-satu', acara: A('acara-satu') }])
  // App dikemas kini: cookie yang sama, kini dengan header
  let lama = ''
  await b.minta('segerak', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }).then((r) => { lama = r.headers.get('set-cookie')!.split(';')[0].split('=')[1] })
  const baru = phoneBaru({ kalendarku: lama }), [k] = (await baru.post(0, 'senarai')).kalendar
  expect(k).toMatchObject({ nama: 'Keluarga', lama: true })
  expect(baru.kuki['kalendarku-' + k.id]).toBe(lama)
  expect((await phoneBaru({ kalendarku: lama }).segerak(k.id)).acara).toHaveLength(1)
  expect((await phoneBaru({ kalendarku: lama }).segerak(k.id + 1)).s).toBe(401)
  expect((await baru.post(0, 'masuk', { nama: 'Mak', kod })).s).toBe(200)
  expect((await baru.post(0, 'senarai')).kalendar).toHaveLength(2)
  expect((await b.segerak()).acara).toHaveLength(1)
  await baru.post(k.id, 'keluar')
  expect(Object.keys(baru.kuki)).toHaveLength(1) // cookie lama turut dibuang
})

test('database lama tanpa nama kalendar dinaik taraf', async () => {
  const { a } = await duaPhone(), tutup = async () => { server.closeAllConnections(); await new Promise((s) => server.close(s)) }
  await a.segerak(0, [{ id: 'acara-satu', acara: A('acara-satu') }])
  await tutup()
  const db = new DatabaseSync(folder + '/keluarga.db')
  db.exec('ALTER TABLE keluarga DROP COLUMN nama'); db.close()
  await hidup(); await tutup(); await hidup()
  expect(await a.segerak()).toMatchObject({ s: 200, nama: 'Keluarga', acara: [{ id: 'acara-satu' }] })
})

/** Server ditutup, kemudian dihidupkan semula dengan had sebenar: hanya phone yang ditanda boleh membuat kalendar. */
const kunci = async () => { server.closeAllConnections(); await new Promise((s) => server.close(s)); await hidup({ terbuka: false }) }
/** Kalendar yang dibuat sebelum had ini wujud: tiada siapa ditanda. */
const sebelumHad = async () => {
  const x = await duaKalendar()
  server.closeAllConnections(); await new Promise((s) => server.close(s))
  const db = new DatabaseSync(folder + '/keluarga.db')
  db.exec('ALTER TABLE ahli DROP COLUMN cipta'); db.close()
  await hidup({ terbuka: false })
  return x
}
const idAhli = (nama: string, kalendar: string) => Number(izin(folder).split('\n').find((b) => b.includes(nama) && b.includes(kalendar))!.trim().split(/\s+/)[0])

test('orang luar, ahli biasa dan app lama tak boleh buat kalendar', async () => {
  const { ayah, ali, k, s, kod } = await sebelumHad(), luar = phoneBaru()
  for (const p of [luar, ali, ayah]) {
    expect(await p.post(0, 'baru', { nama: 'Ayah', kalendar: 'Baru' })).toEqual({ s: 403, ralat: 'cipta' })
    expect((await p.post(0, 'senarai')).boleh).toBe(false)
  }
  expect((await phone().post('baru', { nama: 'Ayah' })).s).toBe(403) // tanpa header x-kalendar
  expect((await phoneBaru({ 'kalendarku-1': 'a'.repeat(43) }).post(0, 'baru', { nama: 'X', kalendar: 'X' })).s).toBe(403)
  // Yang sedia ada kekal, dan orang masih boleh masuk dengan kod
  expect([(await ayah.segerak(k)).acara.length, (await ali.segerak(s)).acara.length]).toEqual([1, 1])
  expect((await luar.post(0, 'masuk', { nama: 'Ayah', kod })).s).toBe(200)
  expect((await luar.post(0, 'baru', { nama: 'Ayah', kalendar: 'Baru' })).s).toBe(403) // nama bukan bukti
})

test('phone yang ditanda boleh buat kalendar, dan admin kalendar tak boleh memberi kebenaran itu', async () => {
  const { ayah, ali, k, s } = await sebelumHad()
  expect(izin(folder, 'beri', String(idAhli('Ayah', 'Keluarga')))).toContain('Ayah')
  expect((await ayah.post(0, 'senarai')).boleh).toBe(true)
  const id = (await ali.segerak(s)).ahli.find((a: { saya: boolean }) => a.saya).id
  await ayah.post(s, 'ahli', { id, aksi: 'admin' })
  await ayah.post(s, 'ahli', { id, aksi: 'beri' })
  expect((await ali.post(0, 'baru', { nama: 'Ali', kalendar: 'Ali' })).s).toBe(403)
  const baru = await ayah.post(0, 'baru', { nama: 'Ayah', kalendar: 'Memancing' })
  expect(baru.s).toBe(200)
  await ali.post(0, 'masuk', { nama: 'Ali', kod: (await ayah.segerak(baru.id)).kod.kod })
  expect((await ali.post(0, 'senarai')).boleh).toBe(false) // masuk kalendar ayah tak memberi kebenaran
  await ayah.post(k, 'keluar') // tanda ikut phone, bukan satu kalendar
  expect((await ayah.post(0, 'senarai')).boleh).toBe(true)
  expect(izin(folder, 'tarik', String(idAhli('Ayah', 'Memancing')))).toContain('Ayah')
  expect((await ayah.post(0, 'baru', { nama: 'Ayah', kalendar: 'Lagi' })).s).toBe(403)
})

test('tanda ikut ke kalendar yang dimasuki dengan kod', async () => {
  const { ayah, k } = await duaKalendar(), jiran = phoneBaru()
  const j = (await jiran.post(0, 'baru', { nama: 'Jiran', kalendar: 'Jiran' })).id, kod = (await jiran.segerak(j)).kod.kod
  await kunci()
  await ayah.post(0, 'masuk', { nama: 'Ayah', kod })
  for (const { id } of (await ayah.post(0, 'senarai')).kalendar) if (id !== j) await ayah.post(id, 'keluar')
  expect((await ayah.segerak(k)).s).toBe(401)
  expect((await ayah.post(0, 'senarai')).boleh).toBe(true)
})

test('arahan izin: senarai jelas, dan id salah tak mengubah apa-apa', async () => {
  await sebelumHad()
  const asal = izin(folder)
  expect(asal).toMatch(/Ayah.*Keluarga/); expect(asal).toMatch(/Pak Ali.*Sarapan/); expect(asal).not.toContain('BOLEH')
  for (const a of [['beri'], ['beri', 'Ayah'], ['beri', '999'], ['beri', '1 OR 1=1'], ['padam', '1']]) expect(() => izin(folder, ...a)).toThrow()
  expect(izin(folder)).toBe(asal)
  izin(folder, 'beri', String(idAhli('Ayah', 'Keluarga')))
  expect(izin(folder).split('\n').filter((b) => b.includes('BOLEH'))).toHaveLength(1)
  expect(() => izin(folder + '/tiada')).toThrow() // jangan cipta database kosong
})

test('kod dari versi lama yang sah seminggu dipotong kepada sejam', async () => {
  const { a, kod } = await duaPhone(), db = new DatabaseSync(folder + '/keluarga.db')
  db.prepare('UPDATE keluarga SET tamat = ?').run(Date.now() + 7 * 864e5); db.close()
  await kunci()
  const x = (await a.segerak()).kod
  expect(x.kod).toBe(kod)
  expect(x.tamat - Date.now()).toBeLessThanOrEqual(3600_000)
  await kunci()
  expect((await a.segerak()).kod.tamat).toBe(x.tamat) // hidup semula tak memanjangkannya
})
