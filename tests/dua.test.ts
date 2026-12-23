// Kod phone sebenar (src/lib/keluarga.ts) dengan server sebenar: beberapa kalendar dalam satu phone.
import { mkdtempSync, rmSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { cipta } from '../server/keluarga.mjs'
import type { Acara } from '../src/lib/acara'
import { beza, gambarKeluarga, kalSah, keluar, segerak, semak, sertai, tandaBelum, urusAhli } from '../src/lib/keluarga'
import { muatAcara, muatKalendar, muatPilihan, simpanAcara, simpanPilihan } from '../src/lib/simpanan'

const A = (id: string, lain: Partial<Acara> = {}): Acara => ({ id, nama: id, mula: '2027-01-02', tamat: '2027-01-02', masa: '', tempat: '', nota: '', ulang: '', ...lain })
type Phone = { stor: Map<string, string>; kuki: Map<string, string> }
const phone = (): Phone => ({ stor: new Map(), kuki: new Map() })
let server: ReturnType<typeof cipta>, folder: string, asas: string, p: Phone, putus = false, log: { kal: string | null; jalan: string; isi: string }[]
const guna = <T,>(q: Phone, buat: () => Promise<T>) => { const dulu = p; p = q; return buat().finally(() => { p = dulu }) }

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), 'dua-')); server = cipta(folder, { bebas: 0, terbuka: true }); p = phone(); log = []; putus = false
  await new Promise<void>((s) => server.listen(0, '127.0.0.1', s))
  asas = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  const asli = fetch
  vi.stubGlobal('localStorage', { getItem: (k: string) => p.stor.get(k) ?? null, setItem: (k: string, v: string) => { p.stor.set(k, v) } })
  vi.stubGlobal('fetch', async (jalan: string, o: RequestInit = {}) => {
    if (putus) throw new TypeError('tiada internet')
    const h = new Headers(o.headers), q = p
    log.push({ kal: h.get('x-kalendar'), jalan, isi: String(o.body ?? '') })
    h.set('cookie', [...q.kuki].map(([k, v]) => `${k}=${v}`).join('; '))
    const r = await asli(asas + jalan, { ...o, headers: h })
    for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split('='); if (v) q.kuki.set(k, v); else q.kuki.delete(k) }
    return r
  })
})
afterEach(async () => { vi.unstubAllGlobals(); server.closeAllConnections(); await new Promise((s) => server.close(s)); rmSync(folder, { recursive: true, force: true }) })

const tulis = (f: (a: Acara[]) => Acara[]) => { const l = muatAcara(), b = f(l); simpanAcara(b); tandaBelum(beza(l, b)) }
const buat = async (kalendar: string, nama = 'Ayah', kongsiSemua = false) => { const r = await sertai({ nama, kod: null, kalendar, kongsiSemua }); if ('ralat' in r) throw new Error(r.ralat); await segerak(); return r.id }
const id = (kal?: number) => muatAcara().filter((a) => a.kal === kal).map((a) => a.id).sort()
/** Phone yang masih guna app versi lama, sudah masuk Keluarga. */
const phoneLama = async (belum: string[] = []) => {
  const r = await fetch('/api/keluarga/baru', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"nama":"Ayah"}' })
  expect(r.status).toBe(200)
  p.stor.set('kalendarku.keluarga', JSON.stringify({ sejak: 0, belum, ahli: [{ id: 1, nama: 'Ayah', admin: true, saya: true, warna: 0 }], kod: null }))
  p.stor.set('kalendarku.acara', JSON.stringify([{ ...A('acara-kongsi'), kongsi: true }, A('acara-peribadi')]))
}

test('acara satu kalendar tak pernah dihantar ke kalendar lain', async () => {
  const k = await buat('Keluarga'), s = await buat('Sarapan')
  log = []
  tulis((a) => [...a, A('acara-rumah', { kal: k }), A('acara-sarapan', { kal: s }), A('acara-rahsia')])
  await segerak()
  for (const [kal, ada, tiada] of [[k, 'acara-rumah', 'acara-sarapan'], [s, 'acara-sarapan', 'acara-rumah']] as const) {
    const semua = log.filter((l) => l.kal === String(kal)).map((l) => l.isi).join()
    expect(semua).toContain(ada); expect(semua).not.toContain(tiada)
  }
  expect(log.map((l) => l.isi).join()).not.toContain('acara-rahsia')
  const kod = muatKalendar().find((x) => x.id === s)!.kod!.kod, ali = phone()
  await guna(ali, async () => {
    expect(await sertai({ nama: 'Pak Ali', kod })).toEqual({ id: s })
    await segerak()
    expect(muatKalendar().map((x) => x.nama)).toEqual(['Sarapan'])
    expect(muatAcara()).toMatchObject([{ id: 'acara-sarapan', kal: s, oleh: 'Ayah' }])
    tulis((a) => a.map((x) => ({ ...x, nama: 'Nasi lemak' })))
    await segerak()
  })
  await segerak()
  expect(muatAcara().map((a) => a.nama).sort()).toEqual(['Nasi lemak', 'acara-rahsia', 'acara-rumah'])
})

