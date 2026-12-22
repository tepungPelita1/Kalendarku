// Kongsi acara dengan keluarga. Phone sentiasa simpan salinan penuh; perubahan dihantar bila ada internet.
import type { Acara } from './acara'
import { ambilGambar, simpanGambar } from './gambar'
import { acaraSah, muatAcara, muatKeluarga, simpanAcara, simpanKeluarga, type Keluarga } from './simpanan'

const API = '/api/keluarga/'
/** ok; luar = tak sampai ke server; keluar = phone ini bukan ahli lagi; penuh = server tak terima sebahagian. */
export type Hasil = 'ok' | 'luar' | 'keluar' | 'penuh'
type Jawapan = Pick<Keluarga, 'ahli' | 'kod'> & { seq: number; acara: { id: string; acara: Acara | null; oleh: string }[]; tiada: string[]; penuh: boolean }

const hantar = async <T,>(jalan: string, isi: unknown = {}): Promise<{ s: number; x: T }> => {
  const r = await fetch(API + jalan, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(isi), signal: AbortSignal.timeout(20_000) })
  return { s: r.status, x: await r.json() }
}

/** Id acara kongsi yang berbeza antara dua senarai: ditambah, diubah atau dipadam. */
export const beza = (lama: Acara[], baru: Acara[]) => {
  const peta = (s: Acara[]) => new Map(s.filter((a) => a.kongsi).map((a) => [a.id, JSON.stringify(a)])), l = peta(lama), b = peta(baru)
  return [...new Set([...l.keys(), ...b.keys()])].filter((id) => l.get(id) !== b.get(id))
}
export const tandaBelum = (id: string[]) => { const k = muatKeluarga(); if (k && id.length) simpanKeluarga({ ...k, belum: [...new Set([...k.belum, ...id])] }) }

/** Gabung perubahan dari server. Acara yang masih menunggu dihantar tak ditimpa. */
export function gabungAcara(sini: Acara[], server: Jawapan['acara'], belum: Set<string>): Acara[] {
  const h = new Map(sini.map((a) => [a.id, a]))
  for (const { id, acara, oleh } of server) {
    if (belum.has(id)) continue
    if (!acara) { if (h.get(id)?.kongsi) h.delete(id) }
    else { const a = { ...acara, id, kongsi: true as const, oleh }; if (acaraSah(a)) h.set(id, a) }
  }
  return [...h.values()]
}

/** Berhenti berkongsi. Acara kekal dalam phone ini sebagai acara biasa. */
export const lupakan = () => { simpanAcara(muatAcara().map(({ kongsi: _, oleh: __, siapa: ___, ...a }) => a)); simpanKeluarga(null) }

async function sekali(): Promise<{ hasil: Hasil; lagi: boolean }> {
  const k = muatKeluarga(), sini = new Map(muatAcara().map((a) => [a.id, a]))
  if (!k) return { hasil: 'ok', lagi: false }
  const id = k.belum.slice(0, 100), hantarAcara = (a?: Acara) => (a?.kongsi ? a : null), dulu = new Map(id.map((i) => [i, JSON.stringify(sini.get(i))]))
  const { s, x } = await hantar<Jawapan>('segerak', { sejak: k.sejak, ubah: id.map((i) => ({ id: i, acara: hantarAcara(sini.get(i)) })) })
  if (s === 401) { if (muatKeluarga()) lupakan(); return { hasil: 'keluar', lagi: false } }
  if (s !== 200) throw new Error(String(s))
  let penuh = x.penuh
  for (const g of x.tiada) {
    const b = await ambilGambar(g).catch(() => undefined)
    if (!b) continue
    const r = await fetch(API + 'gambar/' + g, { method: 'PUT', headers: { 'content-type': 'image/jpeg' }, body: b, signal: AbortSignal.timeout(60_000) })
    if (r.status === 507 || r.status === 413) penuh = true
    else if (r.status === 429 || r.status >= 500) throw new Error(String(r.status))
  }
  // Orang mungkin mengubah acara semasa kita menunggu, jadi baca semula sebelum menulis
  const kini = muatKeluarga(), acara = muatAcara()
  if (!kini) return { hasil: 'ok', lagi: false }
  const peta = new Map(acara.map((a) => [a.id, a])), siap = new Set(id.filter((i) => JSON.stringify(peta.get(i)) === dulu.get(i)))
  const belum = kini.belum.filter((i) => !siap.has(i)), baru = gabungAcara(acara, x.acara, new Set(belum))
  if (JSON.stringify(baru) !== JSON.stringify(acara) && !simpanAcara(baru)) throw new Error('simpan')
  simpanKeluarga({ sejak: x.seq, belum, ahli: x.ahli, kod: x.kod })
  return { hasil: penuh ? 'penuh' : 'ok', lagi: belum.length > 0 }
}

