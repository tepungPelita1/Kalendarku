import type { Acara } from './acara'
import { sah } from './tarikh'

export type Tetapan = { islam: boolean; sekolah: boolean; perayaan: boolean; panjang: boolean; gaji: boolean; pencen: boolean; besar: boolean }
export const ASAL: Tetapan = { islam: true, sekolah: true, perayaan: true, panjang: true, gaji: false, pencen: false, besar: false }
const K = { tetapan: 'kalendarku.tetapan', acara: 'kalendarku.acara' }

const ambil = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') } catch { return null } }
/** false kalau phone tak benarkan simpan, supaya app boleh beritahu orang. */
const letak = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch { return false } }

export const muatTetapan = (): Tetapan => {
  const x = ambil(K.tetapan) as Partial<Tetapan> | null, t = { ...ASAL }
  if (x && typeof x === 'object') for (const k of Object.keys(ASAL) as (keyof Tetapan)[]) if (typeof x[k] === 'boolean') t[k] = x[k]
  return t
}
export const simpanTetapan = (t: Tetapan) => letak(K.tetapan, t)

const acaraSah = (a: Acara) => !!a && typeof a.id === 'string' && typeof a.nama === 'string' && sah(a.mula) && sah(a.tamat) && ['masa', 'tempat', 'nota', 'warna'].every((k) => typeof a[k as keyof Acara] === 'string') && ['', 'bulan', 'tahun'].includes(a.ulang) && (a.gambar === undefined || (Array.isArray(a.gambar) && a.gambar.every((g) => typeof g === 'string')))
export const muatAcara = (): Acara[] => { const x = ambil(K.acara); return Array.isArray(x) ? x.filter(acaraSah) : [] }
export const simpanAcara = (a: Acara[]) => letak(K.acara, a)
