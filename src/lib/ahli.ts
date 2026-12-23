// Siapa ikut serta dalam satu acara, dan warna mereka. Setiap ahli ada satu warna tetap; orang tak boleh memilihnya.
import type { Acara } from './acara'
import type { Ahli, Kalendar } from './simpanan'

/** Tiga yang pertama disemak supaya boleh dibezakan oleh orang rabun warna. Merah, kuning dan biru dielak: ia milik cuti, cuti sekolah dan hari ini. */
export const WARNA = ['#7440c9', '#00856b', '#c0560a', '#c21a72', '#6b5a10', '#3d5673', '#8a3324', '#4d6b1f']
const TIADA = '#5d575d' // bekas ahli

export const warnaAhli = (nama: string, ahli: Ahli[] = []) => {
  const i = ahli.findIndex((x) => x.nama === nama)
  return i < 0 ? TIADA : WARNA[(ahli[i].warna ?? i) % WARNA.length]
}
/** Warna muda untuk latar tiket. */
export const muda = (w: string) => `color-mix(in srgb, ${w} 13%, #fff)`
export const saya = (ahli?: Ahli[]) => ahli?.find((x) => x.saya)?.nama
/** Nama dan warna ikut kalendar acara itu, kerana dua kalendar boleh ada orang yang sama nama. */
export const ahliAcara = (a: Acara, kals: Kalendar[] = []) => kals.find((k) => k.id === a.kal)?.ahli

/** Nama ahli yang ikut serta, ikut susunan ahli. Kosong untuk acara peribadi. Tanpa `oleh`, ia baru dibuat di phone ini dan belum dihantar. */
export const peserta = (a: Acara, kals?: Kalendar[]): string[] => {
  const ahli = ahliAcara(a, kals)
  if (!ahli) return []
  const s = a.siapa?.length ? a.siapa : [a.oleh ?? saya(ahli) ?? ''], ke = (n: string) => { const i = ahli.findIndex((x) => x.nama === n); return i < 0 ? ahli.length : i }
  return [...new Set(s)].filter(Boolean).sort((x, y) => ke(x) - ke(y))
}
/** Acara peribadi guna warna orang ini dalam kalendar pertamanya. */
export const warnaAcara = (a: Acara, kals?: Kalendar[]): string[] => {
  const p = peserta(a, kals), ahli = p.length ? ahliAcara(a, kals) : kals?.[0]?.ahli, s = saya(ahli)
  return p.length ? [...new Set(p.map((n) => warnaAhli(n, ahli)))] : [s ? warnaAhli(s, ahli) : WARNA[0]]
}
