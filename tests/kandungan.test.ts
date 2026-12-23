import { expect, test } from 'vitest'
import d26 from '../src/data/cuti-2026.json'
import d27 from '../src/data/cuti-2027.json'
import type { Acara } from '../src/lib/acara'
import { gabung, type DataTahun } from '../src/lib/cuti'
import { butirHari, hariKhas, jalur, lorong, petak, senaraiBulan } from '../src/lib/kandungan'
import { peserta, WARNA, warnaAcara } from '../src/lib/ahli'
import { pelekat } from '../src/lib/pelekat'
import { ASAL } from '../src/lib/simpanan'
import { barisHari, geserBulan, hariDalamBulan } from '../src/lib/tarikh'

const data = gabung([d26, d27] as DataTahun[])
const acara: Acara[] = [
  { id: '1', nama: 'Bercuti', mula: '2027-03-30', tamat: '2027-04-02', masa: '', tempat: 'Melaka', nota: '', ulang: '', warna: '#0b8a45' },
  { id: '2', nama: 'Bil', mula: '2027-01-31', tamat: '2027-01-31', masa: '', tempat: '', nota: '', ulang: 'bulan', warna: '#e8500c' },
]
const x = { data, acara, tetapan: ASAL }, tutup = { ...ASAL, sekolah: false, perayaan: false, panjang: false }

test('senarai bulan, termasuk tempoh yang melepasi hujung bulan', () => {
  const b = senaraiBulan('2027-03', x)
  expect(b.find((r) => r.jenis === 'sekolah')).toMatchObject({ teks: '6–14', nota: '6 hingga 14 Mac (9 hari)' })
  expect(b.find((r) => r.nama === 'Bercuti')).toMatchObject({ teks: '30–31', nota: 'Sel 30 Mac hingga Jum 2 Apr (4 hari)' })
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
    const p = hariDalamBulan(b).map((d) => { expect(petak(d).baris).toBe(barisHari(d)); return JSON.stringify(petak(d)) })
    expect(new Set(p).size, b).toBe(p.length)
  }
})

test('hujung jalur cuti sekolah', () => {
  expect(petak('2027-03-01')).toEqual({ baris: 0, lajur: 0 }) // Isnin di atas
  expect(petak('2027-03-07').baris).toBe(6)
  expect(jalur('2027-03-06', data)).toEqual({ atas: true, bawah: false })
  expect(jalur('2027-03-07', data)).toEqual({ atas: false, bawah: true })
  expect(jalur('2027-03-08', data)).toEqual({ atas: true, bawah: false })
  expect(jalur('2027-03-10', data)).toEqual({ atas: false, bawah: false })
  expect(jalur('2027-03-14', data)).toEqual({ atas: false, bawah: true })
  expect(jalur('2027-03-15', data)).toBeNull()
  expect(jalur('2027-05-31', data)).toEqual({ atas: true, bawah: true })
})

test('hari Ramadan dan Syawal', () => {
  const k = (b: string) => [...hariKhas(b, x)], kira = (b: string) => ['ramadan', 'syawal'].map((n) => k(b).filter(([, j]) => j === n).length)
  expect(['2027-01', '2027-02', '2027-03', '2027-04', '2027-05'].map(kira)).toEqual([[0, 0], [21, 0], [9, 22], [0, 7], [0, 0]])
  expect(k('2027-02')[0]).toEqual(['2027-02-08', 'ramadan'])
  expect(hariKhas('2027-03', x).get('2027-03-10')).toBe('syawal')
  expect(hariKhas('2027-03', { ...x, tetapan: { ...ASAL, islam: false } }).size).toBe(0)
  expect(senaraiBulan('2027-02', x).find((r) => r.jenis === 'ramadan')).toMatchObject({ teks: '8–28', nama: 'Bulan Ramadan 1448', nota: '8 Februari hingga 9 Mac (30 hari), tertakluk perubahan' })
  // Setiap Ramadan sampai 2034 mesti 29 atau 30 hari, termasuk 2030 yang ada dua
  let jumlah = 0
  const tamat = new Set<string>()
  for (let b = '2027-01'; b < '2035-01'; b = geserBulan(b, 1)) for (const [d, j] of k(b)) if (j === 'ramadan') { jumlah++; tamat.add(d) }
  expect(tamat.size).toBe(jumlah)
  expect(jumlah).toBeGreaterThanOrEqual(9 * 29)
  expect(jumlah).toBeLessThanOrEqual(9 * 30)
})

