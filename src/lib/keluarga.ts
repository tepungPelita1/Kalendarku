// Kongsi acara dengan ahli kalendar. Phone sentiasa simpan salinan penuh; perubahan dihantar bila ada internet.
// Setiap kalendar dihantar berasingan dengan pasnya sendiri, supaya acara satu kalendar tak pernah sampai ke kalendar lain.
import type { Acara } from './acara'
import { ambilGambar, simpanGambar } from './gambar'
import { acaraSah, muatAcara, muatKalendar, simpanAcara, simpanKalendar, type Kalendar } from './simpanan'

const API = '/api/keluarga/'
/** ok; luar = tak sampai ke server; penuh = server tak terima sebahagian. */
export type Hasil = 'ok' | 'luar' | 'penuh'
/** keluar = nama kalendar yang phone ini bukan ahli lagi. */
export type Segerak = { hasil: Map<number, Hasil>; keluar: string[] }
type Keadaan = Pick<Kalendar, 'nama' | 'ahli' | 'kod'>
type Jawapan = Keadaan & { seq: number; acara: { id: string; acara: Acara | null; oleh: string }[]; tiada: string[]; penuh: boolean }

const hantar = async <T,>(kal: number, jalan: string, isi: unknown = {}): Promise<{ s: number; x: T }> => {
  const r = await fetch(API + jalan, { method: 'POST', headers: { 'content-type': 'application/json', 'x-kalendar': String(kal) }, body: JSON.stringify(isi), signal: AbortSignal.timeout(20_000) })
  return { s: r.status, x: await r.json() }
}
const ubahKalendar = (id: number, f: (k: Kalendar) => Kalendar) => simpanKalendar(muatKalendar().map((k) => (k.id === id ? f(k) : k)))
const kosong = (id: number, nama: string, belum: string[] = []): Kalendar => ({ id, nama, sejak: 0, belum, ahli: [], kod: null })

/** Acara kongsi yang berbeza antara dua senarai: ditambah, diubah atau dipadam, bersama kalendarnya. */
export const beza = (lama: Acara[], baru: Acara[]): { kal: number; id: string }[] => {
  const peta = (s: Acara[]) => new Map(s.filter((a) => a.kal !== undefined).map((a) => [a.kal + ' ' + a.id, { kal: a.kal!, id: a.id, isi: JSON.stringify(a) }])), l = peta(lama), b = peta(baru)
  return [...new Map([...l, ...b])].filter(([k]) => l.get(k)?.isi !== b.get(k)?.isi).map(([, { kal, id }]) => ({ kal, id }))
}
export const tandaBelum = (ubah: { kal: number; id: string }[]) => {
  if (ubah.length) simpanKalendar(muatKalendar().map((k) => ({ ...k, belum: [...new Set([...k.belum, ...ubah.filter((u) => u.kal === k.id).map((u) => u.id)])] })))
}
/** Kalendar sesuatu acara boleh hilang atau dapat id sebenar semasa borangnya terbuka. Yang hilang jadi peribadi. */
export const kalSah = (kal?: number) => { const k = muatKalendar(); return k.some((x) => x.id === kal) ? kal : kal === 0 ? k[0]?.id : undefined }

/** Gabung perubahan dari server untuk satu kalendar. Acara yang masih menunggu dihantar, dan acara di luar kalendar itu, tak disentuh. */
export function gabungAcara(sini: Acara[], server: Jawapan['acara'], belum: Set<string>, kal: number): Acara[] {
  const h = new Map(sini.map((a) => [a.id, a]))
  for (const { id, acara, oleh } of server) {
    const ada = h.get(id)
    if (belum.has(id) || (ada && ada.kal !== kal)) continue
    if (!acara) h.delete(id)
    else { const a = { ...acara, id, kal, oleh }; if (acaraSah(a)) h.set(id, a) }
  }
  return [...h.values()]
}

/** Berhenti berkongsi satu kalendar. Acaranya kekal dalam phone ini sebagai acara peribadi. */
export const lupakan = (kal: number) => {
  simpanAcara(muatAcara().map((a) => { if (a.kal !== kal) return a; const { kal: _, oleh: __, siapa: ___, ...b } = a; return b }))
  simpanKalendar(muatKalendar().filter((k) => k.id !== kal))
}

