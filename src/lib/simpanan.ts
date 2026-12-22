import type { Acara } from './acara'
import { sah } from './tarikh'

export type Tetapan = { islam: boolean; sekolah: boolean; perayaan: boolean; panjang: boolean; gaji: boolean; pencen: boolean }
export const ASAL: Tetapan = { islam: true, sekolah: true, perayaan: true, panjang: true, gaji: false, pencen: false }
const K = { tetapan: 'kalendarku.tetapan', acara: 'kalendarku.acara', keluarga: 'kalendarku.keluarga' }

const ambil = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') } catch { return null } }
/** false kalau phone tak benarkan simpan, supaya app boleh beritahu orang. */
const letak = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch { return false } }

export const muatTetapan = (): Tetapan => {
  const x = ambil(K.tetapan) as Partial<Tetapan> | null, t = { ...ASAL }
  if (x && typeof x === 'object') for (const k of Object.keys(ASAL) as (keyof Tetapan)[]) if (typeof x[k] === 'boolean') t[k] = x[k]
  return t
}
export const simpanTetapan = (t: Tetapan) => letak(K.tetapan, t)

export const acaraSah = (a: Acara) => !!a && typeof a.id === 'string' && typeof a.nama === 'string' && sah(a.mula) && sah(a.tamat) && ['masa', 'tempat', 'nota'].every((k) => typeof a[k as keyof Acara] === 'string') && ['', 'bulan', 'tahun'].includes(a.ulang) && (a.gambar === undefined || (Array.isArray(a.gambar) && a.gambar.every((g) => typeof g === 'string'))) && [undefined, true].includes(a.kongsi) && ['undefined', 'string'].includes(typeof a.oleh) && (a.siapa === undefined || (Array.isArray(a.siapa) && a.siapa.every((s) => typeof s === 'string')))
export const muatAcara = (): Acara[] => { const x = ambil(K.acara); return Array.isArray(x) ? x.filter(acaraSah) : [] }
export const simpanAcara = (a: Acara[]) => letak(K.acara, a)

/** warna = nombor tetap yang diberi server semasa ahli masuk. */
export type Ahli = { id: number; nama: string; admin: boolean; saya: boolean; warna?: number }
/** Keahlian phone ini. sejak = perubahan terakhir yang sudah diterima; belum = id acara yang belum dihantar. */
export type Keluarga = { sejak: number; belum: string[]; ahli: Ahli[]; kod: { kod: string; tamat: number } | null }
export const muatKeluarga = (): Keluarga | null => { const x = ambil(K.keluarga) as Keluarga | null; return x && typeof x === 'object' && Number.isInteger(x.sejak) && Array.isArray(x.belum) && Array.isArray(x.ahli) ? x : null }
export const simpanKeluarga = (k: Keluarga | null) => letak(K.keluarga, k)
