import { useLayoutEffect, useRef } from 'preact/hooks'
import type { Acara } from '../lib/acara'
import { warnaAcara } from '../lib/ahli'
import { pelekat } from '../lib/pelekat'
import type { Kalendar } from '../lib/simpanan'
import { tempoh } from '../lib/tarikh'
import { tenang } from './gerak'
import { Lembar } from './Lukisan'
import { Pelekat } from './Pelekat'

/** Acara yang baru disimpan. n bertambah setiap kali, supaya popup bermula semula kalau orang simpan dua kali berturut-turut. hinggap = helaiannya sedang terbang masuk ke tarikhnya. */
export type Siap = { n: number; a: Acara; baru: boolean; hinggap: boolean }
/** ms popup ditunjuk sebelum terbang, dan ms sehingga riak pada tarikhnya habis. */
export const TUNJUK = 2800, HINGGAP = 1100
const TERBANG = 480

/** Cop bulat bertepi gerigi. */
const COP = Array.from({ length: 96 }, (_, i) => { const t = (i / 96) * 2 * Math.PI, r = 11.4 + 0.9 * Math.cos(12 * t); return `${(13 + r * Math.cos(t)).toFixed(2)} ${(13 + r * Math.sin(t)).toFixed(2)}` }).join('L')
/** Cebisan kertas: x dan y ialah tempat ia sampai sebelum jatuh. Tetap, supaya sama setiap kali. */
const CEBIS = Array.from({ length: 26 }, (_, i) => { const t = (i * 137.5 * Math.PI) / 180, r = 95 + ((i * 53) % 70); return { x: Math.round(Math.cos(t) * r), y: Math.round(Math.sin(t) * r * 0.85 - 45), p: (i * 97) % 540 + 180, l: (i % 5) * 25 } })
const BINTANG = [[-122, -92, 26], [118, -112, 20], [134, 12, 16], [-138, 26, 14]]

/** Popup selepas acara disimpan: helaian kalendar jatuh, pelekat dan cop ditampal, reben kertas terpercik, kemudian helaian itu terbang masuk ke tarikhnya. */
export function Berjaya({ s: { a, baru, hinggap }, kals }: { s: Siap; kals: Kalendar[] }) {
  const w = warnaAcara(a, kals), warna = [w[0], '#ffd12b', w[w.length - 1], '#1257b0', '#c8141c'], kad = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!hinggap || tenang()) return
    const e = kad.current!
    e.style.animation = 'none' // kalau orang menekan semasa ia masih jatuh, ukur tempat duduknya yang sebenar
    const k = e.getBoundingClientRect(), pentas = document.querySelector('.pentas')!.getBoundingClientRect()
    const t = document.querySelector('.tarikh > .pelekat.siap')?.getBoundingClientRect(), cara = { duration: TERBANG, fill: 'forwards' as const }
    // Tarikhnya tak nampak, contohnya sudah diskrol atau di paparan Tahun: popup pudar di tempatnya
    if (!t || t.top < pentas.top || t.bottom > pentas.bottom) { e.animate([{ opacity: 1 }, { opacity: 0, scale: 0.9 }], { ...cara, duration: 220 }); return }
    const x = t.left + t.width / 2 - k.left - k.width / 2, y = t.top + t.height / 2 - k.top - k.height / 2
    e.animate([{ translate: '0 0', scale: 1, opacity: 1, easing: 'ease-out' }, { translate: '0 -14px', scale: 1.05, opacity: 1, offset: 0.22, easing: 'cubic-bezier(.5, 0, .8, .5)' }, { translate: `${x * 0.9}px ${y * 0.9}px`, scale: 0.16, opacity: 1, offset: 0.92 }, { translate: `${x}px ${y}px`, scale: 0.08, opacity: 0 }], cara)
  }, [hinggap])
  return (
    <div class={'berjaya' + (hinggap ? ' hinggap' : '')}>
      <i class="redup" />
      <div class="pusat">
        <i class="sinar" />
        {CEBIS.map((c, i) => <i key={i} class={'cebis' + (i % 4 === 3 ? ' gulung' : i % 3 ? '' : ' panjang')} style={{ '--x': `${c.x}px`, '--y': `${c.y}px`, '--p': `${c.p}deg`, '--l': `${c.l}ms`, '--w': warna[i % warna.length] }} />)}
        {BINTANG.map(([x, y, s], i) => <svg key={i} class="kilau" viewBox="0 0 24 24" aria-hidden="true" style={{ left: `calc(50% + ${x}px)`, top: `calc(50% + ${y}px)`, width: `${s}px`, '--l': `${i * 110}ms`, fill: warna[(i + 1) % warna.length] }}><path d="M12 0C13 8 16 11 24 12 16 13 13 16 12 24 11 16 8 13 0 12 8 11 11 8 12 0Z" /></svg>)}
        <div class="kad-berjaya" ref={kad}>
          <span class="helai-berjaya">
            <Lembar d={a.mula} />
            <Pelekat jenis={pelekat(a.nama)} warna={w} />
            <svg class="cop-siap" viewBox="0 0 26 26" aria-hidden="true"><path class="gerigi" d={`M${COP}Z`} /><path class="betul" pathLength={1} d="M7.700 13.500l3.800 3.800L18.600 9.300" /></svg>
          </span>
          <b class="reben-berjaya" style={{ background: w[0] }}>{baru ? 'Berjaya disimpan' : 'Berjaya dikemas kini'}</b>
          <span class="nama">{a.nama}</span>
          {a.mula !== a.tamat && <small>{tempoh(a.mula, a.tamat)}</small>}
        </div>
      </div>
    </div>
  )
}
