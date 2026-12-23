import type { RefObject } from 'preact'
import { cutiPada, type Data } from '../lib/cuti'
import { hariKhas, jalur, petak, type Sumber } from '../lib/kandungan'
import { BULAN, haribulan, hariDalamBulan, hariPendek, hujungMinggu, MINGGU, tahunBulan, ym, type Tarikh } from '../lib/tarikh'
import { belumAda } from './Bulan'
import { tenang, useLuncur } from './gerak'
import { gambarBulan, Ikon } from './Lukisan'

type Props = Pick<Sumber, 'data' | 'tetapan'> & { tahun: number; awal: number; kini: Tarikh; setTahun(t: number): void; buka(b: string): void; bukaPanjang(): void; halaman: RefObject<HTMLElement | null> }

/** Cuti dalam satu bulan; "hari kedua" bercantum dengan hari pertamanya. */
const senarai = (b: string, data: Data) => {
  const s: { teks: string; nama: string }[] = []
  for (const c of data.cuti) if (ym(c.tarikh) === b) {
    if (c.nama.endsWith(', hari kedua') && s.length) s[s.length - 1].teks += '–' + haribulan(c.tarikh)
    else s.push({ teks: String(haribulan(c.tarikh)), nama: c.nama.startsWith('Cuti ganti') ? 'Cuti ganti' : c.nama })
  }
  return s
}

export function Tahun({ tahun, awal, kini, data, tetapan, setTahun, buka, bukaPanjang, halaman }: Props) {
  const helai = useLuncur(tahun, () => halaman.current!)
  const satuHari = (d: Tarikh, khas?: string) => {
    const p = petak(d), j = tetapan.sekolah && jalur(d, data)
    const kelas = [cutiPada(d, data).length ? 'cuti' : hujungMinggu(d) && 'cuti-minggu', j && 'jalur', j && j.atas && 'a', j && j.bawah && 'z', d === kini && 'kini', khas && 'khas ' + khas]
    return <span key={d} class={kelas.filter(Boolean).join(' ')} style={{ gridRow: p.baris + 1, gridColumn: p.lajur + 2 }}><span>{haribulan(d)}</span></span>
  }
  return (
    <main class="skrin tahun" ref={halaman}>
      <div class="geser">
      <div class="helai" key={tahun} ref={helai as RefObject<HTMLDivElement>}>
        <div class="kepala-tahun">
          <button aria-label="Tahun sebelum" disabled={tahun <= awal} onClick={() => setTahun(tahun - 1)}><Ikon nama="kiri" /></button>
          <h1><span class="krayon">{tahun}</span></h1>
          <button aria-label="Tahun seterusnya" onClick={() => setTahun(tahun + 1)}><Ikon nama="kanan" /></button>
          {data.tahun.has(tahun) && <button class="pil" onClick={bukaPanjang}>Cuti panjang</button>}
        </div>
        {!data.tahun.has(tahun) && <p class="tiada">{belumAda(tahun)}</p>}
        <div class="lompat" role="group" aria-label="Lompat ke bulan">
          {BULAN.map((nama, i) => {
            const n = new Set(data.cuti.filter((c) => ym(c.tarikh) === tahunBulan(tahun, i + 1)).map((c) => c.tarikh)).size
            return <button key={nama} aria-label={`${nama}, ${n} hari cuti umum`} onClick={() => document.getElementById('b' + i)?.scrollIntoView({ behavior: tenang() ? 'auto' : 'smooth', block: 'start' })}>{nama.slice(0, 3)}<span>{Array.from({ length: n }, (_, j) => <i key={j} />)}</span></button>
          })}
        </div>
        {data.tahun.has(tahun) && <div class="petunjuk"><span><i class="cuti" />Cuti umum</span>{tetapan.sekolah && <span><i class="sekolah" />Cuti sekolah</span>}{tetapan.islam && <><span><i class="ramadan" />Ramadan</span><span><i class="syawal" />Syawal</span></>}</div>}
        <div class="bulan-bulan">
          {BULAN.map((nama, i) => {
            const b = tahunBulan(tahun, i + 1), s = senarai(b, data), khas = hariKhas(b, { data, tetapan })
            return (
              <button key={b} id={'b' + i} aria-label={[`${nama} ${tahun}`, ...s.map((c) => `${c.teks} ${c.nama}`)].join(', ')} onClick={() => buka(b)}>
                <span class="nama-bulan">{nama}<img src={gambarBulan(i + 1)} alt="" /></span>
                <span class="mini" style={{ '--n': Math.max(...hariDalamBulan(b).map((d) => petak(d).lajur)) + 1 }}>
                  {MINGGU.map((h, j) => <span key={h} class={'huruf' + (j > 4 ? ' cuti-minggu' : '')} style={{ gridRow: j + 1, gridColumn: '1 / -1' }}>{hariPendek(h)}</span>)}
                  {hariDalamBulan(b).map((d) => satuHari(d, khas.get(d)))}
                </span>
                {s.length > 0 && <span class="cuti-bulan">{s.map((c) => <span key={c.teks}><i>{c.teks}</i><span>{c.nama}</span></span>)}</span>}
              </button>
            )
          })}
        </div>
      </div>
      </div>
    </main>
  )
}
