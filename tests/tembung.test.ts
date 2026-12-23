import { expect, test } from 'vitest'
import type { Acara } from '../src/lib/acara'
import type { Kalendar } from '../src/lib/simpanan'
import { bertembung, hariSama } from '../src/lib/tembung'

const kal = (id: number, saya: string, lain: string): Kalendar => ({ id, nama: 'K' + id, sejak: 0, belum: [], kod: null, ahli: [saya, lain].map((nama, i) => ({ id: i, nama, admin: !i, saya: !i, warna: i })) })
const kals = [kal(1, 'Ayah', 'Mak'), kal(2, 'Haji Man', 'Pak Ali')]
const A = (id: string, mula: string, masa = '', lain: Partial<Acara> = {}): Acara => ({ id, nama: id, mula, tamat: mula, masa, tempat: '', nota: '', ulang: '', ...lain })
const sarapan = A('sarapan', '2027-01-07', '08:00', { kal: 2, siapa: ['Haji Man', 'Pak Ali'] })
const nama = (a: Acara, semua: Acara[]) => bertembung(a, [a, ...semua], kals).map((b) => b.id)

test('kurang dua jam pada hari yang sama', () => {
  for (const [masa, ya] of [['09:59', true], ['10:00', false], ['06:01', true], ['06:00', false], ['', false]] as const)
    expect(nama(sarapan, [A('lain', '2027-01-07', masa, { kal: 1, siapa: ['Ayah'] })]), masa).toEqual(ya ? ['lain'] : [])
  expect(nama(sarapan, [A('lain', '2027-01-08', '08:00')])).toEqual([])
})
test('acara beberapa hari bertembung tanpa mengira masa, dua hala', () => {
  const cuti = A('cuti', '2027-01-05', '', { tamat: '2027-01-07', kal: 1, siapa: ['Ayah'] })
  expect(nama(sarapan, [cuti])).toEqual(['cuti'])
  expect(nama(cuti, [sarapan])).toEqual(['sarapan'])
  expect(nama({ ...cuti, tamat: '2027-01-06' }, [sarapan])).toEqual([])
})
test('hanya acara yang orang ini ikut, dengan namanya dalam kalendar itu', () => {
  expect(nama(sarapan, [A('mak', '2027-01-07', '08:00', { kal: 1, siapa: ['Mak'] })])).toEqual([])
  expect(nama({ ...sarapan, siapa: ['Pak Ali'] }, [A('peribadi', '2027-01-07', '08:00')])).toEqual([])
  expect(nama(sarapan, [A('peribadi', '2027-01-07', '08:00')])).toEqual(['peribadi'])
  expect(nama(sarapan, [A('ditambah orang', '2027-01-07', '08:00', { kal: 1, oleh: 'Mak' })])).toEqual([])
})
test('acara berulang tak ditanda bertembung, tetapi disebut dalam borang', () => {
  const bil = A('bil', '2026-12-07', '08:00', { ulang: 'bulan' })
  expect([nama(sarapan, [bil]), nama(bil, [sarapan])]).toEqual([[], []])
  expect(hariSama({ id: '', mula: '2027-01-06', tamat: '2027-01-08' }, [bil, sarapan], kals).map((a) => a.id)).toEqual(['bil', 'sarapan'])
})
