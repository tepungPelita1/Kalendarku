import { beza, tambahHari, type Tarikh } from './tarikh'

export type AwalBulan = { mula: Tarikh; tahun: number; bulan: number }
export type TarikhIslam = { hari: number; bulan: number; tahun: number }
export const BULAN_ISLAM = ['Muharam', 'Safar', 'Rabiulawal', 'Rabiulakhir', 'Jamadilawal', 'Jamadilakhir', 'Rejab', 'Syaaban', 'Ramadan', 'Syawal', 'Zulkaedah', 'Zulhijah']
export const ISLAM_PENDEK = ['Muh', 'Saf', 'R.Aw', 'R.Ak', 'J.Aw', 'J.Ak', 'Rej', 'Sya', 'Ram', 'Syw', 'Zkh', 'Zhj']

const format = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' })
const kira = (d: Tarikh): TarikhIslam => {
  const p = Object.fromEntries(format.formatToParts(new Date(d + 'T00:00:00Z')).map((x) => [x.type, x.value]))
  return { hari: +p.day, bulan: +p.month, tahun: +(p.year ?? p.relatedYear) }
}

/** Umm al-Qura, kecuali bulan yang ada tarikh mula rasmi Malaysia. */
export const islam = (d: Tarikh, rasmi: AwalBulan[]): TarikhIslam => {
  const mula = (t: TarikhIslam, asal: Tarikh) => rasmi.find((x) => x.tahun === t.tahun && x.bulan === t.bulan)?.mula ?? asal
  const jadi = (t: TarikhIslam, m: Tarikh) => ({ hari: beza(m, d) + 1, bulan: t.bulan, tahun: t.tahun })
  const k = kira(d), asal = tambahHari(d, 1 - k.hari), m = mula(k, asal)
  if (d < m) {
    const s = kira(tambahHari(asal, -1))
    return jadi(s, mula(s, tambahHari(asal, -s.hari)))
  }
  const depan = kira(tambahHari(asal, 29)).hari === 1 ? tambahHari(asal, 29) : tambahHari(asal, 30), n = kira(depan), md = mula(n, depan)
  return d >= md ? jadi(n, md) : jadi(k, m)
}

export type BulanKhas = { kelas: 'ramadan' | 'syawal'; nama: string; mula: Tarikh; tamat: Tarikh }
/** Ramadan dan Syawal yang menyentuh bulan ini. Hari pertama, tengah dan terakhir sudah meliputi semua bulan Islam di dalamnya. */
export const bulanKhas = (hari: Tarikh[], rasmi: AwalBulan[]): BulanKhas[] => {
  const k: BulanKhas[] = []
  for (const d of [hari[0], hari[14], hari[hari.length - 1]]) {
    const h = islam(d, rasmi), mula = tambahHari(d, 1 - h.hari)
    if ((h.bulan !== 9 && h.bulan !== 10) || k.some((x) => x.mula === mula)) continue
    const tamat = tambahHari(mula, islam(tambahHari(mula, 29), rasmi).bulan === h.bulan ? 29 : 28)
    k.push({ kelas: h.bulan === 9 ? 'ramadan' : 'syawal', nama: `Bulan ${BULAN_ISLAM[h.bulan - 1]} ${h.tahun}`, mula, tamat })
  }
  return k
}
