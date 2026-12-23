// Apa yang keluar pada satu hari dan dalam senarai bawah kalendar, ikut Tetapan.
import { acaraPada, bacaMasa, jatuh, type Acara } from './acara'
import { peserta, warnaAcara } from './ahli'
import { PASUKAN, type Bola } from './bola'
import { cutiPada, sekolahPada, type Data, type Negeri } from './cuti'
import { bulanKhas } from './islam'
import type { Kalendar, Tetapan } from './simpanan'
import { barisHari, duaHari, HARI, haribulan, hariDalamBulan, hariKe, pendek, tempoh, ym, type Tarikh } from './tarikh'

export type Jenis = 'cuti' | 'acara' | 'lain' | 'sekolah' | 'panjang' | 'ramadan' | 'syawal' | 'bola'
export type Butir = { jenis: Jenis; label: string; nama: string; nota: string; warna?: string[]; acara?: Acara; negeri?: Negeri; siapa?: string[]; bola?: Bola }
export type Baris = { jenis: Jenis; hari: Tarikh; teks: string; nama: string; nota: string; warna?: string[]; gambar?: string; negeri?: Negeri; siapa?: string[]; acara?: Acara; bola?: Bola }
export type Sumber = { data: Data; acara: Acara[]; tetapan: Tetapan; kals?: Kalendar[]; bola?: Bola[] }

const TERTAKLUK = 'tertakluk perubahan'
/** Nama tempat sahaja; alamat penuh ada dalam butiran. */
const singkat = (tempat: string) => tempat.split(',')[0]
const gabung = (...x: (string | undefined | false)[]) => x.filter(Boolean).join(', ')

const masaBola = (b: Bola) => bacaMasa(b.masa) || 'masa belum disahkan'

export function butirHari(d: Tarikh, { data, acara, tetapan: t, kals, bola = [] }: Sumber): Butir[] {
  const b: Butir[] = cutiPada(d, data).map((c) => ({ jenis: 'cuti', label: 'Cuti', nama: c.nama, nota: c.belumTetap ? `Cuti umum (${TERTAKLUK})` : 'Cuti umum', negeri: c.negeri }))
  for (const a of acaraPada(d, acara)) b.push({ jenis: 'acara', label: 'Acara', nama: a.nama, nota: gabung(bacaMasa(a.masa), singkat(a.tempat)), warna: warnaAcara(a, kals), acara: a, siapa: peserta(a, kals) })
  if (t.bola) for (const p of bola) if (p.tarikh === d) b.push({ jenis: 'bola', label: 'Bola', nama: PASUKAN.nama + ' vs ' + p.lawan, nota: gabung(masaBola(p), p.piala), bola: p })
  if (t.perayaan) for (const p of data.perayaan) if (p.tarikh === d) b.push({ jenis: 'lain', label: 'Perayaan', nama: p.nama, nota: p.nota ?? '', negeri: p.negeri })
  if (t.gaji && data.gaji.includes(d)) b.push({ jenis: 'lain', label: 'Gaji', nama: 'Hari gaji kerajaan', nota: '' })
  if (t.pencen && data.pencen.includes(d)) b.push({ jenis: 'lain', label: 'Pencen', nama: 'Hari pencen kerajaan', nota: '' })
  const s = t.sekolah && sekolahPada(d, data)
  if (s) b.push({ jenis: 'sekolah', label: 'Sekolah', nama: s.nama, nota: tempoh(s.mula, s.tamat) })
  return b
}

