// Cari nama, tarikh, masa dan tempat dalam QR atau teks kad jemputan. Hasilnya cadangan; orang semak sebelum simpan.
import { sah, tambahHari, type Tarikh } from './tarikh'

export type Hasil = { nama?: string; mula?: Tarikh; tamat?: Tarikh; masa?: string; tempat?: string; nota?: string }
export type IsiQR = { jenis: 'acara'; hasil: Hasil } | { jenis: 'pautan'; url: string } | { jenis: 'bayaran' } | { jenis: 'teks'; teks: string }

const dua = (n: number) => String(n).padStart(2, '0')
const kemas = (s: string) => s.replace(/\s+/g, ' ').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}).]+$/gu, '')
const buang = (h: Hasil): Hasil => Object.fromEntries(Object.entries(h).filter(([, v]) => v)) as Hasil

// ---- Tarikh ----
const NOMBOR_BULAN: Record<string, number> = { jan: 1, feb: 2, mac: 3, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, ogo: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, dis: 12, dec: 12 }
const B = '(jan(?:uari|uary)?|feb(?:ruari|ruary)?|mac|march|mar|april|apr|mei|may|june?|julai|july|jul|ogos|ogo|august|aug|september|sept?|oktober|october|okt|oct|nov(?:ember)?|dis(?:ember)?|dec(?:ember)?)'
const HB = '(\\d{1,2})\\s*(?:hb|st|nd|rd|th)?', PISAH = '[\\s.,|/\\-–]*'
const POLA: [RegExp, (m: RegExpMatchArray) => { t?: string; b: string | number; h: string; h2?: string }][] = [
  [/\b(\d{4})-(\d\d)-(\d\d)/, (m) => ({ t: m[1], b: +m[2], h: m[3] })],
  [new RegExp(`\\b${HB}\\s*(?:-|–|&|hingga|to)\\s*${HB}${PISAH}${B}\\b${PISAH}(\\d{4})?`, 'i'), (m) => ({ h: m[1], h2: m[2], b: m[3], t: m[4] })],
  [new RegExp(`\\b${HB}${PISAH}${B}\\b${PISAH}(\\d{4})?`, 'i'), (m) => ({ h: m[1], b: m[2], t: m[3] })],
  [new RegExp(`\\b${B}\\s*${HB}\\s*,?\\s*(\\d{4})`, 'i'), (m) => ({ b: m[1], h: m[2], t: m[3] })],
  [/\b(\d{1,2})\s*[./|\-–]\s*(\d{1,2})\s*[./|\-–]\s*(\d{4}|\d{2})\b/, (m) => ({ h: m[1], b: +m[2], t: m[3].length === 2 ? '20' + m[3] : m[3] })],
]
const BUKAN_ACARA = /rsvp|sebelum|selewat|before|sahkan|deadline/i

function bacaTarikh(baris: string, kini: Tarikh): { mula: Tarikh; tamat?: Tarikh; jumpa: string } | null {
  for (const [pola, ambil] of POLA) {
    const m = baris.match(pola)
    if (!m) continue
    const x = ambil(m), b = typeof x.b === 'number' ? x.b : NOMBOR_BULAN[x.b.slice(0, 3).toLowerCase()]
    const jadi = (t: string | number, h: string) => `${t}-${dua(b)}-${dua(+h)}`
    // Tiada tahun pada kad: ambil tarikh itu yang akan datang
    const t = x.t ?? (jadi(kini.slice(0, 4), x.h) >= kini ? kini.slice(0, 4) : +kini.slice(0, 4) + 1), mula = jadi(t, x.h)
    if (!sah(mula)) continue
    const tamat = x.h2 && jadi(t, x.h2)
    return { mula, tamat: tamat && sah(tamat) && tamat > mula ? tamat : undefined, jumpa: m[0] }
  }
  return null
}

// ---- Masa ----
const WAKTU = '(pagi|pg|tengah\\s*hari|tgh\\s*hari|t\\s*/\\s*hari|tghari|petang|ptg|malam|mlm|a\\.?m\\.?|p\\.?m\\.?)(?![a-z])'
const MASA = new RegExp(`(?:(\\d{1,2})(?:\\s*[.:]\\s*(\\d{2}))?\\s*(?:-|–|hingga|to)\\s*)?\\b(\\d{1,2})(?:\\s*[.:]\\s*(\\d{2}))?\\s*${WAKTU}`, 'i')
const jam24 = (j: number, w: string) => (/^(pagi|pg|a)/i.test(w) ? j % 12 : /^t/i.test(w) ? (j < 11 ? j + 12 : j) : /^ma?la?m/i.test(w) && j === 12 ? 0 : (j % 12) + 12)