let jalan: Promise<Hasil> | undefined, lagi = false
/** Satu sahaja pada satu masa. Panggilan semasa ia berjalan membuatnya diulang sekali lagi. */
export const segerak = (): Promise<Hasil> => {
  if (jalan) { lagi = true; return jalan }
  return (jalan = (async () => {
    let h: Hasil = 'ok'
    try {
      for (let i = 0; i < 50; i++) { lagi = false; const r = await sekali(); if (r.hasil !== 'ok') h = r.hasil; if (!r.lagi && !lagi) break }
      return h
    } catch { return 'luar' as const } finally { jalan = undefined }
  })())
}

const RALAT: Record<number, string> = { 404: 'Kod ini salah atau sudah tamat. Minta kod baru.', 429: 'Terlalu banyak cubaan. Tunggu seminit, kemudian cuba lagi.', 503: 'Server sudah penuh. Beritahu orang yang jaga kalendar ini.' }
/** Cipta keluarga baru, atau masuk dengan kod. Pulangkan ralat untuk ditunjuk, atau '' kalau berjaya. */
export async function sertai(nama: string, kod: string | null, kongsiSemua: boolean): Promise<string> {
  let s: number
  try { ({ s } = await hantar(kod === null ? 'baru' : 'masuk', { nama, kod })) } catch { return 'Tak dapat hubungi server. Semak internet dan cuba lagi.' }
  // 409: phone ini masih ahli, tetapi simpanannya hilang. Sambung semula sahaja.
  if (s !== 200 && s !== 409) return RALAT[s] ?? 'Tak berjaya. Cuba lagi sekejap.'
  let belum: string[] = []
  if (kongsiSemua) {
    const a = muatAcara().map((x) => ({ ...x, kongsi: true as const }))
    if (!simpanAcara(a)) return 'Ruang phone penuh.'
    belum = a.map((x) => x.id)
  }
  return simpanKeluarga({ sejak: 0, belum, ahli: [], kod: null }) ? '' : 'Ruang phone penuh.'
}
export async function urusAhli(jalan: 'kod' | 'ahli', isi: unknown = {}): Promise<boolean> {
  try {
    const { s, x } = await hantar<Pick<Keluarga, 'ahli' | 'kod'>>(jalan, isi), k = muatKeluarga()
    if (s !== 200 || !k) return false
    return simpanKeluarga({ ...k, ahli: x.ahli, kod: x.kod })
  } catch { return false }
}
export async function keluar(): Promise<boolean> {
  try { const { s } = await hantar('keluar'); if (s !== 200 && s !== 401) return false } catch { return false }
  lupakan()
  return true
}

/** Gambar yang ditambah oleh ahli lain, diambil kali pertama ia dibuka dan disimpan untuk offline. */
export async function gambarKeluarga(id: string): Promise<Blob | undefined> {
  if (!muatKeluarga()) return
  const r = await fetch(API + 'gambar/' + id)
  if (!r.ok) return
  const blob = await r.blob()
  void simpanGambar([{ id, blob }]).catch(() => {})
  return blob
}
export const bacaKod = (k: string) => `${k.slice(0, 4)}-${k.slice(4)}`
export const linkJemputan = (kod: string) => `${location.origin}/#kod=${kod}`