const orang = (...n: string[]) => [{ id: 7, nama: 'Keluarga', sejak: 0, belum: [], kod: null, ahli: n.map((nama, i) => ({ id: i, nama, admin: !i, saya: !i, warna: i })) }]
test('siapa ikut, dan warna tetap setiap ahli', () => {
  const o = orang('Abang', 'Ayah', 'Mak'), a: Acara = { ...acara[0], kal: 7, oleh: 'Abang' }
  expect(peserta(a, o)).toEqual(['Abang']) // acara lama tanpa senarai: pemiliknya sahaja
  expect(peserta({ ...a, oleh: undefined }, o)).toEqual(['Abang']) // belum dihantar
  expect(peserta({ ...a, siapa: ['Mak', 'Ayah', 'Mak'] }, o)).toEqual(['Ayah', 'Mak'])
  expect(peserta({ ...a, kal: undefined }, o)).toEqual([])
  expect(peserta(a)).toEqual([])
  expect(warnaAcara({ ...a, siapa: ['Mak', 'Ayah'] }, o)).toEqual([WARNA[1], WARNA[2]])
  expect(warnaAcara({ ...a, siapa: ['Mak'] }, [{ ...o[0], ahli: o[0].ahli.slice(1) }])).toEqual([WARNA[2]]) // ahli lain keluar: warna Mak kekal
  expect(WARNA).not.toContain(warnaAcara({ ...a, siapa: ['Bekas'] }, o)[0])
  expect(warnaAcara(acara[0])).toEqual([WARNA[0]])
  const y = { ...x, acara: [{ ...a, siapa: ['Ayah', 'Mak'] }], kals: o }
  expect(senaraiBulan('2027-03', y).find((r) => r.nama === 'Bercuti')!.siapa).toEqual(['Ayah', 'Mak'])
  expect(butirHari('2027-03-31', y)[0].siapa).toEqual(['Ayah', 'Mak'])
})

test('warna ikut kalendar acara itu, walaupun namanya sama', () => {
  const [k] = orang('Ayah', 'Ali'), kals = [k, { ...k, id: 9, nama: 'Sarapan', ahli: [{ ...k.ahli[1], warna: 4 }, { ...k.ahli[0], warna: 5 }] }], a: Acara = { ...acara[0], siapa: ['Ali'] }
  expect([7, 9].map((kal) => warnaAcara({ ...a, kal }, kals)[0])).toEqual([WARNA[1], WARNA[4]])
  expect(warnaAcara(acara[0], kals)).toEqual([WARNA[0]]) // peribadi: warna dalam kalendar pertama
  expect(senaraiBulan('2027-03', { ...x, acara: [{ ...a, kal: 9 }], kals }).find((r) => r.nama === 'Bercuti')).toMatchObject({ warna: [WARNA[4]], siapa: ['Ali'], acara: { kal: 9 } })
})

test('tali bersambung ikut hari, dan acara lain pada hari yang sama duduk di sebelah', () => {
  const o = orang('Abang', 'Ayah', 'Mak'), a = (id: string, mula: string, tamat: string, siapa: string[], ulang: Acara['ulang'] = ''): Acara => ({ ...acara[0], id, mula, tamat, siapa, ulang, kal: 7 })
  const m = lorong('2027-03', { kals: o, acara: [a('1', '2027-03-08', '2027-03-08', ['Mak']), a('2', '2027-03-06', '2027-03-08', ['Ayah', 'Mak']), a('3', '2027-03-30', '2027-04-02', ['Mak']), a('4', '2027-01-08', '2027-01-08', ['Ayah'], 'bulan')] })
  const s = (d: string) => (m.get(d) ?? []).map((l) => l && [l.acara.id, l.pelekat, l.atas, l.bawah])
  expect(s('2027-03-06')).toEqual([['2', true, false, true]])
  expect(s('2027-03-07')).toEqual([['2', false, true, true]])
  expect(s('2027-03-08')).toEqual([['2', false, true, false], ['1', true, false, false]]) // yang ketiga ada dalam butiran sahaja
  expect(m.get('2027-03-06')![0]!.warna).toEqual([WARNA[1], WARNA[2]])
  expect(s('2027-03-31')).toEqual([['3', false, true, true]]) // disambung bulan depan
  expect(m.has('2027-03-09')).toBe(false)
  expect(lorong('2027-04', { kals: o, acara: [a('3', '2027-03-30', '2027-04-02', ['Mak'])] }).get('2027-04-01')![0]).toMatchObject({ pelekat: true, atas: true, bawah: true })
})

test('pelekat ikut nama aktiviti', () => {
  const p = { 'Bercuti Melaka': 'beg', 'Kenduri kahwin di rumah Tok': 'hadiah', 'Hari jadi Mak': 'kek', 'Servis kereta': 'kereta', 'Bayar bil': 'duit', 'Mesyuarat sekolah': 'buku', FUTSAL: 'piala', 'Gotong-royong': 'rumah', 'Jumpa Dr. Lim': 'hati', 'Mobil baru': 'bintang', 'Uji': 'bintang' }
  for (const [n, j] of Object.entries(p)) expect(pelekat(n), n).toBe(j)
})

test('keputeraan negeri membawa bendera', () => {
  expect(senaraiBulan('2027-03', x).filter((r) => r.negeri).map((r) => [r.teks, r.negeri])).toEqual([['4', 'terengganu'], ['23', 'johor'], ['30', 'sabah']])
  expect(butirHari('2027-06-07', x)[0]).toMatchObject({ jenis: 'cuti', negeri: 'malaysia' })
  expect(new Set([...data.cuti, ...data.perayaan].map((c) => c.negeri).filter(Boolean)).size).toBe(14) // 13 negeri dan Malaysia
})
