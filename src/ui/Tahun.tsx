import type { RefObject } from 'preact'
import { cutiPada } from '../lib/cuti'
import { hariKhas, jalur, petak, type Sumber } from '../lib/kandungan'
import { BULAN, HARI, haribulan, hariDalamBulan, hujungMinggu, MINGGU, tahunBulan, type Tarikh } from '../lib/tarikh'
import { belumAda } from './Bulan'
import { useLuncur } from './gerak'
import { gambarBulan, Ikon } from './Lukisan'

type Props = Pick<Sumber, 'data' | 'tetapan'> & { tahun: number; awal: number; kini: Tarikh; setTahun(t: number): void; buka(b: string): void; bukaPanjang(): void; halaman: RefObject<HTMLElement | null> }

export function Tahun({ tahun, awal, kini, data, tetapan, setTahun, buka, bukaPanjang, halaman }: Props) {
  const helai = useLuncur(tahun, () => halaman.current!)
  // Di sini ada ruang untuk enam lajur, jadi minggu keenam kekal di kanan
  const satuHari = (d: Tarikh, khas?: string) => {
    const p = petak(d), lajur = p.lajur === 0 && haribulan(d) > 28 ? 5 : p.lajur, j = tetapan.sekolah && jalur(d, data)
    const kelas = [cutiPada(d, data).length ? 'cuti' : hujungMinggu(d) && 'cuti-minggu', j && 'jalur', j && j.atas && 'a', j && j.bawah && 'z', d === kini && 'kini', khas && 'khas ' + khas]
    return <span key={d} class={kelas.filter(Boolean).join(' ')} style={{ gridRow: p.baris + 1, gridColumn: lajur + 2 }}><span>{haribulan(d)}</span></span>
  }
  return (
    <main class="skrin tahun" ref={halaman}>
      <div class="geser">
      <button class="panah" aria-label="Tahun sebelum" disabled={tahun <= awal} onClick={() => setTahun(tahun - 1)}><Ikon nama="kiri" /></button>
      <button class="panah depan" aria-label="Tahun seterusnya" onClick={() => setTahun(tahun + 1)}><Ikon nama="kanan" /></button>
      <div class="helai" key={tahun} ref={helai as RefObject<HTMLDivElement>}>
        <header class="atas"><h1>{tahun}</h1></header>
      {data.tahun.has(tahun) ? <>
        <div class="petunjuk"><span><i class="cuti" />Cuti umum</span>{tetapan.sekolah && <span><i class="sekolah" />Cuti sekolah</span>}{tetapan.islam && <><span><i class="ramadan" />Ramadan</span><span><i class="syawal" />Syawal</span></>}</div>
        <button class="pil" onClick={bukaPanjang}>Senarai cuti panjang</button>
      </> : <p class="tiada">{belumAda(tahun)}</p>}
      <div class="dua-belas">
        {BULAN.map((nama, i) => {
          const b = tahunBulan(tahun, i + 1), khas = hariKhas(b, { data, tetapan })
          return (
            <button key={b} aria-label={`${nama} ${tahun}`} onClick={() => buka(b)}>
              <span class="nama"><img src={gambarBulan(i + 1)} alt="" />{nama}</span>
              <span class="mini">
                <span class="hujung" />
                {MINGGU.map((h, j) => <span key={h} class={'huruf' + (j > 4 ? ' cuti-minggu' : '')} style={{ gridRow: j + 1, gridColumn: 1 }}>{HARI[h][0]}</span>)}
                {hariDalamBulan(b).map((d) => satuHari(d, khas.get(d)))}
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
