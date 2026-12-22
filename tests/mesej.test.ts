import { expect, test } from 'vitest'
import { peta } from '../src/lib/acara'
import { bacaMesej, notaMesej, tarikhRelatif } from '../src/lib/mesej'

const K = '2026-12-22' // Selasa
const h = (s: string) => bacaMesej(s, K).hasil

// Susunan ikut mesej jemputan sebenar; semua nama dan alamat direka
const SATU = `Undangan Majlis Perkahwinan
Suria & Iman💍

 \u200eبِسْــــــمِ ﷲِالرَّحْمَنِ الرَّحِيم
Dengan izin Allah dan penuh rasa syukur, kami 

SITI CONTOH BINTI REKAAN
                         &
SEISI KELUARGA

berbesar hati menjemput:
Dato’/Datin/Tuan/Puan/Encik/Cik
bagi meraikan majlis perkahwinan puteri bongsu kami bersama pasangannya:

NUR SURIA CONTOH BINTI REKAAN
                   🤍
MUHAMMAD IMAN BIN REKAAN

📅 Tarikh
 10 JANUARI 2027 (AHAD)

⏰ Masa
11AM - 4PM

🏡 Lokasi
The Garden 9 , Jalan Contoh Taiping  (https://maps.google.com/?q=4.5,100.5)

✨Semoga kehadiran dan doa hadirin akan menyerikan lagi majlis kami dan diberkati oleh ALLAH S.W.T . Terima kasih✨`
const DUA = `https://kad.example/dahlia-rayyan

*UNDANGAN WALIMATUL URUS*

Dengan penuh rasa syukur ke hadrat Allah S.W.T., kami,

 *REKA BIN CONTOH*
                               *&*
*CIPTA BINTI CONTOH*

Dengan penuh rasa hormat dan berbesar hati menjemput Dato'/Datin/Tuan/Puan/Encik/Cik ke majlis perkahwinan anakanda kami yang tersayang.

     *DAHLIA MAISARA*
                    *💍*
*MUHAMMAD RAYYAN*

____________________________________

📅 16 Januari 2027 (Sabtu)
🕐 11:00 AM - 05:00 PM
📍 NO 3 PTD 1234 KG
CONTOH JAYA SIMPANG RENGGAM,
86200 KLUANG, Johor Darul
Ta'zim

Kehadiran tuan/puan amat kami harapkan sebagai meraikan kebahagiaan anak kami.

🗺️ Lokasi majlis (Google Maps): https://share.google/abc123`

test('dua format jemputan kahwin yang biasa', () => {
  expect(bacaMesej(SATU, K)).toEqual({ hasil: { nama: 'Kenduri Suria & Iman', mula: '2027-01-10', masa: '11:00', tempat: 'The Garden 9, Jalan Contoh Taiping' }, link: ['https://maps.google.com/?q=4.5,100.5'], relatif: false })
  expect(bacaMesej(DUA, K)).toEqual({ hasil: { nama: 'Kenduri Dahlia Maisara & Muhammad Rayyan', mula: '2027-01-16', masa: '11:00', tempat: "NO 3 PTD 1234 KG CONTOH JAYA SIMPANG RENGGAM, 86200 KLUANG, Johor Darul Ta'zim" }, link: ['https://kad.example/dahlia-rayyan', 'https://share.google/abc123'], relatif: false })
  expect(peta('x', notaMesej(SATU))).toBe('https://maps.google.com/?q=4.5,100.5')
  expect(peta('x', notaMesej(DUA))).toBe('https://share.google/abc123')
})

