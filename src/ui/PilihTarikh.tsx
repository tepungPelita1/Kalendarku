import { useState } from 'preact/hooks'
import { petak } from '../lib/kandungan'
import { BULAN, geserBulan, haribulan, hariDalamBulan, hariPendek, hujungMinggu, MINGGU, panjang, ym, type Tarikh } from '../lib/tarikh'
import { Ikon } from './Lukisan'

const nama = (b: string) => `${BULAN[+b.slice(5) - 1]} ${b.slice(0, 4)}`
/** Kalendar kecil untuk pilih tarikh, dengan susunan yang sama macam kalendar utama. Hari antara mula dan tamat bersambung. */
export function PilihTarikh({ mula, tamat, mana, kini, pilih }: { mula: Tarikh; tamat: Tarikh; mana: 'mula' | 'tamat'; kini: Tarikh; pilih(d: Tarikh): void }) {
  const [b, setB] = useState(ym((mana === 'mula' ? mula : tamat) || kini)), hari = hariDalamBulan(b)
  const [pilihan] = useState(() => { const a = [b, ym(kini)].sort()[0]; return Array.from({ length: 132 }, (_, i) => geserBulan(a, i)) }) // sebelas tahun
  const semua = pilihan.includes(b) ? pilihan : [b, ...pilihan].sort(), awal = mana === 'tamat' ? mula : ''
  return (
    <div class="pilih-tarikh" role="group" aria-label={mana === 'mula' ? 'Pilih tarikh mula' : 'Pilih tarikh tamat'}>
      <div class="bulan-pilih">
        <button type="button" aria-label="Bulan sebelum" disabled={!!awal && b <= ym(awal)} onClick={() => setB(geserBulan(b, -1))}><Ikon nama="kiri" /></button>
        <label><span aria-hidden="true">{nama(b)}</span><select aria-label="Bulan dan tahun" value={b} onChange={(e) => setB(e.currentTarget.value)}>{semua.map((x) => <option key={x} value={x} disabled={!!awal && x < ym(awal)}>{nama(x)}</option>)}</select></label>
        <button type="button" aria-label="Bulan seterusnya" onClick={() => setB(geserBulan(b, 1))}><Ikon nama="kanan" /></button>
      </div>
      <div class="grid-pilih">
        {MINGGU.map((h, i) => <span key={h} class={i > 4 ? 'cuti-minggu' : ''} style={{ gridRow: i + 1 }}>{hariPendek(h)}</span>)}
        {hari.map((d) => {
          const p = petak(d), dalam = !!mula && d >= mula && d <= tamat
          const kelas = [hujungMinggu(d) && 'cuti-minggu', dalam && 'antara', dalam && (d === mula || !p.baris || haribulan(d) === 1) && 'a', dalam && (d === tamat || p.baris === 6 || haribulan(d) === hari.length) && 'z', d === kini && 'kini']
          return <button key={d} type="button" class={kelas.filter(Boolean).join(' ')} aria-label={panjang(d)} aria-pressed={d === mula || d === tamat} disabled={!!awal && d < awal} style={{ gridRow: p.baris + 1, gridColumn: p.lajur + 2 }} onClick={() => pilih(d)}><span>{haribulan(d)}</span></button>
        })}
      </div>
    </div>
  )
}
