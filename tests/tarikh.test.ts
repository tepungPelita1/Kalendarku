import { expect, test } from 'vitest'
import d26 from '../src/data/cuti-2026.json'
import d27 from '../src/data/cuti-2027.json'
import { islam } from '../src/lib/islam'
import { beza, geserBulan, hariDalamBulan, hariIni, panjang, sah, tambahHari, tempoh } from '../src/lib/tarikh'

test('hari ini ikut waktu Malaysia', () => {
  expect(hariIni(new Date('2026-12-20T16:00:00Z'))).toBe('2026-12-21')
  expect(hariIni(new Date('2026-12-20T15:59:59Z'))).toBe('2026-12-20')
})
test('kiraan tarikh', () => {
  expect(beza('2026-12-21', '2026-12-25')).toBe(4)
  expect(tambahHari('2026-12-31', 1)).toBe('2027-01-01')
  expect(geserBulan('2026-12', 1)).toBe('2027-01')
  expect(geserBulan('2027-01', -1)).toBe('2026-12')
  expect(hariDalamBulan('2028-02')).toHaveLength(29)
  expect(panjang('2026-12-21')).toBe('Isnin, 21 Disember 2026')
  expect(tempoh('2027-03-06', '2027-03-14')).toBe('6 hingga 14 Mac (9 hari)')
  expect(tempoh('2027-05-22', '2027-06-06')).toBe('22 Mei hingga 6 Jun (16 hari)')
  expect([sah('2027-02-30'), sah('2027-2-3'), sah(null), sah('2028-02-29')]).toEqual([false, false, false, true])
})

const rasmi = [...d26.awalBulanIslam, ...d27.awalBulanIslam]
test('tarikh rasmi mengatasi kiraan', () => {
  expect(islam('2027-02-08', rasmi)).toEqual({ hari: 1, bulan: 9, tahun: 1448 })
  expect(islam('2027-03-10', rasmi)).toEqual({ hari: 1, bulan: 10, tahun: 1448 })
  expect(islam('2027-06-06', rasmi)).toEqual({ hari: 1, bulan: 1, tahun: 1449 })
  expect(islam('2027-07-11', rasmi)).toEqual({ hari: 6, bulan: 2, tahun: 1449 })
  // awal bulan sengaja digeser sehari ke dua-dua arah
  expect(islam('2027-02-08', [{ mula: '2027-02-09', tahun: 1448, bulan: 9 }]).bulan).toBe(8)
  expect(islam('2027-02-07', [{ mula: '2027-02-07', tahun: 1448, bulan: 9 }])).toEqual({ hari: 1, bulan: 9, tahun: 1448 })
})
test('tarikh Islam tak pernah melompat', () => {
  let l = islam('2026-11-30', rasmi)
  for (let d = '2026-12-01'; d <= '2028-12-31'; d = tambahHari(d, 1)) {
    const n = islam(d, rasmi)
    if (n.hari === 1) { expect([29, 30], d).toContain(l.hari); expect(n.bulan, d).toBe(l.bulan % 12 + 1) }
    else expect([n.hari, n.bulan, n.tahun], d).toEqual([l.hari + 1, l.bulan, l.tahun])
    l = n
  }
})
