import type { AwalBulan } from './islam'
import { beza, hariKe, sah, tambahHari, type Tarikh } from './tarikh'

/** Negeri yang ada bendera. "malaysia" untuk hari kebangsaan dan keputeraan Agong. */
export const NEGERI = ['malaysia', 'johor', 'kedah', 'kelantan', 'melaka', 'sembilan', 'pahang', 'pinang', 'perak', 'perlis', 'sabah', 'sarawak', 'selangor', 'terengganu'] as const
export type Negeri = (typeof NEGERI)[number]
export type Cuti = { tarikh: Tarikh; nama: string; belumTetap?: boolean; negeri?: Negeri }
export type CutiSekolah = { mula: Tarikh; tamat: Tarikh; nama: string }
export type Perayaan = { tarikh: Tarikh; nama: string; nota?: string; negeri?: Negeri }
export type DataTahun = { tahun: number; disemak: Tarikh; sumber: string[]; cuti: Cuti[]; sekolah: CutiSekolah[]; perayaan: Perayaan[]; gaji: Tarikh[]; pencen: Tarikh[]; awalBulanIslam: AwalBulan[] }
export type CutiPanjang = { mula: Tarikh; tamat: Tarikh; hari: number; ambil: Tarikh | null; nama: string }

/** Semak fail data cuti. Dijalankan dalam ujian, supaya data salah tak masuk app. */
export function baca(x: unknown): DataTahun {
  const d = x as DataTahun
  const gagal = (m: string): never => { throw new Error('Data cuti tak sah: ' + m) }
  if (!d || typeof d !== 'object' || !Number.isInteger(d.tahun)) gagal('tahun')
  for (const k of ['cuti', 'sekolah', 'perayaan', 'gaji', 'pencen', 'awalBulanIslam'] as const) if (!Array.isArray(d[k])) gagal(k)
  const cek = (t: unknown) => { if (!sah(t) || +t.slice(0, 4) !== d.tahun) gagal(String(t)) }
  for (const c of [...d.cuti, ...d.perayaan]) { cek(c?.tarikh); if (typeof c.nama !== 'string' || !c.nama) gagal('nama'); if (c.negeri !== undefined && !NEGERI.includes(c.negeri)) gagal('negeri') }
  for (const s of d.sekolah) { cek(s?.mula); cek(s.tamat); if (s.tamat < s.mula || !s.nama) gagal('sekolah') }
  for (const t of [...d.gaji, ...d.pencen]) cek(t)
  for (const a of d.awalBulanIslam) cek(a?.mula)
  if (new Set(d.cuti.map((c) => c.tarikh + c.nama)).size !== d.cuti.length) gagal('cuti berganda')
  return d
}

export type Data = { tahun: Set<number>; cuti: Cuti[]; sekolah: CutiSekolah[]; perayaan: Perayaan[]; gaji: Tarikh[]; pencen: Tarikh[]; islam: AwalBulan[]; panjang: CutiPanjang[] }
export const gabung = (fail: DataTahun[]): Data => {
  const f = [...fail].sort((a, b) => a.tahun - b.tahun), cuti = f.flatMap((x) => x.cuti)
  return { tahun: new Set(f.map((x) => x.tahun)), cuti, sekolah: f.flatMap((x) => x.sekolah), perayaan: f.flatMap((x) => x.perayaan), gaji: f.flatMap((x) => x.gaji), pencen: f.flatMap((x) => x.pencen), islam: f.flatMap((x) => x.awalBulanIslam), panjang: kiraPanjang(cuti) }
}

export const cutiPada = (d: Tarikh, x: Data) => x.cuti.filter((c) => c.tarikh === d)
export const sekolahPada = (d: Tarikh, x: Data) => x.sekolah.find((s) => s.mula <= d && d <= s.tamat)
export const cutiSeterusnya = (d: Tarikh, x: Data) => x.cuti.find((c) => c.tarikh >= d)

/** 3 hari berturut atau lebih, termasuk kalau ambil satu hari cuti di antara dua cuti. */
export function kiraPanjang(cuti: Cuti[]): CutiPanjang[] {
  if (!cuti.length) return []
  const umum = new Map(cuti.map((c) => [c.tarikh, c.nama])), rehat = (d: Tarikh) => umum.has(d) || [0, 6].includes(hariKe(d))
  const hujung = (d: Tarikh, k: number) => { while (rehat(tambahHari(d, k))) d = tambahHari(d, k); return d }
  const hasil: CutiPanjang[] = []
  const masuk = (mula: Tarikh, tamat: Tarikh, ambil: Tarikh | null) => {
    const c = cuti.find((x) => mula <= x.tarikh && x.tarikh <= tamat)
    if (c && beza(mula, tamat) >= 2) hasil.push({ mula, tamat, hari: beza(mula, tamat) + 1, ambil, nama: c.nama })
  }
  for (let d = tambahHari(cuti[0].tarikh, -4); d <= tambahHari(cuti[cuti.length - 1].tarikh, 4); d = tambahHari(d, 1)) {
    const kiri = rehat(tambahHari(d, -1)), kanan = rehat(tambahHari(d, 1))
    if (rehat(d)) { if (!kiri) masuk(d, hujung(d, 1), null) }
    else if (kiri && kanan) masuk(hujung(d, -1), hujung(d, 1), d)
  }
  return hasil
}