test('mesej santai', () => {
  expect(h('Salam semua, jemput datang rumah kami hari Sabtu ni 26/12/2026 pukul 2 petang. Ada makan2 sikit sempena hari jadi Adik. Alamat no 12 Jalan Mawar, Taman Contoh')).toEqual({ nama: 'Hari jadi Adik', mula: '2026-12-26', masa: '14:00', tempat: 'no 12 Jalan Mawar, Taman Contoh' })
  expect(h('Mak ajak makan malam esok pukul 8 kat rumah Mak Long')).toEqual({ nama: 'Makan malam', mula: '2026-12-23', masa: '20:00', tempat: 'rumah Mak Long' })
  expect(h('Reminder: Mesyuarat PIBG\nTarikh : 15.1.2027\nMasa : 2.30 ptg\nTempat : Dewan Sekolah')).toEqual({ nama: 'Mesyuarat PIBG', mula: '2027-01-15', masa: '14:30', tempat: 'Dewan Sekolah' })
  expect(h("You're invited to Danial's birthday party! Saturday, 9 January 2027, 3pm at KFC Skudai")).toEqual({ nama: "Danial's birthday party", mula: '2027-01-09', masa: '15:00', tempat: 'KFC Skudai' })
  expect(h('𝐊𝐞𝐧𝐝𝐮𝐫𝐢 𝐃𝐨𝐚 𝐒𝐞𝐥𝐚𝐦𝐚𝐭\nTarikh: 2 Januari 2027\nMasa: 8.30 mlm\nTempat: Surau An-Nur')).toEqual({ nama: 'Kenduri Doa Selamat', mula: '2027-01-02', masa: '20:30', tempat: 'Surau An-Nur' })
  // Waktu tak disebut: biar kosong, jangan teka pagi atau malam
  expect(h('Jom gotong royong Sabtu depan pukul 8 di surau taman kita')).toEqual({ nama: 'Gotong royong', mula: '2027-01-02', tempat: 'surau taman kita' })
  // Masa dan nama pengirim yang WhatsApp tambah bukan butiran acara
  expect(h('[10:21 am, 01/12/2026] Kak Long: Salam, jangan lupa tahlil arwah Tok malam ni\n[10:22 am, 01/12/2026] Kak Long: dekat rumah Pak Su ye')).toEqual({ nama: 'Tahlil arwah Tok', mula: K, tempat: 'rumah Pak Su' })
  expect([h('ok noted, terima kasih banyak2'), h('👍'), h('')]).toEqual([{}, {}, {}])
})

test('tarikh santai dikira dari hari ini', () => {
  expect(['esok', 'lusa', 'malam ini', 'Sabtu ni', 'hari Selasa ni', 'Selasa depan', 'Sabtu depan', 'Ahad ini', 'Isnin depan', 'tiada'].map((s) => tarikhRelatif(s, K)))
    .toEqual(['2026-12-23', '2026-12-24', K, '2026-12-26', K, '2026-12-29', '2027-01-02', '2026-12-27', '2026-12-28', undefined])
})

test('rujukan hanya simpan butiran penting, tanpa mengulang apa yang sudah ada dalam borang', () => {
  expect(notaMesej(SATU)).toBe('https://maps.google.com/?q=4.5,100.5')
  expect(notaMesej('Kenduri Along\nTarikh: 2 Januari 2027\nMasa: 11 pagi\nTempat: Dewan Contoh\n*RSVP*\nCik Contoh 012-345 6789\n👗 Pakaian: Batik\nTerima kasih')).toBe('RSVP\nCik Contoh 012-345 6789\nPakaian: Batik')
  expect(notaMesej('Mak ajak makan malam esok pukul 8 kat rumah Mak Long')).toBe('')
  const n = notaMesej('a '.repeat(900) + 'https://maps.app.goo.gl/xyz')
  expect(n).toBe('https://maps.app.goo.gl/xyz')
})

test('mesej rosak tak memperlahankan phone', () => {
  const t = performance.now()
  for (const s of ['a '.repeat(1e4), '&\n'.repeat(1e4), 'di '.repeat(6600), '1 '.repeat(1e4), '📍\n'.repeat(6600), 'dan '.repeat(5e3), 'majlis '.repeat(2800), '('.repeat(2e4), 'http://'.repeat(2800), '1.1.'.repeat(5e3), '0123 '.repeat(4e3), 'rsvp\n'.repeat(4e3)]) { bacaMesej(s, K); notaMesej(s) }
  expect(performance.now() - t).toBeLessThan(2000)
})
