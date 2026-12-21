import { expect, test } from 'vitest'
import { bacaQR, cariDariTeks, cariMasa, tempatPeta } from '../src/lib/kad'

const K = '2026-12-21'
test('kad kahwin penuh', () => {
  expect(cariDariTeks(`Walimatul Urus
Ahmad bin Ali & Siti binti Abu
Dengan penuh kesyukuran menjemput
Dato' / Datin / Tuan / Puan ke majlis perkahwinan puteri kami
Nurul Aina
&
Muhammad Hafiz
SABTU | 13 FEBRUARI 2027
6 Ramadan 1448
11.00 pagi - 4.00 petang
Tempat:
Dewan Seri Melati
No 12, Jalan Mawar, 81300 Skudai, Johor
RSVP sebelum 1 Februari 2027
Ali 012-345 6789`, K)).toEqual({ nama: 'Kenduri Nurul Aina & Muhammad Hafiz', mula: '2027-02-13', masa: '11:00', tempat: 'Dewan Seri Melati, No 12, Jalan Mawar, 81300 Skudai, Johor' })
})
test('pelbagai bentuk tarikh', () => {
  const t = (s: string) => { const { mula, tamat } = cariDariTeks(s, K); return tamat ? `${mula}/${tamat}` : mula }
  expect(['26 Dis 2026', '26hb Disember, 2026', '26.12.2026', '26 / 12 / 26', 'Dec 26, 2026', '2026-12-26 11:00', '5 Januari', 'Ahad 20 December', '12 - 14 Mac 2027', '30.02.2027', 'tiada tarikh'].map(t))
    .toEqual(['2026-12-26', '2026-12-26', '2026-12-26', '2026-12-26', '2026-12-26', '2026-12-26', '2027-01-05', '2027-12-20', '2027-03-12/2027-03-14', undefined, undefined])
  expect(t('Dibuat 1 Jan 2026\nMajlis 9 Mei 2027')).toBe('2027-05-09')
})
test('masa Melayu dan Inggeris', () => {
  expect(['11.00 pagi', '12 tengah hari', '12.30 t/hari', '8.30 malam', '12 malam', '2:15 PM', '11 a.m. - 4 p.m.', '11.00 - 4.00 petang', '2 - 4 petang', 'jam 20:30', '26', 'Hall A, 5 amanah'].map(cariMasa))
    .toEqual(['11:00', '12:00', '12:30', '20:30', '00:00', '14:15', '11:00', '11:00', '14:00', '20:30', undefined, undefined])
  expect(cariDariTeks('26.12.2026', K).masa).toBeUndefined()
})
test('QR kalendar', () => {
  expect(bacaQR('BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nSUMMARY:Kenduri Aina\\, Hafiz\r\nDTSTART:20270213T030000Z\r\nDTEND:20270213T080000Z\r\nLOCATION:Dewan \r\n Melati\r\nEND:VEVENT\r\nEND:VCALENDAR'))
    .toEqual({ jenis: 'acara', hasil: { nama: 'Kenduri Aina, Hafiz', mula: '2027-02-13', masa: '11:00', tempat: 'Dewan Melati' } })
  expect(bacaQR('BEGIN:VEVENT\nSUMMARY:Cuti\nDTSTART;VALUE=DATE:20270313\nDTEND;VALUE=DATE:20270316\nEND:VEVENT')).toEqual({ jenis: 'acara', hasil: { nama: 'Cuti', mula: '2027-03-13', tamat: '2027-03-15' } })
  expect(bacaQR('https://calendar.google.com/calendar/render?action=TEMPLATE&text=Kenduri&dates=20270213T110000/20270213T160000&location=Dewan')).toEqual({ jenis: 'acara', hasil: { nama: 'Kenduri', mula: '2027-02-13', masa: '11:00', tempat: 'Dewan' } })
})
test('QR lain', () => {
  expect(bacaQR(' https://kad.example/aina ')).toEqual({ jenis: 'pautan', url: 'https://kad.example/aina' })
  expect(bacaQR('www.kad.example')).toEqual({ jenis: 'pautan', url: 'https://www.kad.example/' })
  expect(bacaQR('00020101021126580014A000000615')).toEqual({ jenis: 'bayaran' })
  expect(bacaQR('javascript:alert(1)').jenis).toBe('teks')
  expect(tempatPeta('https://www.google.com/maps/place/Dewan+Seri%20Melati/@1.5,103.6,17z')).toBe('Dewan Seri Melati')
  expect(tempatPeta('https://maps.google.com/maps?q=Dewan+Melati,+Skudai&ftid=0x1')).toBe('Dewan Melati, Skudai')
  expect(['https://contoh.my/maps/place/X', 'https://www.google.com/maps?q=1.5,103.6', 'https://www.google.com/search?q=x', 'x'].map(tempatPeta)).toEqual([undefined, undefined, undefined, undefined])
})
