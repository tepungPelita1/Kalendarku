import { expect, test } from 'vitest'
import d26 from '../src/data/cuti-2026.json'
import d27 from '../src/data/cuti-2027.json'
import type { Acara } from '../src/lib/acara'
import { gabung, type DataTahun } from '../src/lib/cuti'
import { butirHari, jalur, kawasan, pemilik, petak, senaraiBulan } from '../src/lib/kandungan'
import { ASAL } from '../src/lib/simpanan'
import { geserBulan, hariDalamBulan, hariKe, ucapan } from '../src/lib/tarikh'

const data = gabung([d26, d27] as DataTahun[])
const acara: Acara[] = [
  { id: '1', nama: 'Bercuti', mula: '2027-03-30', tamat: '2027-04-02', masa: '', tempat: 'Melaka', nota: '', ulang: '', warna: '#0b8a45' },
  { id: '2', nama: 'Bil', mula: '2027-01-31', tamat: '2027-01-31', masa: '', tempat: '', nota: '', ulang: 'bulan', warna: '#e8500c' },
]
const x = { data, acara, tetapan: ASAL }, tutup = { ...ASAL, sekolah: false, perayaan: false, panjang: false }

test('senarai bulan, termasuk tempoh yang melepasi hujung bulan', () => {
  const b = senaraiBulan('2027-03', x)
  expect(b.find((r) => r.jenis === 'sekolah')).toMatchObject({ teks: '6–14', nota: '6 hingga 14 Mac (9 hari)' })
  expect(b.find((r) => r.nama === 'Bercuti')).toMatchObject({ teks: '30–31', nota: '30 Mac hingga 2 April (4 hari)' })
  expect(senaraiBulan('2027-04', x).find((r) => r.nama === 'Bercuti')).toMatchObject({ teks: '1–2', hari: '2027-04-01' })
  expect(senaraiBulan('2027-02', x).filter((r) => r.nama === 'Bil').map((r) => r.teks)).toEqual(['28'])
  expect(b.map((r) => r.hari)).toEqual(b.map((r) => r.hari).sort())
})

test('Tetapan membuang info dari senarai dan butiran', () => {
  expect(new Set(senaraiBulan('2027-03', { ...x, tetapan: tutup }).map((r) => r.jenis))).toEqual(new Set(['cuti', 'acara', 'ramadan', 'syawal']))
  expect(senaraiBulan('2027-03', { ...x, tetapan: { ...tutup, islam: false } }).some((r) => r.jenis === 'ramadan')).toBe(false)
  expect(butirHari('2027-03-10', { ...x, tetapan: tutup }).map((r) => r.jenis)).toEqual(['cuti'])
  expect(butirHari('2027-03-25', x)).toEqual([])
  expect(butirHari('2027-03-25', { ...x, tetapan: { ...ASAL, gaji: true } })[0].nama).toBe('Hari gaji kerajaan')
})

test('setiap tarikh dapat petak sendiri pada baris harinya', () => {
  for (let b = '2026-12'; b < '2033-01'; b = geserBulan(b, 1)) {
    const p = hariDalamBulan(b).map((d) => { expect(petak(d).baris).toBe(hariKe(d)); return JSON.stringify(petak(d)) })
    expect(new Set(p).size, b).toBe(p.length)
  }
})

test('hujung jalur cuti sekolah', () => {
  expect(jalur('2027-03-06', data)).toEqual({ atas: true, bawah: true })
  expect(jalur('2027-03-07', data)).toEqual({ atas: true, bawah: false })
  expect(jalur('2027-03-10', data)).toEqual({ atas: false, bawah: false })
  expect(jalur('2027-03-14', data)).toEqual({ atas: true, bawah: true })
  expect(jalur('2027-03-15', data)).toBeNull()
  expect(jalur('2027-05-31', data)).toEqual({ atas: false, bawah: true })
})

test('kawasan Ramadan dan Syawal', () => {
  const k = (b: string) => kawasan(b, x), kira = (b: string) => [k(b).filter((p) => p.kelas === 'ramadan').length, k(b).filter((p) => p.kelas === 'syawal').length]
  expect(['2027-01', '2027-02', '2027-03', '2027-04', '2027-05'].map(kira)).toEqual([[0, 0], [21, 0], [9, 22], [0, 7], [0, 0]])
  expect(k('2027-02')[0]).toMatchObject({ d: '2027-02-08', kelas: 'ramadan' })
  expect(k('2027-03').find((p) => p.d === '2027-03-10')).toMatchObject({ kelas: 'syawal', sudut: '' }) // rapat dengan Ramadan, tiada celah
  expect(k('2027-03').find((p) => p.d === '2027-03-31')!.sudut).toBe('ka-b')
  expect(senaraiBulan('2027-02', x).find((r) => r.jenis === 'ramadan')).toMatchObject({ teks: '8–28', nama: 'Bulan Ramadan 1448', nota: '8 Februari hingga 9 Mac (30 hari), tertakluk perubahan' })
  // Setiap Ramadan sampai 2034 mesti 29 atau 30 hari, termasuk 2030 yang ada dua
  let jumlah = 0
  const tamat = new Set<string>()
  for (let b = '2027-01'; b < '2035-01'; b = geserBulan(b, 1)) for (const p of k(b)) if (p.kelas === 'ramadan') { jumlah++; tamat.add(p.d) }
  expect(tamat.size).toBe(jumlah)
  expect(jumlah).toBeGreaterThanOrEqual(9 * 29)
  expect(jumlah).toBeLessThanOrEqual(9 * 30)
})

test('pemilik aktiviti dan sapaan', () => {
  const orang = (...n: string[]) => n.map((nama, i) => ({ id: i, nama, admin: !i, saya: !i })), a = { ...acara[0], kongsi: true as const }
  expect(pemilik({ ...a, oleh: 'Mak' }, orang('Abang', 'Mak'))).toBe('Mak')
  expect(pemilik({ ...a, oleh: 'Abang' }, orang('Abang', 'Mak'))).toBe('anda')
  expect(pemilik(a, orang('Abang'))).toBe('anda') // belum dihantar
  expect(pemilik({ ...a, oleh: 'Mak' }, orang('Mak', 'Mak'))).toBe('Mak')
  expect(pemilik(acara[0], orang('Abang'))).toBeUndefined() // tak dikongsi
  expect(pemilik({ ...a, oleh: 'Mak' })).toBeUndefined()
  const y = { ...x, acara: [{ ...a, oleh: 'Mak' }], ahli: orang('Abang', 'Mak') }
  expect(senaraiBulan('2027-03', y).find((r) => r.nama === 'Bercuti')!.pemilik).toBe('Mak')
  expect(butirHari('2027-03-31', y)[0].pemilik).toBe('Mak')
  expect(['00:30', '11:59', '12:00', '14:00', '19:00', '23:59'].map((j) => ucapan(new Date(`2027-03-01T${j}:00+08:00`)))).toEqual(['pagi', 'pagi', 'tengah hari', 'petang', 'malam', 'malam'].map((s) => 'Selamat ' + s))
})

test('keputeraan negeri membawa bendera', () => {
  expect(senaraiBulan('2027-03', x).filter((r) => r.negeri).map((r) => [r.teks, r.negeri])).toEqual([['4', 'terengganu'], ['23', 'johor'], ['30', 'sabah']])
  expect(butirHari('2027-06-07', x)[0]).toMatchObject({ jenis: 'cuti', negeri: 'malaysia' })
  expect(new Set([...data.cuti, ...data.perayaan].map((c) => c.negeri).filter(Boolean)).size).toBe(14) // 13 negeri dan Malaysia
})
