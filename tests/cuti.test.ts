import { expect, test } from 'vitest'
import d26 from '../src/data/cuti-2026.json'
import d27 from '../src/data/cuti-2027.json'
import { baca, cutiPada, cutiSeterusnya, gabung, sekolahPada } from '../src/lib/cuti'

const x = gabung([baca(d27), baca(d26)])
test('cuti Johor', () => {
  expect(cutiSeterusnya('2026-12-21', x)?.tarikh).toBe('2026-12-25')
  expect(cutiSeterusnya('2026-12-25', x)?.tarikh).toBe('2026-12-25')
  expect(cutiSeterusnya('2026-12-26', x)?.nama).toBe('Thaipusam')
  expect(cutiSeterusnya('2027-12-26', x)).toBeUndefined()
  expect(cutiPada('2027-01-01', x)).toEqual([])
  expect(cutiPada('2027-03-23', x)[0].nama).toBe('Keputeraan Sultan Johor')
  expect(sekolahPada('2027-03-14', x)?.nama).toBe('Cuti sekolah penggal 1')
  expect(sekolahPada('2027-03-15', x)).toBeUndefined()
})
test('cuti panjang', () => {
  expect(x.panjang.find((p) => p.mula === '2027-02-06')).toMatchObject({ tamat: '2027-02-09', hari: 4, ambil: null })
  expect(x.panjang.find((p) => p.mula === '2027-03-10')).toMatchObject({ tamat: '2027-03-14', hari: 5, ambil: '2027-03-12' })
  expect(x.panjang.every((p) => p.hari >= 3)).toBe(true)
  expect(gabung([]).panjang).toEqual([])
})
test('fail rosak ditolak', () => {
  for (const r of [null, '<html>', { tahun: 2027 }, { ...d27, cuti: [{ tarikh: '2027-02-30', nama: 'X' }] }, { ...d27, cuti: [{ tarikh: '2026-02-20', nama: 'X' }] }, { ...d27, cuti: [d27.cuti[0], d27.cuti[0]] }, { ...d27, sekolah: [{ mula: '2027-05-02', tamat: '2027-05-01', nama: 'X' }] }]) expect(() => baca(r)).toThrow()
})