const tanya = async () => {
  const { s, x } = await hantar<{ boleh: boolean; kalendar: { id: number; nama: string; lama: boolean }[] }>(0, 'senarai')
  if (s !== 200) throw new Error(String(s))
  return x
}
const senarai = async () => (await tanya()).kalendar
/** boleh = phone ini dibenarkan buat kalendar. pulih = simpanan phone hilang tetapi pasnya masih ada, jadi kalendarnya disambung semula. */
export async function semak(): Promise<{ boleh: boolean; pulih: boolean }> {
  try {
    const { boleh, kalendar } = await tanya()
    return { boleh, pulih: !muatKalendar().length && kalendar.length > 0 && simpanKalendar(kalendar.map((k) => kosong(k.id, k.nama))) }
  } catch { return { boleh: false, pulih: false } }
}
/** Tukar id 0 (keahlian dari versi lama) kepada id sebenar. Pulangkan namanya kalau server tak kenal phone ini lagi. */
async function kenal(): Promise<string | undefined> {
  if (!muatKalendar().some((k) => k.id === 0)) return
  const ini = (await senarai()).find((k) => k.lama), k = muatKalendar().find((k) => k.id === 0)
  if (!k) return
  if (!ini) { lupakan(0); return k.nama }
  if (!simpanAcara(muatAcara().map((a) => (a.kal === 0 ? { ...a, kal: ini.id } : a)))) throw new Error('simpan')
  ubahKalendar(0, (k) => ({ ...k, id: ini.id, nama: ini.nama }))
}

async function sekali(kal: number): Promise<{ hasil: Hasil | 'keluar'; lagi: boolean }> {
  const k = muatKalendar().find((k) => k.id === kal), sini = new Map(muatAcara().map((a) => [a.id, a]))
  if (!k) return { hasil: 'ok', lagi: false }
  const isi = (a?: Acara) => { if (a?.kal !== kal) return null; const { kal: _, ...b } = a; return b }
  const id = k.belum.slice(0, 100), dulu = new Map(id.map((i) => [i, JSON.stringify(sini.get(i))]))
  const { s, x } = await hantar<Jawapan>(kal, 'segerak', { sejak: k.sejak, ubah: id.map((i) => ({ id: i, acara: isi(sini.get(i)) })) })
  if (s === 401) return { hasil: 'keluar', lagi: false }
  if (s !== 200) throw new Error(String(s))
  if (typeof x.nama !== 'string') throw new Error('versi') // server versi lama: jangan rosakkan keahlian dalam phone
  let penuh = x.penuh
  for (const g of x.tiada) {
    const b = await ambilGambar(g).catch(() => undefined)
    if (!b) continue
    const r = await fetch(API + 'gambar/' + g, { method: 'PUT', headers: { 'content-type': 'image/jpeg', 'x-kalendar': String(kal) }, body: b, signal: AbortSignal.timeout(60_000) })
    if (r.status === 507 || r.status === 413) penuh = true
    else if (r.status === 429 || r.status >= 500) throw new Error(String(r.status))
  }
  // Orang mungkin mengubah acara semasa kita menunggu, jadi baca semula sebelum menulis
  const kini = muatKalendar().find((k) => k.id === kal), acara = muatAcara()
  if (!kini) return { hasil: 'ok', lagi: false }
  const peta = new Map(acara.map((a) => [a.id, a])), siap = new Set(id.filter((i) => JSON.stringify(peta.get(i)) === dulu.get(i)))
  const belum = kini.belum.filter((i) => !siap.has(i)), baru = gabungAcara(acara, x.acara, new Set(belum), kal)
  if (JSON.stringify(baru) !== JSON.stringify(acara) && !simpanAcara(baru)) throw new Error('simpan')
  ubahKalendar(kal, () => ({ id: kal, nama: x.nama, sejak: x.seq, belum, ahli: x.ahli, kod: x.kod }))
  return { hasil: penuh ? 'penuh' : 'ok', lagi: belum.length > 0 }
}

let jalan: Promise<Segerak> | undefined, lagi = false
/** Satu sahaja pada satu masa. Panggilan semasa ia berjalan membuatnya diulang sekali lagi. Satu kalendar yang gagal tak menahan yang lain. */
export const segerak = (): Promise<Segerak> => {
  if (jalan) { lagi = true; return jalan }
  return (jalan = (async () => {
    const hasil = new Map<number, Hasil>(), keluar: string[] = []
    try {
      for (let i = 0; i < 50; i++) {
        let baki = false
        // Dipanggil semula semasa berjalan, contohnya internet baru kembali: yang gagal tadi dicuba lagi
        if (lagi) for (const [id, h] of hasil) if (h === 'luar') hasil.delete(id)
        lagi = false
        if (hasil.get(0) !== 'luar') try { const n = await kenal(); if (n) keluar.push(n) } catch { hasil.set(0, 'luar') }
        for (const { id, nama } of muatKalendar()) {
          if (hasil.get(id) === 'luar') continue
          try {
            const r = await sekali(id)
            if (r.hasil === 'keluar') { if (muatKalendar().some((k) => k.id === id)) { lupakan(id); keluar.push(nama) } continue }
            if (r.hasil === 'penuh' || !hasil.has(id)) hasil.set(id, r.hasil)
            baki ||= r.lagi
          } catch { hasil.set(id, 'luar') }
        }
        if (!baki && !lagi) break
      }
    } finally { jalan = undefined }
    return { hasil, keluar }
  })())
}

