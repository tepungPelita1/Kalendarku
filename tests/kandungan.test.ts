import { expect, test } from 'vitest'
import d26 from '../src/data/cuti-2026.json'
import d27 from '../src/data/cuti-2027.json'
import type { Acara } from '../src/lib/acara'
import { gabung, type DataTahun } from '../src/lib/cuti'
import { butirHari, jalur, petak, senaraiBulan } from '../src/lib/kandungan'
import { ASAL } from '../src/lib/simpanan'
import { geserBulan, hariDalamBulan, hariKe } from '../src/lib/tarikh'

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
  expect(new Set(senaraiBulan('2027-03', { ...x, tetapan: tutup }).map((r) => r.jenis))).toEqual(new Set(['cuti', 'acara']))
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

test('keputeraan negeri membawa bendera', () => {
  expect(senaraiBulan('2027-03', x).filter((r) => r.negeri).map((r) => [r.teks, r.negeri])).toEqual([['4', 'terengganu'], ['23', 'johor'], ['30', 'sabah']])
  expect(butirHari('2027-06-07', x)[0]).toMatchObject({ jenis: 'cuti', negeri: 'malaysia' })
  expect(new Set([...data.cuti, ...data.perayaan].map((c) => c.negeri).filter(Boolean)).size).toBe(14) // 13 negeri dan Malaysia
})
