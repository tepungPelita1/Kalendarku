// Siapa ikut serta dalam satu acara, dan warna mereka. Setiap ahli ada satu warna tetap; orang tak boleh memilihnya.
import type { Acara } from './acara'
import type { Ahli } from './simpanan'

/** Tiga yang pertama disemak supaya boleh dibezakan oleh orang rabun warna. Merah, kuning dan biru dielak: ia milik cuti, cuti sekolah dan hari ini. */
export const WARNA = ['#7440c9', '#00856b', '#c0560a', '#c21a72', '#6b5a10', '#3d5673', '#8a3324', '#4d6b1f']
const TIADA = '#5d575d' // bekas ahli

export const warnaAhli = (nama: string, ahli: Ahli[] = []) => {
  const i = ahli.findIndex((x) => x.nama === nama)
  return i < 0 ? TIADA : WARNA[(ahli[i].warna ?? i) % WARNA.length]
}
const saya = (ahli?: Ahli[]) => ahli?.find((x) => x.saya)?.nama

/** Nama ahli yang ikut serta, ikut susunan ahli. Kosong untuk acara peribadi. Tanpa `oleh`, ia baru dibuat di phone ini dan belum dihantar. */
export const peserta = (a: Acara, ahli?: Ahli[]): string[] => {
  if (!a.kongsi || !ahli) return []
  const s = a.siapa?.length ? a.siapa : [a.oleh ?? saya(ahli) ?? ''], ke = (n: string) => { const i = ahli.findIndex((x) => x.nama === n); return i < 0 ? ahli.length : i }
  return [...new Set(s)].filter(Boolean).sort((x, y) => ke(x) - ke(y))
}
export const warnaAcara = (a: Acara, ahli?: Ahli[]): string[] => {
  const p = peserta(a, ahli), s = saya(ahli)
  return p.length ? [...new Set(p.map((n) => warnaAhli(n, ahli)))] : [s ? warnaAhli(s, ahli) : WARNA[0]]
}
/** Latar satu warna, atau dibahagi sama rata kalau beberapa orang ikut serta. */
export const latar = (w: string[]) => (w.length < 2 ? w[0] : `linear-gradient(115deg, ${w.map((c, i) => `${c} ${(i * 100) / w.length}% ${((i + 1) * 100) / w.length}%`).join(', ')})`)
