import type { RefObject } from 'preact'
import { cutiPada } from '../lib/cuti'
import { jalur, kawasan, petak, type Sumber } from '../lib/kandungan'
import { BULAN, HARI, haribulan, hariDalamBulan, tahunBulan, type Tarikh } from '../lib/tarikh'
import { belumAda } from './Bulan'
import { useLuncur } from './gerak'
import { Bentuk, Ikon } from './Lukisan'

type Props = Pick<Sumber, 'data' | 'tetapan'> & { tahun: number; awal: number; kini: Tarikh; setTahun(t: number): void; buka(b: string): void; bukaPanjang(): void; halaman: RefObject<HTMLElement | null> }

export function Tahun({ tahun, awal, kini, data, tetapan, setTahun, buka, bukaPanjang, halaman }: Props) {
  const helai = useLuncur(tahun, () => halaman.current!)
  // Di sini ada ruang untuk enam lajur, jadi minggu keenam kekal di kanan
  const letak = (d: Tarikh) => { const p = petak(d); return p.lajur === 0 && haribulan(d) > 28 ? { ...p, lajur: 5 } : p }
  const satuHari = (d: Tarikh) => {
    const p = letak(d), j = tetapan.sekolah && jalur(d, data)
    const kelas = [cutiPada(d, data).length ? 'cuti' : !p.baris && 'ahad', j && 'jalur', j && j.atas && 'a', j && j.bawah && 'z', d === kini && 'kini']
    return <span key={d} class={kelas.filter(Boolean).join(' ')} style={{ gridRow: p.baris + 1, gridColumn: p.lajur + 2 }}><span>{haribulan(d)}</span></span>
  }
  return (
    <main class="skrin tahun" ref={halaman}>
      <div class="geser">
      <button class="panah" aria-label="Tahun sebelum" disabled={tahun <= awal} onClick={() => setTahun(tahun - 1)}><Ikon nama="kiri" /></button>
      <button class="panah depan" aria-label="Tahun seterusnya" onClick={() => setTahun(tahun + 1)}><Ikon nama="kanan" /></button>
      <div class="helai" key={tahun} ref={helai as RefObject<HTMLDivElement>}>
        <h1><span class="krayon">{tahun}</span><img src="/art/sep.png" alt="" /></h1>
      {data.tahun.has(tahun) ? <>
        <div class="petunjuk"><span><i class="cuti" />Cuti umum</span>{tetapan.sekolah && <span><i class="sekolah" />Cuti sekolah</span>}{tetapan.islam && <><span><i class="ramadan" />Ramadan</span><span><i class="syawal" />Syawal</span></>}</div>
        <button class="pil" onClick={bukaPanjang}>Senarai cuti panjang</button>
      </> : <p class="tiada">{belumAda(tahun)}</p>}
      <div class="dua-belas">
        {BULAN.map((nama, i) => {
          const b = tahunBulan(tahun, i + 1)
          return (
            <button key={b} aria-label={`${nama} ${tahun}`} onClick={() => buka(b)}>
              <span class="nama"><Bentuk bulan={i + 1} />{nama}</span>
              <span class="mini">
                {HARI.map((h, j) => <span key={h} class={'huruf' + (j ? '' : ' ahad')} style={{ gridRow: j + 1, gridColumn: 1 }}>{h[0]}</span>)}
                {kawasan(b, { data, tetapan }, letak).map((k) => <i key={k.d} class={`kawasan ${k.kelas} ${k.sudut}`} style={{ gridRow: k.baris + 1, gridColumn: k.lajur + 2 }} />)}
                {hariDalamBulan(b).map(satuHari)}
              </span>
            </button>
          )
        })}
      </div>
      </div>
      </div>
    </main>
  )
}
