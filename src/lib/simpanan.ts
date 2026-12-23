import type { Acara } from './acara'
import { sah } from './tarikh'

export type Tetapan = { islam: boolean; sekolah: boolean; perayaan: boolean; panjang: boolean; gaji: boolean; pencen: boolean; bola: boolean }
export const ASAL: Tetapan = { islam: true, sekolah: true, perayaan: true, panjang: true, gaji: false, pencen: false, bola: true }
const K = { tetapan: 'kalendarku.tetapan', acara: 'kalendarku.acara2', kalendar: 'kalendarku.kalendar', pilihan: 'kalendarku.pilihan' }
/** Simpanan versi sebelum ada beberapa kalendar. Hanya dibaca: ia salinan selamat kalau versi lama perlu dipasang semula. */
const LAMA = { acara: 'kalendarku.acara', keluarga: 'kalendarku.keluarga' }

const ambil = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') } catch { return null } }
/** false kalau phone tak benarkan simpan, supaya app boleh beritahu orang. */
const letak = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch { return false } }

export const muatTetapan = (): Tetapan => {
  const x = ambil(K.tetapan) as Partial<Tetapan> | null, t = { ...ASAL }
  if (x && typeof x === 'object') for (const k of Object.keys(ASAL) as (keyof Tetapan)[]) if (typeof x[k] === 'boolean') t[k] = x[k]
  return t
}
export const simpanTetapan = (t: Tetapan) => letak(K.tetapan, t)

const teksSemua = (x: unknown) => x === undefined || (Array.isArray(x) && x.every((s) => typeof s === 'string'))
export const acaraSah = (a: Acara) => !!a && typeof a.id === 'string' && typeof a.nama === 'string' && sah(a.mula) && sah(a.tamat) && ['masa', 'tempat', 'nota'].every((k) => typeof a[k as keyof Acara] === 'string') && ['', 'bulan', 'tahun'].includes(a.ulang) && teksSemua(a.gambar) && (a.kal === undefined || Number.isInteger(a.kal)) && ['undefined', 'string'].includes(typeof a.oleh) && teksSemua(a.siapa)
/** warna = nombor tetap yang diberi server semasa ahli masuk. */
export type Ahli = { id: number; nama: string; admin: boolean; saya: boolean; warna?: number }
/** Satu keahlian phone ini. sejak = perubahan terakhir yang sudah diterima; belum = id acara yang belum dihantar. */
export type Kalendar = { id: number; nama: string; sejak: number; belum: string[]; ahli: Ahli[]; kod: { kod: string; tamat: number } | null }

const senarai = (k: string) => { const x = ambil(k); return Array.isArray(x) ? x : null }
const keahlian = (x: Partial<Kalendar> | null) => !!x && typeof x === 'object' && Number.isInteger(x.sejak) && Array.isArray(x.belum) && Array.isArray(x.ahli)
/** Keahlian versi lama tak menyimpan id. Ia dapat id 0 dahulu, dan server memberi id sebenar kemudian (lihat kenal() dalam keluarga.ts). */
const kalendarLama = (): Kalendar[] => { const x = ambil(LAMA.keluarga) as Kalendar | null; return keahlian(x) ? [{ ...x!, id: 0, nama: 'Keluarga' }] : [] }
const acaraLama = (): Acara[] => {
  const ada = kalendarLama().length > 0
  return (senarai(LAMA.acara) ?? []).filter((a) => !!a && typeof a === 'object').map(({ kongsi, ...a }) => (kongsi && ada ? { ...a, kal: 0 } : a))
}
/** Pindah sekali sahaja. Kalau phone tak benarkan simpan, data lama dibaca terus setiap kali. */
const atauLama = (k: string, lama: () => unknown[]) => { const x = senarai(k); if (x) return x; const l = lama(); if (l.length) letak(k, l); return l }

export const muatAcara = (): Acara[] => (atauLama(K.acara, acaraLama) as Acara[]).filter(acaraSah)
export const simpanAcara = (a: Acara[]) => letak(K.acara, a)
export const muatKalendar = (): Kalendar[] => (atauLama(K.kalendar, kalendarLama) as Kalendar[]).filter((k) => keahlian(k) && Number.isInteger(k.id) && typeof k.nama === 'string')
export const simpanKalendar = (k: Kalendar[]) => letak(K.kalendar, k)
/** Kalendar yang terakhir dibuka; null = Semua. */
export const muatPilihan = (): number | null => { const x = ambil(K.pilihan); return Number.isInteger(x) ? x as number : null }
export const simpanPilihan = (id: number | null) => letak(K.pilihan, id)
