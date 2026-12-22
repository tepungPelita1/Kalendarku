import { peta } from '../src/lib/acara'
import { beforeEach, expect, test } from 'vitest'
import { acaraPada, bacaMasa, jatuh, semak, type Acara } from '../src/lib/acara'
import { ASAL, muatAcara, muatTetapan, simpanAcara } from '../src/lib/simpanan'

const asas: Acara = { id: '1', nama: 'Uji', mula: '2027-01-31', tamat: '2027-01-31', masa: '', tempat: '', nota: '', ulang: '', warna: '#0b8a45' }
const stor = new Map<string, string>()
beforeEach(() => { stor.clear(); globalThis.localStorage = { getItem: (k: string) => stor.get(k) ?? null, setItem: (k: string, v: string) => void stor.set(k, v) } as unknown as Storage })

test('ulang bulan guna hari terakhir bulan pendek', () => {
  const a = { ...asas, ulang: 'bulan' as const }
  expect(['2027-01-30', '2027-01-31', '2027-02-28', '2027-03-28', '2027-03-31', '2027-04-30'].map((d) => jatuh(a, d))).toEqual([false, true, true, false, true, true])
})
test('ulang tahun, termasuk 29 Februari', () => {
  const a = { ...asas, mula: '2028-02-29', tamat: '2028-02-29', ulang: 'tahun' as const }
  expect(['2028-02-29', '2029-02-28', '2029-03-01', '2032-02-29', '2032-02-28', '2027-02-28'].map((d) => jatuh(a, d))).toEqual([true, true, false, true, false, false])
})
test('acara beberapa hari dan susunan masa', () => {
  const a = { ...asas, mula: '2026-12-30', tamat: '2027-01-02' }, b = { ...asas, id: '2', mula: '2027-01-01', tamat: '2027-01-01', masa: '09:00' }
  expect(['2026-12-29', '2026-12-30', '2027-01-02', '2027-01-03'].map((d) => jatuh(a, d))).toEqual([false, true, true, false])
  expect(acaraPada('2027-01-01', [b, a]).map((x) => x.id)).toEqual(['1', '2'])
})
test('semakan borang', () => {
  expect(semak({ ...asas, nama: '  ' })).toEqual({ ralat: 'Isi aktiviti dahulu.' })
  expect(semak({ ...asas, tamat: '2027-01-01' })).toHaveProperty('ralat')
  expect(semak({ ...asas, nama: ' Kenduri ', tamat: '', id: undefined })).toMatchObject({ acara: { nama: 'Kenduri', tamat: '2027-01-31' } })
  expect(semak({ ...asas, ulang: 'bulan', tamat: '2027-02-05' })).toMatchObject({ acara: { tamat: '2027-01-31' } })
})
test('siapa ikut disimpan untuk acara kongsi sahaja', () => {
  expect(semak({ ...asas, kongsi: true, siapa: ['Mak', 'Ayah'] })).toMatchObject({ acara: { siapa: ['Mak', 'Ayah'] } })
  expect(semak({ ...asas, siapa: ['Mak'] })).toMatchObject({ acara: { siapa: undefined } })
})
test('masa dalam bahasa Melayu', () => expect(['', '00:00', '09:30', '12:00', '15:05', '20:30'].map(bacaMasa)).toEqual(['', '12 pagi', '9.30 pagi', '12 tengah hari', '3.05 petang', '8.30 malam']))

test('simpanan rosak tak menjatuhkan app', () => {
  stor.set('kalendarku.tetapan', '{rosak'); stor.set('kalendarku.acara', '[{"id":1},null]')
  expect(muatTetapan()).toEqual(ASAL); expect(muatAcara()).toEqual([])
  stor.set('kalendarku.tetapan', '{"islam":false,"gaji":"ya"}')
  expect(muatTetapan()).toEqual({ ...ASAL, islam: false })
  simpanAcara([asas]); expect(muatAcara()).toEqual([asas])
})

test('butang peta: link dari QR didahulukan, kalau tiada cari nama tempat', () => {
  expect(peta('Dewan A & B', '')).toBe('https://www.google.com/maps/search/?api=1&query=Dewan%20A%20%26%20B')
  expect(peta('Dewan', 'RSVP https://kad.my/x https://maps.app.goo.gl/abc terima kasih')).toBe('https://maps.app.goo.gl/abc')
  expect(peta(' ', 'https://jahat.my/https://maps.app')).toBe('')
})
