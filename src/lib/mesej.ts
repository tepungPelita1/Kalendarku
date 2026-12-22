// Cari butiran dalam mesej WhatsApp yang ditampal. Semuanya dalam phone; hasilnya cadangan untuk disemak.
import { cariDariTeks, cariMasa, rapikan, type Hasil } from './kad'
import { hariKe, tambahHari, type Tarikh } from './tarikh'

export type Mesej = { hasil: Hasil; link: string[]; relatif: boolean }

const LINK = /https?:\/\/[^\s<>()]+/g
export const cariLink = (s: string) => [...new Set((s.match(LINK) ?? []).map((x) => x.replace(/[.,;:!?*_~]+$/, '')))]

const HATI = /[\u2764\u2665\u2661\u{1F48D}\u{1F491}\u{1F492}\u{1F493}-\u{1F49F}\u{1F5A4}\u{1F90D}\u{1F90E}\u{1F9E1}\u{1FA77}]/u
/** Buang hiasan WhatsApp: *tebal*, huruf bergaya, tulisan Arab, link, dan nama pengirim bila beberapa mesej disalin. */
const bersih = (s: string) => s.normalize('NFKC').replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '')
  .replace(/^\[[^\]\n]{6,40}\]\s*[^:\n]{1,40}:\s*/gm, '').replace(LINK, ' ').replace(/\p{Script=Arabic}|\u0640/gu, '').replace(/[*_~`]/g, '').replace(/\(\s*\)/g, '')
  .split(/\r?\n/).map((b) => b.replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim())
  // Hati atau cincin pada baris sendiri memisahkan nama pengantin, macam &
  .map((b) => (!/[\p{L}\p{N}]/u.test(b) && HATI.test(b) ? '&' : b))

// ---- Tempat ----
const PIN = /^[^\p{L}\p{N}]*(?:\u{1F4CD}|\u{1F4CC}|\u{1F3E1}|\u{1F3E0}|\u{1F3DB}|\u{1F3E2}|\u{1F54C}|\u{1F3E8}|\u{1F5FA})/u
const LABEL = /^[^\p{L}\p{N}]*(?:tempat|lokasi|venue|alamat|location|address|bertempat di)(?![\p{L}])\s*(?:(?:majlis|kenduri|acara|program|event)(?![\p{L}])\s*)?(?:\([^)]*\)\s*)?([:\-–=]?)\s*(.*)$/iu
const LABEL_LAIN = /^[^\p{L}\p{N}]*(?:tarikh|masa|hari|date|time|rsvp|hubungi|contact|pakaian|tema|dress|agenda|nota|kehadiran|semoga|terima kasih|sila|jemput|untuk)(?![\p{L}])/iu
const ALAMAT = /(?<![\p{L}])(?:jalan|jln|lorong|lrg|taman|tmn|kampung|kg|lot|ptd|bandar|johor|batu|simpang|felda|blok|tingkat|\d{5})(?![\p{L}])|^no\.?\s*\d/iu
/** Baris yang belum habis: alamat panjang dipecahkan di tengah frasa. */
const BELUM = /(?:^|\s)(?:kg|kampung|jalan|jln|taman|tmn|lorong|bandar|simpang|darul|no|lot|dewan|masjid|surau|hotel|sungai|sg|bukit|bkt|seri|sri|batu|the)\.?$/i

const sambung = (b: string[], i: number, awal: string) => {
  let s = awal
  for (let n = 0; n < 4 && b[i + 1] && !PIN.test(b[i + 1]) && !LABEL_LAIN.test(b[i + 1]) && !/^\p{Extended_Pictographic}/u.test(b[i + 1]); n++) {
    const belum = BELUM.test(s), koma = s.endsWith(',')
    if (!belum && !koma && !ALAMAT.test(b[i + 1])) break
    s += (belum || koma ? ' ' : ', ') + b[++i]
  }
  return s
}
// Perkataan yang menamatkan nama tempat atau tajuk di tengah ayat
const HENTI = /(?:^|\s)(?:pada|pd|hari|hr|esok|besok|lusa|pukul|pkl|kul|jam|masa|tarikh|mulai|bermula|sempena|on|at|from|di|kat|dkt|dekat|nanti|ye|ya|tau|sila|jom|dan|utk|untuk|kepada|kami|anda|yang|ini|ni|isnin|selasa|rabu|khamis|jumaat|sabtu|ahad|malam|petang|pagi|lepas|selepas)(?=\s|$)|[.!?;](?=\s|$)|(?:^|\s)\d{1,2}(?:[.:]\d\d)?\s*(?:am|pm|pagi|ptg|petang|malam|mlm)(?![\p{L}])/iu
const potong = (s: string) => { const m = s.match(HENTI); return (m ? s.slice(0, m.index) : s).replace(/[\s,:\-–]+$/, '') }

function tempat(b: string[]): string | undefined {
  for (let i = 0; i < b.length; i++) {
    const pin = PIN.test(b[i]), m = b[i].match(LABEL)
    if (!pin && !(m && (m[1] || !m[2]))) continue
    let awal = m ? m[2] : b[i].replace(/^[^\p{L}\p{N}]+/u, ''), j = i
    if (!awal && b[i + 1] && !LABEL_LAIN.test(b[i + 1])) awal = b[++j]
    if (/\p{L}/u.test(awal)) return sambung(b, j, awal)
  }
  const semua = b.join('\n'), alamat = semua.match(/(?<![\p{L}])(?:alamat|lokasi|venue|tempat)\s*(?:kami|di|:|-)?\s+((?:(?!\.\s)[^\n!?]){4,100})/iu)?.[1]
  if (alamat) return alamat.replace(/\.$/, '')
  for (const m of semua.matchAll(/(?<![\p{L}])(?:di|kat|dkt|dekat|at)\s+(?!(?:atas|bawah|sini|sana|mana|situ|antara|kalangan|hadapan)(?![\p{L}]))([^\n]{3,100})/giu)) {
    const s = potong(m[1])
    if (s.length > 2 && /\p{L}/u.test(s)) return s
  }
  return b.find((x) => x.length <= 90 && /(?<![\p{L}])(?:dewan|hotel|masjid|surau|restoran|restaurant|ballroom|homestay|resort)\s+\p{L}/iu.test(x) && !/menjemput|kepada/i.test(x))
}

// ---- Tajuk ----
const KAHWIN = /kahwin|nikah|walimatul|pengantin|resepsi|wedding/i
const TAJUK = /(?<![\p{L}])(?:\p{L}+['’]s\s+)?(?:majlis|kenduri|sambutan|mesyuarat|meeting|program|kursus|taklimat|tahlil|doa selamat|bacaan yasin|solat hajat|gotong[- ]?royong|akikah|aqiqah|cukur jambul|rumah terbuka|open house|makan malam|makan tengah hari|dinner|lunch|reunion|jamuan|temu ?janji|appointment|kelas|latihan|perjumpaan|hari (?:jadi|lahir|keluarga|sukan)|birthday(?: party)?|walimatul ?urus|pertunangan)(?![\p{L}])/iu
const BUKAN_TAJUK = /salam|assalam|bismillah|dengan |dear|kepada|menjemput|tuan|puan|dato|hai|hello|hi |tarikh|masa|tempat|lokasi|semua|undangan|jemputan|^\P{L}*$/iu
function tajuk(b: string[]): string | undefined {
  for (const s of b) {
    const m = s.match(TAJUK)
    if (!m) continue
    const lepas = potong(s.slice(m.index! + m[0].length).split(/[,(]/)[0]).split(' ').slice(0, 7).join(' ')
    return rapikan(m[0] + lepas)
  }
  const s = b.length > 1 ? b.find((x) => x.length >= 3 && x.length <= 60 && !/\d/.test(x) && !BUKAN_TAJUK.test(x)) : undefined
  return s && rapikan(s.replace(/^\P{L}+/u, ''))
}

// ---- Tarikh dan masa yang disebut santai ----
const HARI: [RegExp, number][] = [[/ahad|sunday/, 0], [/isnin|monday/, 1], [/selasa|tuesday/, 2], [/rabu|wednesday/, 3], [/khamis|thursday/, 4], [/jumaat|friday/, 5], [/sabtu|saturday/, 6]]
export function tarikhRelatif(teks: string, kini: Tarikh): Tarikh | undefined {
  const s = teks.toLowerCase()
  if (/\blusa\b/.test(s)) return tambahHari(kini, 2)
  if (/\b(?:esok|besok|tomorrow)\b/.test(s)) return tambahHari(kini, 1)
  if (/\b(?:hari|malam|petang|tengah ?hari)\s*(?:ini|ni)\b|\bharini\b|\b(?:today|tonight)\b/.test(s)) return kini
  const m = s.match(/\b(ahad|isnin|selasa|rabu|khamis|jumaat|sabtu|(?:sun|mon|tues|wednes|thurs|fri|satur)day)\b(\s+(?:minggu\s+)?depan)?/)
  if (!m) return
  const hari = hariKe(kini), n = (HARI.find(([r]) => r.test(m[1]))![1] - hari + 7) % 7
  // "Sabtu depan" ialah Sabtu minggu depan, bukan Sabtu minggu ini
  return tambahHari(kini, m[2] && ((hari + 6) % 7) + n <= 6 ? n + 7 : n)
}
function masaSantai(teks: string): string | undefined {
  const m = teks.match(/\b(?:pukul|pkl|kul|jam)\s*(\d{1,2})(?:\s*[.:]\s*(\d\d))?(?!\d)/i), w = teks.match(/(?<![\p{L}])(pagi|petang|ptg|malam|mlm|tonight|dinner)(?![\p{L}])/iu)?.[1]
  // "Pukul 8" sahaja tak cukup: biar kosong supaya orang pilih sendiri
  return m && w ? cariMasa(`${m[1]}.${m[2] ?? '00'} ${/^(?:tonight|dinner)$/i.test(w) ? 'malam' : w}`) : undefined
}

export function bacaMesej(mentah: string, kini: Tarikh): Mesej {
  const b = bersih(mentah), teks = b.join('\n'), isi = b.filter((x) => /[\p{L}\p{N}&]/u.test(x)), k = cariDariTeks(teks, kini)
  const relatif = k.mula ? undefined : tarikhRelatif(teks, kini)
  const hasil: Hasil = { nama: ((KAHWIN.test(teks) && k.nama) || tajuk(isi) || k.nama)?.slice(0, 80), mula: k.mula ?? relatif, tamat: k.tamat, masa: k.masa ?? masaSantai(teks), tempat: tempat(b)?.slice(0, 160) }
  return { hasil: Object.fromEntries(Object.entries(hasil).filter(([, v]) => v)), link: cariLink(mentah), relatif: !!relatif }
}

const PENTING = /rsvp|hubungi|contact|whats ?app|pakaian|dress ?code|(?<![\p{L}])(?:tema|bawa|tel|sahkan)(?![\p{L}])/iu, TELEFON = /(?:\+?6)?0\d{1,2}[\s-]?\d{3,4}[\s-]?\d{3,4}(?!\d)/
/** Rujukan daripada mesej: hanya yang tiada tempat lain dalam borang (nombor telefon, RSVP, pakaian dan link). Aktiviti, tarikh, masa dan tempat tak diulang. */
export const notaMesej = (s: string) => {
  const b = bersih(s), kekal = b.map((x, i) => PENTING.test(x) || TELEFON.test(x) || (/(?:rsvp|hubungi|pakaian|tema)\s*[:\-–]?$/i.test(b[i - 1] ?? '') && !!x))
  const baris = b.filter((x, i) => kekal[i] && x.length <= 160).map((x) => x.replace(/^[^\p{L}\p{N}+(]+/u, '')).filter(Boolean).slice(0, 5)
  return [...new Set(baris), ...cariLink(s).filter((l) => l.length <= 300).slice(0, 2)].join('\n').slice(0, 1000)
}
