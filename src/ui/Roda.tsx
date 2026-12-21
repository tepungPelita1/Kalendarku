import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { BULAN, hariDalamBulan, tahunBulan, type Tarikh } from '../lib/tarikh'
import { tenang } from './gerak'

const TINGGI = 44 // sama dengan .lajur > div dalam gaya.css
const dua = (n: number) => String(n).padStart(2, '0')

/** Satu lajur yang dipusing. Nilai bertukar terus semasa ia berpusing, jadi Simpan sentiasa dapat apa yang nampak. */
function Lajur({ label, pilihan, nilai, ubah }: { label: string; pilihan: string[]; nilai: number; ubah(i: number): void }) {
  const r = useRef<HTMLDivElement>(null), akhir = useRef(-1)
  // Hanya gerakkan lajur bila nilainya ditukar dari luar, supaya ia tak melawan jari
  useLayoutEffect(() => { if (akhir.current !== nilai) { akhir.current = nilai; r.current!.scrollTop = nilai * TINGGI } }, [nilai, pilihan.length])
  const pergi = (i: number) => { if (i >= 0 && i < pilihan.length) r.current!.scrollTo({ top: i * TINGGI, behavior: tenang() ? 'instant' : 'smooth' }) }
  return (
    <div ref={r} class="lajur" role="spinbutton" tabIndex={0} aria-label={label} aria-valuenow={nilai + 1} aria-valuemin={1} aria-valuemax={pilihan.length} aria-valuetext={pilihan[nilai]}
      onScroll={() => { const i = Math.max(0, Math.min(pilihan.length - 1, Math.round(r.current!.scrollTop / TINGGI))); if (i !== akhir.current) { akhir.current = i; ubah(i) } }}
      onKeyDown={(e) => { const n = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (n) { e.preventDefault(); pergi(nilai + n) } }}>
      {pilihan.map((p, i) => <div key={p} class={i === nilai ? 'dipilih' : ''} onClick={() => pergi(i)}>{p}</div>)}
    </div>
  )
}

export function RodaTarikh({ nilai, ubah }: { nilai: Tarikh; ubah(d: Tarikh): void }) {
  const [t, m, h] = nilai.split('-').map(Number)
  // Hari yang dimahukan diingat, supaya 31 yang melintas Februari tak kekal menjadi 28
  const mau = useRef({ t, m, h }).current
  const [tahun] = useState(() => { const a = Math.min(t, 2026), z = Math.max(t, new Date().getFullYear() + 10); return Array.from({ length: z - a + 1 }, (_, i) => a + i) })
  const hujung = (t: number, m: number) => hariDalamBulan(tahunBulan(t, m)).length
  const tukar = (x: Partial<typeof mau>) => { Object.assign(mau, x); ubah(`${mau.t}-${dua(mau.m)}-${dua(Math.min(mau.h, hujung(mau.t, mau.m)))}`) }
  return (
    <div class="roda tarikh-roda" role="group" aria-label="Pusing untuk pilih tarikh">
      <Lajur label="Hari" pilihan={Array.from({ length: hujung(t, m) }, (_, i) => String(i + 1))} nilai={h - 1} ubah={(i) => tukar({ h: i + 1 })} />
      <Lajur label="Bulan" pilihan={BULAN} nilai={m - 1} ubah={(i) => tukar({ m: i + 1 })} />
      <Lajur label="Tahun" pilihan={tahun.map(String)} nilai={t - tahun[0]} ubah={(i) => tukar({ t: tahun[i] })} />
    </div>
  )
}

export function RodaMasa({ nilai, ubah }: { nilai: string; ubah(m: string): void }) {
  const [j, m] = nilai.split(':').map(Number), kini = useRef({ jam: j % 12, minit: m, petang: j >= 12 }).current
  // Setiap 5 minit, dan minit asal kalau kad menyebut masa seperti 11.07
  const [minit] = useState(() => [...new Set([...Array.from({ length: 12 }, (_, i) => i * 5), m])].sort((a, b) => a - b))
  const tukar = (x: Partial<typeof kini>) => { Object.assign(kini, x); ubah(`${dua(kini.jam + (kini.petang ? 12 : 0))}:${dua(kini.minit)}`) }
  return (
    <div class="roda" role="group" aria-label="Pusing untuk pilih masa">
      <Lajur label="Jam" pilihan={Array.from({ length: 12 }, (_, i) => String(i || 12))} nilai={j % 12} ubah={(i) => tukar({ jam: i })} />
      <Lajur label="Minit" pilihan={minit.map(dua)} nilai={minit.indexOf(m)} ubah={(i) => tukar({ minit: minit[i] })} />
      <Lajur label="Pagi atau petang" pilihan={['pagi', 'petang']} nilai={j < 12 ? 0 : 1} ubah={(i) => tukar({ petang: i === 1 })} />
    </div>
  )
}