export function cariMasa(teks: string): string | undefined {
  const m = teks.match(MASA)
  if (m && +m[3] >= 1 && +m[3] <= 12 && +(m[4] ?? 0) < 60) {
    const akhir = jam24(+m[3], m[5])
    // "11.00 - 4.00 petang": waktu pada hujung sahaja, jadi mula ialah pagi kalau tidak ia selepas tamat
    if (m[1] && +m[1] >= 1 && +m[1] <= 12 && +(m[2] ?? 0) < 60) { const j = jam24(+m[1], m[5]); return `${dua(j < akhir ? j : +m[1] % 12)}:${m[2] ?? '00'}` }
    return `${dua(akhir)}:${m[4] ?? '00'}`
  }
  const h = teks.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/)
  return h ? `${dua(+h[1])}:${h[2]}` : undefined
}

// ---- Tempat dan nama ----
const LABEL_TEMPAT = /^\W*(?:tempat|lokasi|venue|alamat|location|bertempat di)\b\s*[:\-–]?\s*/i
const NAMA_TEMPAT = /\b(dewan|hotel|hall|masjid|surau|restoran|restaurant|ballroom|banquet|convention|resort|homestay|kompleks|pusat|felda|kampung|kg\.?|taman|jalan|jln\.?|lot|no\.?\s*\d+)\b/i
const ALAMAT = /\b(jalan|jln|lorong|taman|kampung|kg|lot|bandar|johor|\d{5})\b|^no\.?\s*\d/i
const PASANGAN = /^(.{3,50}?)\s*(?:&|\+|\bdan\b|\bdengan\b|\bbersama\b)\s*(.{3,50})$/i
const TAJUK = /walimatul\s*urus|majlis\s+[^.,]{3,50}|kenduri\s+[^.,]{3,40}|hari\s+jadi|rumah\s+terbuka|akikah|aqiqah|wedding|birthday|reunion/i