test('data versi lama berpindah, termasuk yang belum dihantar dan semasa tiada internet', async () => {
  await phoneLama(['acara-kongsi'])
  const asal = new Map(p.stor)
  putus = true
  expect([id(0), id()]).toEqual([['acara-kongsi'], ['acara-peribadi']])
  expect((await segerak()).hasil).toEqual(new Map([[0, 'luar']]))
  tulis((a) => [...a, A('acara-luar-talian', { kal: 0 })])
  putus = false
  expect((await segerak()).keluar).toEqual([])
  const [k] = muatKalendar()
  expect(k).toMatchObject({ nama: 'Keluarga', belum: [] })
  expect(k.id).toBeGreaterThan(0)
  expect(id(k.id)).toEqual(['acara-kongsi', 'acara-luar-talian'])
  expect(id()).toEqual(['acara-peribadi'])
  expect(log.map((l) => l.isi).join()).not.toContain('acara-peribadi')
  expect(kalSah(0)).toBe(k.id) // borang yang dibuka sebelum id sebenar tiba
  for (const [n, v] of asal) expect(p.stor.get(n)).toBe(v) // salinan lama tak disentuh
  await buat('Sarapan')
  expect(muatKalendar().map((x) => x.nama)).toEqual(['Keluarga', 'Sarapan'])
})

test('phone lama yang sudah dibuang: acara kekal sebagai peribadi', async () => {
  await phoneLama(); p.kuki.clear()
  expect((await segerak()).keluar).toEqual(['Keluarga'])
  expect([muatKalendar(), id()]).toEqual([[], ['acara-kongsi', 'acara-peribadi']])
})

test('dibuang dari satu kalendar tak menyentuh yang lain', async () => {
  const s = await buat('Sarapan'), kod = muatKalendar()[0].kod!.kod, ali = phone()
  let k = 0
  await guna(ali, async () => {
    k = await buat('Rumah Ali', 'Ali'); await sertai({ nama: 'Pak Ali', kod }); await segerak()
    tulis((a) => [...a, A('acara-ali', { kal: k }), A('acara-sarapan', { kal: s })]); await segerak()
  })
  await segerak()
  expect(await urusAhli(s, 'ahli', { id: muatKalendar()[0].ahli.find((a) => !a.saya)!.id, aksi: 'buang' })).toBe(true)
  await guna(ali, async () => {
    const r = await segerak()
    expect([r.keluar, [...r.hasil]]).toEqual([['Sarapan'], [[k, 'ok']]])
    expect([id(k), id()]).toEqual([['acara-ali'], ['acara-sarapan']])
    expect(kalSah(s)).toBeUndefined()
    expect(await keluar(k)).toBe(true)
    expect([muatKalendar(), id().length]).toEqual([[], 2])
  })
  expect(id(s)).toEqual(['acara-sarapan'])
})

test('kongsi acara sedia ada hanya mengambil yang peribadi', async () => {
  const k = await buat('Keluarga')
  tulis(() => [A('acara-rumah', { kal: k }), A('acara-saya')])
  const s = await buat('Sarapan', 'Ayah', true)
  expect([id(k), id(s), id()]).toEqual([['acara-rumah'], ['acara-saya'], []])
  expect(log.filter((l) => l.kal === String(s)).map((l) => l.isi).join()).not.toContain('acara-rumah')
})

test('simpanan hilang: kalendar disambung semula, bukan dibuat dua kali', async () => {
  const k = await buat('Keluarga'), s = await buat('Sarapan')
  tulis(() => [A('acara-rumah', { kal: k })]); await segerak()
  p.stor.clear()
  expect(await sertai({ nama: 'Ayah', kod: null, kalendar: 'Keluarga' })).toEqual({ id: k })
  await segerak()
  expect([muatKalendar().map((x) => x.id), id(k)]).toEqual([[k, s], ['acara-rumah']])
  await guna(phone(), async () => expect(await sertai({ nama: 'X', kod: 'AAAAAAAA' })).toEqual({ ralat: 'Kod ini salah atau sudah tamat. Minta kod baru.' }))
})

