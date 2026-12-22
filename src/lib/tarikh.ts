// Semua tarikh ialah string YYYY-MM-DD. Kiraan guna UTC supaya timezone phone tak mengubah hari.
export type Tarikh = string
export const BULAN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember']
export const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu']

const HARI_MS = 864e5
const ms = (d: Tarikh) => Date.parse(d + 'T00:00:00Z')
const dari = (n: number): Tarikh => new Date(n).toISOString().slice(0, 10)
const dua = (n: number) => String(n).padStart(2, '0')

const formatMY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kuala_Lumpur', year: 'numeric', month: '2-digit', day: '2-digit' })
export const hariIni = (kini = new Date()): Tarikh => formatMY.format(kini)

export const sah = (d: unknown): d is Tarikh => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(ms(d)) && dari(ms(d)) === d
export const tambahHari = (d: Tarikh, n: number) => dari(ms(d) + n * HARI_MS)
export const beza = (a: Tarikh, b: Tarikh) => Math.round((ms(b) - ms(a)) / HARI_MS)
export const hariKe = (d: Tarikh) => new Date(ms(d)).getUTCDay()
export const haribulan = (d: Tarikh) => +d.slice(8)
export const ym = (d: Tarikh) => d.slice(0, 7)
export const tahunBulan = (tahun: number, bulan: number) => `${tahun}-${dua(bulan)}`
export const geserBulan = (b: string, n: number) => { const [t, m] = b.split('-').map(Number); return new Date(Date.UTC(t, m - 1 + n, 1)).toISOString().slice(0, 7) }

/** Setiap hari dalam bulan "YYYY-MM". */
export const hariDalamBulan = (b: string): Tarikh[] => {
  const [t, m] = b.split('-').map(Number)
  return Array.from({ length: new Date(Date.UTC(t, m, 0)).getUTCDate() }, (_, i) => `${b}-${dua(i + 1)}`)
}

/** Minggu bermula Isnin. Baris 0 ialah Isnin, 5 dan 6 ialah hujung minggu. */
export const MINGGU = [1, 2, 3, 4, 5, 6, 0]
export const barisHari = (d: Tarikh) => (hariKe(d) + 6) % 7
export const hujungMinggu = (d: Tarikh) => barisHari(d) > 4

/** Ahad jadi Ahd, macam dalam grid. */
export const hariPendek = (i: number) => (i ? HARI[i].slice(0, 3) : 'Ahd')
export const pendek = (d: Tarikh) => `${haribulan(d)} ${BULAN[+d.slice(5, 7) - 1]}`
export const panjang = (d: Tarikh) => `${HARI[hariKe(d)]}, ${pendek(d)} ${d.slice(0, 4)}`
export const tempoh = (a: Tarikh, z: Tarikh) => `${ym(a) === ym(z) ? haribulan(a) : pendek(a)} hingga ${pendek(z)} (${beza(a, z) + 1} hari)`

/** Kedua-dua hujung disebut dengan nama harinya: "Rab 23 hingga Kha 24 Dis (2 hari)". */
export const duaHari = (a: Tarikh, z: Tarikh) => {
  const n = (d: Tarikh, penuh: boolean) => `${hariPendek(hariKe(d))} ${haribulan(d)}${penuh ? ' ' + BULAN[+d.slice(5, 7) - 1].slice(0, 3) : ''}`
  return `${n(a, ym(a) !== ym(z))} hingga ${n(z, true)} (${beza(a, z) + 1} hari)`
}

const jamMalaysia = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Kuala_Lumpur' })
export const ucapan = (t = new Date()) => { const j = +jamMalaysia.format(t); return 'Selamat ' + (j < 12 ? 'pagi' : j < 14 ? 'tengah hari' : j < 19 ? 'petang' : 'malam') }
