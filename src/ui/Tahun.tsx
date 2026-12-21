import { cutiPada } from '../lib/cuti'
import { jalur, petak, type Sumber } from '../lib/kandungan'
import { BULAN, HARI, haribulan, hariDalamBulan, tahunBulan, type Tarikh } from '../lib/tarikh'
import { belumAda } from './Bulan'
import { Bentuk, Ikon } from './Lukisan'

type Props = Pick<Sumber, 'data' | 'tetapan'> & { tahun: number; awal: number; kini: Tarikh; setTahun(t: number): void; buka(b: string): void; bukaPanjang(): void }

export function Tahun({ tahun, awal, kini, data, tetapan, setTahun, buka, bukaPanjang }: Props) {
  const satuHari = (d: Tarikh) => {
    // Di sini ada ruang untuk enam lajur, jadi minggu keenam kekal di kanan
    const p = petak(d), lajur = p.lajur === 0 && haribulan(d) > 28 ? 5 : p.lajur, j = tetapan.sekolah && jalur(d, data)
    const kelas = [cutiPada(d, data).length ? 'cuti' : !p.baris && 'ahad', j && 'jalur', j && j.atas && 'a', j && j.bawah && 'z', d === kini && 'kini']
    return <span key={d} class={kelas.filter(Boolean).join(' ')} style={{ gridRow: p.baris + 1, gridColumn: lajur + 2 }}><span>{haribulan(d)}</span></span>
  }
  return (
    <main class="skrin tahun">
      <div class="tukar">
        <button aria-label="Tahun sebelum" disabled={tahun <= awal} onClick={() => setTahun(tahun - 1)}><Ikon nama="kiri" /></button>
        <h1><span class="krayon">{tahun}</span><img src="/art/sep.png" alt="" /></h1>
        <button aria-label="Tahun seterusnya" onClick={() => setTahun(tahun + 1)}><Ikon nama="kanan" /></button>
      </div>
      {data.tahun.has(tahun) ? <>
        <div class="petunjuk"><span><i class="cuti" />Cuti umum</span>{tetapan.sekolah && <span><i class="sekolah" />Cuti sekolah</span>}</div>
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
                {hariDalamBulan(b).map(satuHari)}
              </span>
            </button>
          )
        })}
      </div>
    </main>
  )
}