test('satu kalendar gagal, yang lain tetap jalan', async () => {
  const k = await buat('Keluarga'), s = await buat('Sarapan'), betul = fetch
  vi.stubGlobal('fetch', (j: string, o: RequestInit) => (new Headers(o.headers).get('x-kalendar') === String(k) ? Promise.reject(new TypeError('x')) : betul(j, o)))
  tulis(() => [A('acara-rumah', { kal: k }), A('acara-sarapan', { kal: s })])
  expect([...(await segerak()).hasil]).toEqual([[k, 'luar'], [s, 'ok']])
  expect(muatKalendar().map((x) => x.belum)).toEqual([['acara-rumah'], []])
})

test('gambar diminta dengan pas kalendarnya; pilihan terakhir diingati', async () => {
  const k = await buat('Keluarga')
  tulis(() => [A('acara-rumah', { kal: k, gambar: ['gambar-satu'] }), A('acara-saya', { gambar: ['gambar-dua'] })])
  log = []
  await gambarKeluarga('gambar-satu'); await gambarKeluarga('gambar-dua')
  expect(log.map((l) => [l.kal, l.jalan])).toEqual([[String(k), '/api/keluarga/gambar/gambar-satu']])
  expect(muatPilihan()).toBeNull(); simpanPilihan(k); expect(muatPilihan()).toBe(k); simpanPilihan(null); expect(muatPilihan()).toBeNull()
})

test('server versi lama tak menggugurkan kalendar dari phone', async () => {
  const k = await buat('Keluarga'), betul = fetch
  vi.stubGlobal('fetch', async (j: string, o: RequestInit) => { const r = await betul(j, o); return new Response(JSON.stringify({ ...await r.json(), nama: undefined }), { status: r.status }) })
  tulis((s) => [...s, A('acara-baru', { kal: k })])
  expect((await segerak()).hasil.get(k)).toBe('luar')
  expect(muatKalendar()).toMatchObject([{ id: k, nama: 'Keluarga', belum: ['acara-baru'] }])
})

test('internet kembali semasa cubaan lama masih gagal: perubahan terus dihantar', async () => {
  const k = await buat('Keluarga'), betul = fetch
  let gagal!: () => void
  vi.stubGlobal('fetch', () => new Promise((_, r) => { gagal = () => r(new TypeError('offline')) }))
  tulis((s) => [...s, A('acara-offline', { kal: k })])
  const lama = segerak()
  await vi.waitFor(() => expect(gagal).toBeTypeOf('function'))
  vi.stubGlobal('fetch', betul)
  const baru = segerak() // peristiwa "online"
  gagal()
  await lama
  expect((await baru).hasil.get(k)).toBe('ok')
  expect(muatKalendar()[0].belum).toEqual([])
})
test('phone versi lama: internet kembali semasa ia masih bertanya id kalendarnya', async () => {
  await phoneLama(['acara-lama'])
  const betul = fetch
  let gagal!: () => void
  vi.stubGlobal('fetch', () => new Promise((_, r) => { gagal = () => r(new TypeError('offline')) }))
  const lama = segerak()
  await vi.waitFor(() => expect(gagal).toBeTypeOf('function'))
  vi.stubGlobal('fetch', betul)
  void segerak()
  gagal()
  await lama
  expect(muatKalendar()[0]).toMatchObject({ belum: [] })
  expect(muatKalendar()[0].id).toBeGreaterThan(0)
})

test('phone tanpa kebenaran: butang tahu, dan server memberi sebab', async () => {
  server.closeAllConnections(); await new Promise((s) => server.close(s))
  server = cipta(folder, { bebas: 0 }); await new Promise<void>((s) => server.listen(0, '127.0.0.1', s)); asas = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  expect(await semak()).toEqual({ boleh: false, pulih: false })
  expect(await sertai({ nama: 'X', kod: null, kalendar: 'X' })).toEqual({ ralat: 'Phone ini tak boleh buat kalendar. Minta kod jemputan.' })
  putus = true
  expect(await semak()).toEqual({ boleh: false, pulih: false })
})

test('simpanan hilang: disambung semula tanpa perlu buat kalendar', async () => {
  const k = await buat('Keluarga')
  expect(await semak()).toEqual({ boleh: true, pulih: false })
  tulis(() => [A('acara-rumah', { kal: k })]); await segerak()
  p.stor.clear()
  expect(await semak()).toEqual({ boleh: true, pulih: true })
  await segerak()
  expect([muatKalendar().map((x) => x.nama), id(k)]).toEqual([['Keluarga'], ['acara-rumah']])
})