const RALAT: Record<number, string> = { 403: 'Phone ini tak boleh buat kalendar. Minta kod jemputan.', 404: 'Kod ini salah atau sudah tamat. Minta kod baru.', 409: 'Phone ini sudah ada 5 kalendar. Keluar dari satu dahulu.', 429: 'Terlalu banyak cubaan. Tunggu seminit, kemudian cuba lagi.', 503: 'Server sudah penuh. Beritahu orang yang jaga kalendar ini.' }
const PENUH = { ralat: 'Ruang phone penuh.' }
/** Buat kalendar baru (kod null), atau masuk dengan kod. kongsiSemua hanya mengambil acara peribadi. */
export async function sertai({ nama, kod, kalendar, kongsiSemua }: { nama: string; kod: string | null; kalendar?: string; kongsiSemua?: boolean }): Promise<{ ralat: string } | { id: number }> {
  let s: number, x: { id: number; nama: string }
  try {
    await kenal()
    // Simpanan phone hilang tetapi pasnya masih ada: sambung semula, jangan buat kalendar kedua
    if (!muatKalendar().length) {
      const ada = await senarai()
      if (ada.length && !simpanKalendar(ada.map((k) => kosong(k.id, k.nama)))) return PENUH
      if (ada.length && kod === null) return { id: ada[0].id }
    }
    ({ s, x } = await hantar<{ id: number; nama: string }>(0, kod === null ? 'baru' : 'masuk', { nama, kod, kalendar }))
  } catch { return { ralat: 'Tak dapat hubungi server. Semak internet dan cuba lagi.' } }
  if (s !== 200) return { ralat: RALAT[s] ?? 'Tak berjaya. Cuba lagi sekejap.' }
  if (muatKalendar().some((k) => k.id === x.id)) return { id: x.id }
  let belum: string[] = []
  if (kongsiSemua) {
    const a = muatAcara()
    belum = a.filter((y) => y.kal === undefined).map((y) => y.id)
    if (!simpanAcara(a.map((y) => (y.kal === undefined ? { ...y, kal: x.id } : y)))) return PENUH
  }
  return simpanKalendar([...muatKalendar(), kosong(x.id, x.nama, belum)]) ? { id: x.id } : PENUH
}
export async function urusAhli(kal: number, jalan: 'kod' | 'ahli', isi: unknown = {}): Promise<boolean> {
  try {
    const { s, x } = await hantar<Keadaan>(kal, jalan, isi)
    return s === 200 && ubahKalendar(kal, (k) => ({ ...k, ahli: x.ahli, kod: x.kod }))
  } catch { return false }
}
export async function keluar(kal: number): Promise<boolean> {
  try { const { s } = await hantar(kal, 'keluar'); if (s !== 200 && s !== 401) return false } catch { return false }
  lupakan(kal)
  return true
}

/** Gambar yang ditambah oleh ahli lain, diambil kali pertama ia dibuka dan disimpan untuk offline. */
export async function gambarKeluarga(id: string): Promise<Blob | undefined> {
  const kal = muatAcara().find((a) => a.gambar?.includes(id))?.kal
  if (kal === undefined) return
  const r = await fetch(API + 'gambar/' + id, { headers: { 'x-kalendar': String(kal) } })
  if (!r.ok) return
  const blob = await r.blob()
  void simpanGambar([{ id, blob }]).catch(() => {})
  return blob
}
export const bacaKod = (k: string) => `${k.slice(0, 4)}-${k.slice(4)}`
export const linkJemputan = (kod: string) => `${location.origin}/#kod=${kod}`
/** Kod dalam link atau QR jemputan app ini sahaja. */
export const kodPautan = (alamat: string): string | undefined => {
  try { const u = new URL(alamat.trim()); return u.origin === location.origin ? u.hash.match(/^#kod=([a-z0-9]{8})$/i)?.[1].toUpperCase() : undefined } catch { return undefined }
}
