// Apa yang keluar pada satu hari dan dalam senarai bawah kalendar, ikut Tetapan.
import { acaraPada, bacaMasa, type Acara } from './acara'
import { cutiPada, sekolahPada, type Data, type Negeri } from './cuti'
import type { Tetapan } from './simpanan'
import { HARI, haribulan, hariDalamBulan, hariKe, pendek, tempoh, ym, type Tarikh } from './tarikh'

export type Jenis = 'cuti' | 'acara' | 'lain' | 'sekolah' | 'panjang'
export type Butir = { jenis: Jenis; label: string; nama: string; nota: string; warna?: string; acara?: Acara; negeri?: Negeri }
export type Baris = { jenis: Jenis; hari: Tarikh; teks: string; nama: string; nota: string; warna?: string; gambar?: string; negeri?: Negeri }
export type Sumber = { data: Data; acara: Acara[]; tetapan: Tetapan }

const TERTAKLUK = 'tertakluk perubahan'
/** Nama tempat sahaja; alamat penuh ada dalam butiran. */
const singkat = (tempat: string) => tempat.split(',')[0]
const gabung = (...x: (string | undefined | false)[]) => x.filter(Boolean).join(', ')

export function butirHari(d: Tarikh, { data, acara, tetapan: t }: Sumber): Butir[] {
  const b: Butir[] = cutiPada(d, data).map((c) => ({ jenis: 'cuti', label: 'Cuti', nama: c.nama, nota: c.belumTetap ? `Cuti umum (${TERTAKLUK})` : 'Cuti umum', negeri: c.negeri }))
  for (const a of acaraPada(d, acara)) b.push({ jenis: 'acara', label: 'Acara', nama: a.nama, nota: gabung(bacaMasa(a.masa), singkat(a.tempat)), warna: a.warna, acara: a })
  if (t.perayaan) for (const p of data.perayaan) if (p.tarikh === d) b.push({ jenis: 'lain', label: 'Perayaan', nama: p.nama, nota: p.nota ?? '', negeri: p.negeri })
  if (t.gaji && data.gaji.includes(d)) b.push({ jenis: 'lain', label: 'Gaji', nama: 'Hari gaji kerajaan', nota: '' })
  if (t.pencen && data.pencen.includes(d)) b.push({ jenis: 'lain', label: 'Pencen', nama: 'Hari pencen kerajaan', nota: '' })
  const s = t.sekolah && sekolahPada(d, data)
  if (s) b.push({ jenis: 'sekolah', label: 'Sekolah', nama: s.nama, nota: tempoh(s.mula, s.tamat) })
  return b
}

export function senaraiBulan(bulan: string, { data, acara, tetapan: t }: Sumber): Baris[] {
  const hari = hariDalamBulan(bulan), awal = hari[0], akhir = hari[hari.length - 1], b: Baris[] = []
  const ini = (d: Tarikh) => ym(d) === bulan
  const satu = (jenis: Jenis, d: Tarikh, nama: string, nota?: string | false, lain?: Pick<Baris, 'warna' | 'gambar' | 'negeri'>) =>
    b.push({ jenis, hari: d, teks: String(haribulan(d)), nama, nota: gabung(HARI[hariKe(d)], nota), ...lain })
  // Tempoh yang melepasi hujung bulan dipotong pada bulan ini, tetapi nota menunjukkan tempoh penuh
  const julat = (jenis: Jenis, a: Tarikh, z: Tarikh, nama: string, nota: string, warna?: string, gambar?: string) => {
    if (a > akhir || z < awal) return
    const m = a < awal ? awal : a, n = z > akhir ? akhir : z
    b.push({ jenis, hari: m, teks: m === n ? String(haribulan(m)) : `${haribulan(m)}–${haribulan(n)}`, nama, nota, warna, gambar })
  }
  for (const c of data.cuti) if (ini(c.tarikh)) satu('cuti', c.tarikh, c.nama, c.belumTetap && TERTAKLUK, { negeri: c.negeri })
  for (const a of acara) {
    if (!a.ulang && a.mula !== a.tamat) julat('acara', a.mula, a.tamat, a.nama, tempoh(a.mula, a.tamat), a.warna, a.gambar?.[0])
    else for (const d of hari) if (acaraPada(d, [a]).length) satu('acara', d, a.nama, gabung(bacaMasa(a.masa), singkat(a.tempat)), { warna: a.warna, gambar: a.gambar?.[0] })
  }
  if (t.perayaan) for (const p of data.perayaan) if (ini(p.tarikh)) satu('lain', p.tarikh, p.nama, p.nota, { negeri: p.negeri })
  if (t.gaji) for (const d of data.gaji) if (ini(d)) satu('lain', d, 'Hari gaji kerajaan')
  if (t.pencen) for (const d of data.pencen) if (ini(d)) satu('lain', d, 'Hari pencen kerajaan')
  if (t.panjang) for (const p of data.panjang) julat('panjang', p.mula, p.tamat, `Cuti panjang ${p.hari} hari`, p.ambil ? `Kalau ambil cuti ${HARI[hariKe(p.ambil)]}, ${pendek(p.ambil)}` : `${HARI[hariKe(p.mula)]} hingga ${HARI[hariKe(p.tamat)]}`)
  if (t.sekolah) for (const s of data.sekolah) julat('sekolah', s.mula, s.tamat, s.nama, tempoh(s.mula, s.tamat))
  return b.sort((x, y) => x.hari.localeCompare(y.hari))
}

/** Kedudukan macam kalendar kuda: hari ke bawah, minggu ke kanan. Minggu keenam mengisi petak kosong lajur pertama. */
export const petak = (d: Tarikh) => {
  const i = hariKe(ym(d) + '-01') + haribulan(d) - 1
  return { baris: i % 7, lajur: Math.floor(i / 7) % 5 }
}

/** Hujung atas dan bawah jalur cuti sekolah pada hari itu; null kalau bukan cuti sekolah. */
export const jalur = (d: Tarikh, data: Data) => {
  if (!sekolahPada(d, data)) return null
  const hari = hariDalamBulan(ym(d)), n = haribulan(d), { baris } = petak(d)
  return { atas: baris === 0 || n === 1 || !sekolahPada(hari[n - 2], data), bawah: baris === 6 || n === hari.length || !sekolahPada(hari[n], data) }
}