/** HURUF BESAR semua dijadikan Huruf Besar di awal sahaja. */
export const rapikan = (s: string) => { const k = kemas(s), t = k === k.toUpperCase() && /\p{L}{4}/u.test(k) ? k.toLowerCase().replace(/(^|[\s(/-])\p{L}/gu, (x) => x.toUpperCase()) : k; return t.charAt(0).toUpperCase() + t.slice(1) }
/** Nama sendiri tanpa nama bapa. */
const pendekkan = (s: string) => rapikan(kemas(s).replace(/\s+(?:binti|bin|bte|bt|a\/l|a\/p)\.?\s.*$/i, ''))
const kata = (s: string) => s.toLowerCase().split(/\s+/)

function cariNama(baris: string[]): string | undefined {
  const satu: { i: number; a: string; b: string }[] = []
  baris.forEach((s, i) => {
    if (NAMA_TEMPAT.test(s) || /\d/.test(s) || /menjemput|mempersilakan|tuan|puan|dato|kehadiran|keluarga|\b(?:kami|anda|allah|rasa|doa|datang|sila|syukur)\b/i.test(s)) return
    const m = s.match(PASANGAN)
    if (m) satu.push({ i, a: m[1], b: m[2] })
    // Nama pengantin selalunya di baris berasingan dengan & di tengah
    else if (/^\W*(&|dan|dengan|bersama)\W*$/i.test(s) && baris[i - 1] && baris[i + 1] && !/keluarga/i.test(baris[i - 1] + baris[i + 1])) satu.push({ i, a: baris[i - 1], b: baris[i + 1] })
  })
  // Pasangan sebelum "menjemput" biasanya ibu bapa, jadi utamakan yang selepasnya
  const jemput = Math.max(-1, ...baris.map((s, i) => (/menjemput|mempersilakan|putera|puteri|anakanda|invite/i.test(s) ? i : -1)))
  const p = satu.find((x) => x.i > jemput) ?? satu[satu.length - 1]
  if (p) {
    const a = pendekkan(p.a), b = pendekkan(p.b)
    // Tajuk selalunya menyebut nama panggilan; pilih itu kalau ia memang orang yang sama
    const r = satu.map((x) => [pendekkan(x.a), pendekkan(x.b)]).find(([c, d]) => kata(c).every((k) => kata(a).includes(k)) && kata(d).every((k) => kata(b).includes(k))) ?? [a, b]
    return `Kenduri ${r[0]} & ${r[1]}`
  }
  const t = baris.map((s) => s.match(TAJUK)?.[0]).find(Boolean)
  return t && kemas(t)
}

function cariTempat(baris: string[]): string | undefined {
  let i = baris.findIndex((s) => LABEL_TEMPAT.test(s)), awal = i >= 0 ? baris[i].replace(LABEL_TEMPAT, '') : ''
  if (i >= 0 && !awal) awal = baris[++i] ?? ''
  if (!awal) { i = baris.findIndex((s) => NAMA_TEMPAT.test(s) && !/kepada|menjemput/i.test(s)); awal = i >= 0 ? baris[i] : '' }
  if (!awal) return
  const semua = [awal]
  for (let j = i + 1; j < i + 4 && baris[j] && ALAMAT.test(baris[j]) && !bacaTarikh(baris[j], '2000-01-01'); j++) semua.push(baris[j])
  return semua.map(kemas).filter(Boolean).join(', ').slice(0, 160)
}

export function cariDariTeks(teks: string, kini: Tarikh): Hasil {
  const baris = teks.split(/\r?\n/).map((s) => s.replace(/\s+/g, ' ').trim()).filter((s) => /[\p{L}\p{N}&]/u.test(s))
  const jumpa = baris.map((s) => (BUKAN_ACARA.test(s) ? null : bacaTarikh(s, kini)))
  const t = jumpa.find((x) => x && x.mula >= kini) ?? jumpa.find(Boolean)
  // Buang tarikh dahulu supaya 26.12.2026 tak dibaca sebagai masa
  const tanpa = baris.map((s, i) => (jumpa[i] ? s.replace(jumpa[i].jumpa, ' ') : s)).filter((s) => !BUKAN_ACARA.test(s)).join('\n')
  return buang({ nama: cariNama(baris)?.slice(0, 80), mula: t?.mula, tamat: t?.tamat, masa: cariMasa(tanpa), tempat: cariTempat(baris) })
}

// ---- QR ----
/** 20261226, 20261226T110000 atau 20261226T030000Z. Z ialah UTC, jadi tukar ke waktu Malaysia. */
function masaKalendar(s: string | undefined): { d: Tarikh; masa?: string } | null {
  const m = s?.match(/(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d\d(Z)?)?/)
  if (!m) return null
  const d = `${m[1]}-${m[2]}-${m[3]}`
  if (!sah(d)) return null
  if (!m[4]) return { d }
  if (!m[6]) return { d, masa: `${m[4]}:${m[5]}` }
  const my = new Date(Date.parse(`${d}T${m[4]}:${m[5]}:00Z`) + 8 * 36e5).toISOString()
  return { d: my.slice(0, 10), masa: my.slice(11, 16) }
}
const dariKalendar = (x: { nama?: string | null; mula?: string; tamat?: string; tempat?: string | null; nota?: string | null }): Hasil => {
  const a = masaKalendar(x.mula), z = masaKalendar(x.tamat)
  // Acara sepanjang hari dalam iCalendar tamat pada hari selepasnya
  const tamat = z && (z.masa ? z.d : tambahHari(z.d, -1))
  return buang({ nama: x.nama?.slice(0, 80), mula: a?.d, tamat: a && tamat && tamat > a.d ? tamat : undefined, masa: a?.masa, tempat: x.tempat?.slice(0, 160), nota: x.nota?.slice(0, 500) })
}

export function bacaQR(isi: string): IsiQR {
  const s = isi.trim()
  if (/BEGIN:(VEVENT|VCALENDAR)/i.test(s)) {
    const v = s.replace(/\r?\n[ \t]/g, ''), ambil = (k: string) => v.match(new RegExp(`^${k}(?:;[^:\\n]*)?:(.*)$`, 'im'))?.[1].trim().replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1')
    return { jenis: 'acara', hasil: dariKalendar({ nama: ambil('SUMMARY'), mula: ambil('DTSTART'), tamat: ambil('DTEND'), tempat: ambil('LOCATION'), nota: ambil('DESCRIPTION') }) }
  }
  if (/^000201/.test(s)) return { jenis: 'bayaran' } // DuitNow dan QR bayaran lain (EMV)
  if (/^(https?:\/\/|www\.)\S+$/i.test(s)) {
    const url = /^www/i.test(s) ? 'https://' + s : s
    try {
      const u = new URL(url), q = u.searchParams
      if (/(^|\.)google\.com$/.test(u.hostname) && u.pathname.startsWith('/calendar') && q.get('dates')) {
        const [mula, tamat] = q.get('dates')!.split('/')
        return { jenis: 'acara', hasil: dariKalendar({ nama: q.get('text'), mula, tamat, tempat: q.get('location'), nota: q.get('details') }) }
      }
      return { jenis: 'pautan', url: u.href }
    } catch { /* bukan alamat sah, anggap teks */ }
  }
  return { jenis: 'teks', teks: s }
}

/** Nama tempat dalam alamat penuh Google Maps, selepas link pendek dibuka. */
export const tempatPeta = (url: string): string | undefined => {
  try {
    const u = new URL(url), m = u.pathname.match(/^\/maps\/(?:place|search)\/([^/@]+)/)
    if (!/(^|\.)google\.[a-z.]{2,6}$/.test(u.hostname) || !u.pathname.startsWith('/maps')) return
    const t = m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : u.searchParams.get('query') ?? u.searchParams.get('q')
    return t && /\p{L}/u.test(t) ? t.slice(0, 160) : undefined // koordinat sahaja tak berguna sebagai nama tempat
  } catch { return undefined }
}
