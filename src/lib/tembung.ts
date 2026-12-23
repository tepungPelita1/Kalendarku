// Acara yang jatuh pada masa yang sama, merentas semua kalendar. Dikira dalam phone sahaja; ahli lain tak nampak hasilnya.
import { jatuh, type Acara } from './acara'
import { ahliAcara, peserta, saya } from './ahli'
import type { Kalendar } from './simpanan'
import { beza, tambahHari } from './tarikh'

/** Acara peribadi, atau acara kongsi yang orang ini sendiri ikut. */
const ikut = (a: Acara, kals: Kalendar[]) => a.kal === undefined || peserta(a, kals).includes(saya(ahliAcara(a, kals)) ?? '')
const minit = (m: string) => { const [j, n] = m.split(':').map(Number); return j * 60 + n }
const panjang = (a: Pick<Acara, 'mula' | 'tamat'>) => a.mula !== a.tamat

/** Acara lain orang ini yang harinya bertindih. */
export const hariSama = (a: Pick<Acara, 'id' | 'mula' | 'tamat'>, semua: Acara[], kals: Kalendar[]): Acara[] => {
  const hari = Array.from({ length: Math.min(366, beza(a.mula, a.tamat) + 1) }, (_, i) => tambahHari(a.mula, i))
  return semua.filter((b) => b.id !== a.id && ikut(b, kals) && hari.some((d) => jatuh(b, d)))
}
/** Bertembung: salah satu makan beberapa hari, atau masa kedua-duanya kurang dua jam jaraknya. */
export const bertembung = (a: Acara, semua: Acara[], kals: Kalendar[]): Acara[] => a.ulang || !ikut(a, kals) ? []
  : hariSama(a, semua, kals).filter((b) => !b.ulang && (panjang(a) || panjang(b) || (!!a.masa && !!b.masa && Math.abs(minit(a.masa) - minit(b.masa)) < 120)))
