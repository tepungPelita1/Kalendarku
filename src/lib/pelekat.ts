// Pelekat kecil untuk setiap aktiviti, dipilih daripada perkataan dalam namanya supaya orang tak perlu memilih sendiri.
import type { Butir } from './kandungan'

export type Pelekat = 'beg' | 'kek' | 'hadiah' | 'makan' | 'hati' | 'buku' | 'duit' | 'masjid' | 'piala' | 'rumah' | 'kereta' | 'bintang'

/** Susunan penting: "kenduri kahwin di rumah" ialah hadiah, bukan rumah. */
const KATA: [Pelekat, string][] = [
  ['kek', 'hari jadi|harijadi|birthday|besday|bday|ulang ?tahun|anniversary'],
  ['hadiah', 'kahwin|nikah|tunang|bertunang|kenduri|walimah|sanding|resepsi|wedding|majlis|open house|rumah terbuka'],
  ['hati', 'klinik|doktor|dr|hospital|gigi|dentist|ubat|check ?up|temujanji|appointment|appt|vaksin|suntikan|derma darah|mata'],
  ['kereta', 'kereta|motor|servis|service|tayar|puspakom|jpj|bengkel'],
  ['duit', 'bil|bayar|sewa|gaji|pencen|yuran|road ?tax|cukai|insurans|insurance|takaful|hutang|zakat|ansuran'],
  ['masjid', 'masjid|surau|solat|terawih|tarawih|kuliah|ceramah|tahlil|yasin|akikah|aqiqah|khatam|mengaji|korban|qurban'],
  ['buku', 'sekolah|kelas|tuisyen|exam|periksa|peperiksaan|spm|pt3|kursus|mesyuarat|meeting|pibg|universiti|konvo|konvokesyen|taklimat|interview|temuduga'],
  ['piala', 'futsal|bola|sukan|gym|badminton|lari|larian|marathon|renang|berenang|hiking|senaman|pertandingan|kejohanan'],
  ['beg', 'cuti|bercuti|percutian|holiday|trip|travel|melancong|balik kampung|kampung|umrah|haji|flight|penerbangan|hotel|homestay|chalet|camping|berkhemah|jalan-jalan'],
  ['makan', 'makan|makan-makan|dinner|lunch|breakfast|sarapan|jamuan|bbq|buka puasa|berbuka|iftar|potluck|steamboat'],
  ['rumah', 'rumah|gotong|gotong-royong|kemas|pindah|kenduri rumah|cat|plumber|aircond'],
]
const POLA = KATA.map(([p, k]) => [p, new RegExp(`(?<![\\p{L}\\d])(?:${k})(?![\\p{L}\\d])`, 'iu')] as const)
export const pelekat = (nama: string): Pelekat => POLA.find(([, r]) => r.test(nama))?.[0] ?? 'bintang'

const WARNA = { cuti: '#c8141c', sekolah: '#d9a400', lain: '#6b656b' }
export const pelekatButir = (b: Butir): { jenis: Pelekat; warna: string[] } => b.jenis === 'acara'
  ? { jenis: pelekat(b.nama), warna: b.warna! }
  : { jenis: b.label === 'Gaji' || b.label === 'Pencen' ? 'duit' : b.jenis === 'sekolah' ? 'buku' : 'bintang', warna: [WARNA[b.jenis as keyof typeof WARNA] ?? WARNA.lain] }
