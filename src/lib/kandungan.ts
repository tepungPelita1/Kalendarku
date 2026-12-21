// Apa yang keluar pada satu hari dan dalam senarai bawah kalendar, ikut Tetapan.
import { acaraPada, bacaMasa, type Acara } from './acara'
import { cutiPada, sekolahPada, type Data, type Negeri } from './cuti'
import { bulanKhas } from './islam'
import type { Ahli, Tetapan } from './simpanan'
import { HARI, haribulan, hariDalamBulan, hariKe, pendek, tempoh, ym, type Tarikh } from './tarikh'

export type Jenis = 'cuti' | 'acara' | 'lain' | 'sekolah' | 'panjang' | 'ramadan' | 'syawal'
export type Butir = { jenis: Jenis; label: string; nama: string; nota: string; warna?: string; acara?: Acara; negeri?: Negeri; pemilik?: string }
export type Baris = { jenis: Jenis; hari: Tarikh; teks: string; nama: string; nota: string; warna?: string; gambar?: string; negeri?: Negeri; pemilik?: string }
export type Sumber = { data: Data; acara: Acara[]; tetapan: Tetapan; ahli?: Ahli[] }

const TERTAKLUK = 'tertakluk perubahan'
/** Nama tempat sahaja; alamat penuh ada dalam butiran. */
const singkat = (tempat: string) => tempat.split(',')[0]
const gabung = (...x: (string | undefined | false)[]) => x.filter(Boolean).join(', ')

/** Siapa yang menambah acara yang dikongsi. Tiada nama bermakna ia baru dibuat di phone ini dan belum dihantar. */
export const pemilik = (a: Acara, ahli?: Ahli[]) => {
  if (!a.kongsi || !ahli) return
  const saya = ahli.find((x) => x.saya)?.nama
  // Kalau dua ahli guna nama yang sama, sebut nama itu; app tak tahu yang mana satu
  return !a.oleh || (a.oleh === saya && ahli.filter((x) => x.nama === saya).length === 1) ? 'anda' : a.oleh
}

export function butirHari(d: Tarikh, { data, acara, tetapan: t, ahli }: Sumber): Butir[] {
  const b: Butir[] = cutiPada(d, data).map((c) => ({ jenis: 'cuti', label: 'Cuti', nama: c.nama, nota: c.belumTetap ? `Cuti umum (${TERTAKLUK})` : 'Cuti umum', negeri: c.negeri }))
  for (const a of acaraPada(d, acara)) b.push({ jenis: 'acara', label: 'Acara', nama: a.nama, nota: gabung(bacaMasa(a.masa), singkat(a.tempat)), warna: a.warna, acara: a, pemilik: pemilik(a, ahli) })
  if (t.perayaan) for (const p of data.perayaan) if (p.tarikh === d) b.push({ jenis: 'lain', label: 'Perayaan', nama: p.nama, nota: p.nota ?? '', negeri: p.negeri })
  if (t.gaji && data.gaji.includes(d)) b.push({ jenis: 'lain', label: 'Gaji', nama: 'Hari gaji kerajaan', nota: '' })
  if (t.pencen && data.pencen.includes(d)) b.push({ jenis: 'lain', label: 'Pencen', nama: 'Hari pencen kerajaan', nota: '' })
  const s = t.sekolah && sekolahPada(d, data)
  if (s) b.push({ jenis: 'sekolah', label: 'Sekolah', nama: s.nama, nota: tempoh(s.mula, s.tamat) })
  return b
}