export function senaraiBulan(bulan: string, { data, acara, tetapan: t, kals, bola = [] }: Sumber): Baris[] {
  const hari = hariDalamBulan(bulan), awal = hari[0], akhir = hari[hari.length - 1], b: Baris[] = []
  const ini = (d: Tarikh) => ym(d) === bulan
  const satu = (jenis: Jenis, d: Tarikh, nama: string, nota?: string | false, lain?: Pick<Baris, 'warna' | 'gambar' | 'negeri' | 'siapa' | 'acara' | 'bola'>) =>
    b.push({ jenis, hari: d, teks: String(haribulan(d)), nama, nota: gabung(HARI[hariKe(d)], nota), ...lain })
  // Tempoh yang melepasi hujung bulan dipotong pada bulan ini, tetapi nota menunjukkan tempoh penuh
  const julat = (jenis: Jenis, a: Tarikh, z: Tarikh, nama: string, nota: string, lain?: Pick<Baris, 'warna' | 'gambar' | 'siapa' | 'acara'>) => {
    if (a > akhir || z < awal) return
    const m = a < awal ? awal : a, n = z > akhir ? akhir : z
    b.push({ jenis, hari: m, teks: m === n ? String(haribulan(m)) : `${haribulan(m)}–${haribulan(n)}`, nama, nota, ...lain })
  }
  for (const c of data.cuti) if (ini(c.tarikh)) satu('cuti', c.tarikh, c.nama, c.belumTetap && TERTAKLUK, { negeri: c.negeri })
  for (const a of acara) {
    const lain = { warna: warnaAcara(a, kals), gambar: a.gambar?.[0], siapa: peserta(a, kals), acara: a }
    if (!a.ulang && a.mula !== a.tamat) julat('acara', a.mula, a.tamat, a.nama, duaHari(a.mula, a.tamat), lain)
    else for (const d of hari) if (acaraPada(d, [a]).length) satu('acara', d, a.nama, gabung(bacaMasa(a.masa), singkat(a.tempat)), lain)
  }
  if (t.bola) for (const p of bola) if (ini(p.tarikh)) satu('bola', p.tarikh, PASUKAN.nama + ' vs ' + p.lawan, gabung(masaBola(p), p.piala), { bola: p })
  if (t.perayaan) for (const p of data.perayaan) if (ini(p.tarikh)) satu('lain', p.tarikh, p.nama, p.nota, { negeri: p.negeri })
  if (t.gaji) for (const d of data.gaji) if (ini(d)) satu('lain', d, 'Hari gaji kerajaan')
  if (t.pencen) for (const d of data.pencen) if (ini(d)) satu('lain', d, 'Hari pencen kerajaan')
  if (t.panjang) for (const p of data.panjang) julat('panjang', p.mula, p.tamat, `Cuti panjang ${p.hari} hari`, p.ambil ? `Kalau ambil cuti ${HARI[hariKe(p.ambil)]}, ${pendek(p.ambil)}` : `${HARI[hariKe(p.mula)]} hingga ${HARI[hariKe(p.tamat)]}`)
  if (t.sekolah) for (const s of data.sekolah) julat('sekolah', s.mula, s.tamat, s.nama, tempoh(s.mula, s.tamat))
  if (t.islam) for (const k of bulanKhas(hari, data.islam)) julat(k.kelas, k.mula, k.tamat, k.nama, gabung(tempoh(k.mula, k.tamat), TERTAKLUK))
  return b.sort((x, y) => x.hari.localeCompare(y.hari))
}

/** Kedudukan macam kalendar kuda, bermula Isnin: hari ke bawah, minggu ke kanan. Minggu keenam mengisi petak kosong lajur pertama. */
export const petak = (d: Tarikh) => {
  const i = barisHari(ym(d) + '-01') + haribulan(d) - 1
  return { baris: i % 7, lajur: Math.floor(i / 7) % 5 }
}

/** Hari Ramadan dan Syawal dalam bulan ini; kosong kalau tarikh Islam ditutup. */
export const hariKhas = (bulan: string, { data, tetapan: t }: Pick<Sumber, 'data' | 'tetapan'>) => {
  const hari = hariDalamBulan(bulan)
  return new Map(t.islam ? bulanKhas(hari, data.islam).flatMap((k) => hari.filter((d) => d >= k.mula && d <= k.tamat).map((d) => [d, k.kelas] as const)) : [])
}

/** Hujung atas dan bawah jalur cuti sekolah pada hari itu; null kalau bukan cuti sekolah. */
export const jalur = (d: Tarikh, data: Data) => {
  if (!sekolahPada(d, data)) return null
  const hari = hariDalamBulan(ym(d)), n = haribulan(d), { baris } = petak(d)
  return { atas: baris === 0 || n === 1 || !sekolahPada(hari[n - 2], data), bawah: baris === 6 || n === hari.length || !sekolahPada(hari[n], data) }
}

export type Lorong = { acara: Acara; warna: string[]; pelekat: boolean; atas: boolean; bawah: boolean }
/**
 * Tempat setiap acara dalam petak: lorong pertama di kanan nombor, kedua di kiri. Acara beberapa hari kekal di lorong yang sama
 * supaya talinya bersambung, jadi yang paling panjang memilih dahulu. Yang ketiga pada hari yang sama hanya ada dalam butiran.
 */
export const lorong = (bulan: string, { acara, kals }: Pick<Sumber, 'acara' | 'kals'>): Map<Tarikh, (Lorong | undefined)[]> => {
  const hari = hariDalamBulan(bulan), m = new Map<Tarikh, (Lorong | undefined)[]>()
  const kali = acara.flatMap((a) => { const d = hari.filter((h) => jatuh(a, h)); return a.ulang ? d.map((h) => ({ a, d: [h] })) : d.length ? [{ a, d }] : [] })
  for (const { a, d } of kali.sort((x, y) => y.d.length - x.d.length || x.d[0].localeCompare(y.d[0]) || x.a.masa.localeCompare(y.a.masa) || x.a.nama.localeCompare(y.a.nama))) {
    const l = [0, 1].find((l) => d.every((h) => !m.get(h)?.[l]))
    if (l === undefined) continue
    const warna = warnaAcara(a, kals)
    d.forEach((h, i) => { const s = m.get(h) ?? []; s[l] = { acara: a, warna, pelekat: i === 0, atas: !a.ulang && h > a.mula, bawah: !a.ulang && h < a.tamat }; m.set(h, s) })
  }
  return m
}
