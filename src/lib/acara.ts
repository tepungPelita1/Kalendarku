import { haribulan, hariDalamBulan, sah, ym, type Tarikh } from './tarikh'

export type Ulang = '' | 'bulan' | 'tahun'
/** kal = id kalendar yang berkongsi acara ini (0 = belum diketahui, lihat simpanan.ts); tiada = peribadi. oleh = siapa yang menambah; siapa = nama ahli yang ikut serta. Warna datang daripada ahli (lihat ahli.ts); `warna` hanya tinggalan versi lama. */
export type Acara = { id: string; nama: string; mula: Tarikh; tamat: Tarikh; masa: string; tempat: string; nota: string; ulang: Ulang; warna?: string; gambar?: string[]; kal?: number; oleh?: string; siapa?: string[] }
/** Bermula dengan masa, supaya gambar lama tanpa acara boleh dikenal pasti (lihat gambar.ts). */
export const idBaru = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2)

/** Tarikh 29, 30 atau 31 jatuh pada hari terakhir kalau bulan itu lebih pendek. */
const samaHari = (d: Tarikh, asal: Tarikh) => haribulan(d) === Math.min(haribulan(asal), hariDalamBulan(ym(d)).length)

export const jatuh = (a: Acara, d: Tarikh) => {
  if (d < a.mula) return false
  if (a.ulang === 'bulan') return samaHari(d, a.mula)
  if (a.ulang === 'tahun') return d.slice(5, 7) === a.mula.slice(5, 7) && samaHari(d, a.mula)
  return d <= a.tamat
}
export const acaraPada = (d: Tarikh, semua: Acara[]) => semua.filter((a) => jatuh(a, d)).sort((a, b) => a.masa.localeCompare(b.masa) || a.nama.localeCompare(b.nama))

/** Pulangkan mesej ralat, atau acara yang sudah dikemas. */
export function semak(x: Omit<Acara, 'id'> & { id?: string }): { ralat: string } | { acara: Acara } {
  const nama = x.nama.trim()
  if (!nama) return { ralat: 'Isi aktiviti dahulu.' }
  if (!sah(x.mula)) return { ralat: 'Pilih tarikh.' }
  const tamat = x.ulang || !x.tamat ? x.mula : x.tamat
  if (!sah(tamat) || tamat < x.mula) return { ralat: 'Tarikh tamat mesti selepas tarikh mula.' }
  return { acara: { id: x.id || idBaru(), nama, mula: x.mula, tamat, masa: x.masa, tempat: x.tempat.trim(), nota: x.nota.trim(), ulang: x.ulang, gambar: x.gambar?.length ? x.gambar : undefined, kal: x.kal, oleh: x.oleh, siapa: x.kal !== undefined && x.siapa?.length ? x.siapa : undefined } }
}

/** Alamat Google Maps untuk acara. Link peta dari QR kad lebih tepat daripada carian nama, jadi ia didahulukan. */
export const peta = (tempat: string, nota: string) =>
  nota.match(/https:\/\/(?:maps\.app\.goo\.gl\/|goo\.gl\/maps\/|maps\.google\.com\/|(?:www\.)?google\.com(?:\.my)?\/maps[/?]|share\.google\/)[^\s<>()]+/)?.[0] ??
  (tempat.trim() && 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(tempat.trim()))

export const bacaMasa = (t: string) => {
  if (!t) return ''
  const [j, m] = t.split(':').map(Number)
  return (j % 12 || 12) + (m ? '.' + String(m).padStart(2, '0') : '') + (j < 12 ? ' pagi' : j < 14 ? ' tengah hari' : j < 19 ? ' petang' : ' malam')
}