export function senaraiBulan(bulan: string, { data, acara, tetapan: t, ahli }: Sumber): Baris[] {
  const hari = hariDalamBulan(bulan), awal = hari[0], akhir = hari[hari.length - 1], b: Baris[] = []
  const ini = (d: Tarikh) => ym(d) === bulan
  const satu = (jenis: Jenis, d: Tarikh, nama: string, nota?: string | false, lain?: Pick<Baris, 'warna' | 'gambar' | 'negeri' | 'pemilik'>) =>
    b.push({ jenis, hari: d, teks: String(haribulan(d)), nama, nota: gabung(HARI[hariKe(d)], nota), ...lain })
  // Tempoh yang melepasi hujung bulan dipotong pada bulan ini, tetapi nota menunjukkan tempoh penuh
  const julat = (jenis: Jenis, a: Tarikh, z: Tarikh, nama: string, nota: string, lain?: Pick<Baris, 'warna' | 'gambar' | 'pemilik'>) => {
    if (a > akhir || z < awal) return
    const m = a < awal ? awal : a, n = z > akhir ? akhir : z
    b.push({ jenis, hari: m, teks: m === n ? String(haribulan(m)) : `${haribulan(m)}–${haribulan(n)}`, nama, nota, ...lain })
  }
  for (const c of data.cuti) if (ini(c.tarikh)) satu('cuti', c.tarikh, c.nama, c.belumTetap && TERTAKLUK, { negeri: c.negeri })
  for (const a of acara) {
    const lain = { warna: a.warna, gambar: a.gambar?.[0], pemilik: pemilik(a, ahli) }
    if (!a.ulang && a.mula !== a.tamat) julat('acara', a.mula, a.tamat, a.nama, tempoh(a.mula, a.tamat), lain)
    else for (const d of hari) if (acaraPada(d, [a]).length) satu('acara', d, a.nama, gabung(bacaMasa(a.masa), singkat(a.tempat)), lain)
  }
  if (t.perayaan) for (const p of data.perayaan) if (ini(p.tarikh)) satu('lain', p.tarikh, p.nama, p.nota, { negeri: p.negeri })
  if (t.gaji) for (const d of data.gaji) if (ini(d)) satu('lain', d, 'Hari gaji kerajaan')
  if (t.pencen) for (const d of data.pencen) if (ini(d)) satu('lain', d, 'Hari pencen kerajaan')
  if (t.panjang) for (const p of data.panjang) julat('panjang', p.mula, p.tamat, `Cuti panjang ${p.hari} hari`, p.ambil ? `Kalau ambil cuti ${HARI[hariKe(p.ambil)]}, ${pendek(p.ambil)}` : `${HARI[hariKe(p.mula)]} hingga ${HARI[hariKe(p.tamat)]}`)
  if (t.sekolah) for (const s of data.sekolah) julat('sekolah', s.mula, s.tamat, s.nama, tempoh(s.mula, s.tamat))
  if (t.islam) for (const k of bulanKhas(hari, data.islam)) julat(k.kelas, k.mula, k.tamat, k.nama, gabung(tempoh(k.mula, k.tamat), TERTAKLUK))
  return b.sort((x, y) => x.hari.localeCompare(y.hari))
}

/** Kedudukan macam kalendar kuda: hari ke bawah, minggu ke kanan. Minggu keenam mengisi petak kosong lajur pertama. */
export const petak = (d: Tarikh) => {
  const i = hariKe(ym(d) + '-01') + haribulan(d) - 1
  return { baris: i % 7, lajur: Math.floor(i / 7) % 5 }
}

/** Petak berwarna untuk Ramadan dan Syawal. `sudut` ialah bucu yang tiada jiran, supaya kawasannya nampak bersambung. */
export const kawasan = (bulan: string, { data, tetapan: t }: Pick<Sumber, 'data' | 'tetapan'>, letak: (d: Tarikh) => { baris: number; lajur: number } = petak) => {
  if (!t.islam) return []
  const hari = hariDalamBulan(bulan)
  const p = bulanKhas(hari, data.islam).flatMap(({ kelas, mula, tamat }) => hari.filter((d) => d >= mula && d <= tamat).map((d) => ({ d, kelas, ...letak(d) })))
  const ada = new Set(p.map((x) => x.baris + ',' + x.lajur))
  return p.map((x) => {
    const j = (b: number, l: number) => ada.has(x.baris + b + ',' + (x.lajur + l)), atas = j(-1, 0), bawah = j(1, 0), kiri = j(0, -1), kanan = j(0, 1)
    return { ...x, sudut: [!atas && !kiri && 'ki-a', !atas && !kanan && 'ka-a', !bawah && !kiri && 'ki-b', !bawah && !kanan && 'ka-b'].filter(Boolean).join(' ') }
  })
}

/** Hujung atas dan bawah jalur cuti sekolah pada hari itu; null kalau bukan cuti sekolah. */
export const jalur = (d: Tarikh, data: Data) => {
  if (!sekolahPada(d, data)) return null
  const hari = hariDalamBulan(ym(d)), n = haribulan(d), { baris } = petak(d)
  return { atas: baris === 0 || n === 1 || !sekolahPada(hari[n - 2], data), bawah: baris === 6 || n === hari.length || !sekolahPada(hari[n], data) }
}
