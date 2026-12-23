// Perlawanan pasukan dalam server/pasukan.json. Server menyemak laman rasmi (server/bola.py) dan menulis /bola.json; salinan dalam app dipakai sebelum itu dan semasa tiada internet.
import PASUKAN from '../../server/pasukan.json'
import asal from '../data/bola.json'
import { sah, type Tarikh } from './tarikh'

/** masa kosong = belum disahkan. rumah null = stadium neutral atau belum disahkan. */
export type Bola = { tarikh: Tarikh; masa: string; lawan: string; piala: string; rumah: boolean | null; tempat: string }
export type JadualBola = { pasukan: string; disemak: string; perlawanan: Bola[] }

export const LOGO = '/art/pasukan.png', LOGO_KECIL = '/art/pasukan-kecil.png'
export { PASUKAN }

const K = 'kalendarku.bola'
const teks = (x: unknown, had: number) => typeof x === 'string' && x.length <= had
const bolaSah = (b: Bola) => !!b && sah(b.tarikh) && (b.masa === '' || /^\d\d:\d\d$/.test(b.masa)) && teks(b.lawan, 60) && !!b.lawan && teks(b.piala, 40) && teks(b.tempat, 160) && [true, false, null].includes(b.rumah)

/** null kalau bukan jadual yang boleh dipakai, contohnya halaman ralat atau jadual pasukan sebelum ini. */
export const bacaBola = (x: unknown): JadualBola | null => {
  const j = x as JadualBola | null
  if (!j || typeof j !== 'object' || j.pasukan !== PASUKAN.nama || typeof j.disemak !== 'string' || Number.isNaN(Date.parse(j.disemak)) || !Array.isArray(j.perlawanan)) return null
  const p = j.perlawanan.filter(bolaSah)
  return p.length ? { pasukan: j.pasukan, disemak: j.disemak, perlawanan: p } : null
}
const baru = (a: JadualBola, b: JadualBola | null) => (b && Date.parse(b.disemak) > Date.parse(a.disemak) ? b : a)

export const muatBola = (): JadualBola => {
  let s: unknown = null
  try { s = JSON.parse(localStorage.getItem(K) ?? 'null') } catch { /* guna salinan dalam app */ }
  return baru(bacaBola(asal)!, bacaBola(s))
}
/** Jadual terbaru dari server, atau yang ada kalau gagal. */
export const ambilBola = async (ada: JadualBola): Promise<JadualBola> => {
  try {
    const j = baru(ada, bacaBola(await (await fetch('/bola.json')).json()))
    if (j !== ada) localStorage.setItem(K, JSON.stringify(j))
    return j
  } catch { return ada }
}
