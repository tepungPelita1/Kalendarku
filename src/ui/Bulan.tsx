import type { RefObject } from 'preact'
import { useRef } from 'preact/hooks'
import { cutiPada, cutiSeterusnya } from '../lib/cuti'
import { BULAN_ISLAM, ISLAM_PENDEK, islam } from '../lib/islam'
import { butirHari, hariKhas, jalur, petak, senaraiBulan, type Sumber } from '../lib/kandungan'
import { beza, BULAN, HARI, haribulan, hariDalamBulan, hariKe, hariPendek, panjang, pendek, ucapan, ym, type Tarikh } from '../lib/tarikh'
import { Foto } from './Gambar'
import { Bendera } from './Bendera'
import { useLeret, useLuncur } from './gerak'
import { Bentuk, Hiasan, Ikon, Milik } from './Lukisan'

const GAMBAR = ['jan', 'feb', 'mac', 'apr', 'mei', 'jun', 'jul', 'ogo', 'sep', 'okt', 'nov', 'dis']
const TAHAN = 600 // ms tekan lama
export const belumAda = (tahun: string | number) => `Data cuti ${tahun} belum ada.`

type Props = Sumber & {
  bulan: string; kini: Tarikh; buih: Tarikh | null; awal: string
  setBuih(d: Tarikh | null): void; buka(d: Tarikh): void; pergi(n: number): boolean; balik(): void
  halaman: RefObject<HTMLElement | null>
}

export function Bulan({ bulan, kini, buih, awal, setBuih, buka, pergi, balik, halaman, ...x }: Props) {
  const [tahun, m] = bulan.split('-').map(Number), hari = hariDalamBulan(bulan), { data, tetapan } = x
  const tekan = useRef({ jam: 0, x: 0, y: 0, lama: false }).current
  const lepas = () => clearTimeout(tekan.jam)
  const saya = x.ahli?.find((a) => a.saya)?.nama, nx = cutiSeterusnya(kini, data), a = islam(hari[0], data.islam), z = islam(hari[hari.length - 1], data.islam)
  const senarai = senaraiBulan(bulan, x), khas = hariKhas(bulan, x)
  const namaIslam = (b: number) => <span class={b === 9 ? 'ramadan' : b === 10 ? 'syawal' : ''}>{BULAN_ISLAM[b - 1]}</span>

  const helai = useLuncur(bulan, () => halaman.current!), leret = useLeret(() => helai.current, pergi, () => !buih)
  const mulaTekan = (e: PointerEvent, d: Tarikh, ada: boolean) => {
    lepas()
    Object.assign(tekan, { lama: false, x: e.clientX, y: e.clientY })
    if (ada) tekan.jam = window.setTimeout(() => { tekan.lama = true; setBuih(d) }, TAHAN)
  }

  return (
    <main class="skrin bulan" ref={halaman} {...leret}>
      <header class="atas">
        <div>
          <div class="hari-apa">{HARI[hariKe(kini)]}{bulan !== ym(kini) && <button onClick={balik}>Balik hari ini</button>}</div>
          <div class="tarikh-kini">{pendek(kini)}</div>
          {saya && <div class="sapa">{ucapan()}, <b>{saya}</b></div>}
          <div class="cuti-lagi">{!nx ? belumAda(+kini.slice(0, 4) + 1) : nx.tarikh === kini ? `Hari ini cuti ${nx.nama}` : `${beza(kini, nx.tarikh)} hari lagi cuti ${nx.nama}`}</div>
        </div>
        <div class="gambar"><img src="/art/suria.png" alt="" /><img key={m} src={`/art/${GAMBAR[m - 1]}.png`} alt="" /></div>
      </header>

      <div class="geser">
      <button class="panah" aria-label="Bulan sebelum" disabled={bulan <= awal} onClick={() => pergi(-1)}><Ikon nama="kiri" /></button>
      <button class="panah depan" aria-label="Bulan seterusnya" onClick={() => pergi(1)}><Ikon nama="kanan" /></button>
      <div class="helai" key={bulan} ref={helai as RefObject<HTMLDivElement>}>
      <h1><span class="nama"><Bentuk bulan={m} />{BULAN[m - 1]}</span> <span class="krayon">{tahun}</span></h1>
      <div class="julat">{tetapan.islam && <>{namaIslam(a.bulan)}{a.tahun !== z.tahun && ' ' + a.tahun}{a.bulan !== z.bulan && <> – {namaIslam(z.bulan)}</>} {z.tahun}</>}</div>

      <div class="grid">
        {HARI.map((n, i) => <div key={n} class={'nama-hari' + (i ? '' : ' ahad')} style={{ gridRow: i + 1 }}>{hariPendek(i)}</div>)}
        {hari.map((d) => {
          const { baris, lajur } = petak(d), butir = butirHari(d, x), h = islam(d, data.islam), j = tetapan.sekolah && jalur(d, data), ini = d === kini, k = khas.get(d)
          const cuti = cutiPada(d, data).length > 0, negeri = butir.find((b) => b.negeri)?.negeri, titik = butir.find((b) => b.jenis === 'acara') ?? (negeri ? undefined : butir.find((b) => b.jenis === 'lain'))
          return (
            <div key={d} class={'petak' + (buih === d ? ' ada-buih' : '')} style={{ gridRow: baris + 1, gridColumn: lajur + 2 }}>
              <button class={'tarikh' + (cuti ? ' cuti' : baris ? '' : ' ahad') + (ini ? ' kini' : '')} aria-current={ini ? 'date' : undefined}
                aria-label={[panjang(d), ...butir.map((b) => (b.jenis === 'cuti' ? 'cuti ' : '') + b.nama + (b.pemilik ? ` (oleh ${b.pemilik})` : '')), ini && 'hari ini'].filter(Boolean).join(', ')}
                onClick={() => { if (tekan.lama) tekan.lama = false; else buka(d) }}
                onPointerDown={(e) => mulaTekan(e, d, butir.length > 0)}
                onPointerMove={(e) => { if (Math.hypot(e.clientX - tekan.x, e.clientY - tekan.y) > 10) lepas() }}
                onPointerUp={lepas} onPointerCancel={lepas} onContextMenu={(e) => e.preventDefault()}>
                {j && <span class={'jalur' + (j.atas ? ' a' : '') + (j.bawah ? ' z' : '')} />}
                <span class="nombor">{haribulan(d)}</span>
                {tetapan.islam && <span class={'islam' + (h.hari === 1 ? ' satu' : '') + (k ? ' khas ' + k : '')}>{h.hari === 1 ? '1 ' + ISLAM_PENDEK[h.bulan - 1] : h.hari}</span>}
                {titik ? <span class="titik" style={{ background: titik.warna }} /> : negeri && <Bendera negeri={negeri} />}
              </button>
              {buih === d && (
                <div role="status" class="buih" style={{ left: `${-lajur * 100}%`, '--ekor': `${lajur * 20 + 10}%` }} ref={(e) => e?.scrollIntoView({ block: 'nearest' })}>
                  {butir.map((b, i) => <div key={i} class="isi"><span class={'bulat ' + b.jenis} style={{ background: b.warna }} /><div><b>{b.nama}</b>{b.nota && <small>{b.nota}</small>}<Milik nama={b.pemilik} warna={b.warna} /></div>{b.acara?.gambar && <Foto id={b.acara.gambar[0]} />}</div>)}
                  <svg class="ekor" viewBox="0 0 26 15" aria-hidden="true" style={{ left: `${lajur * 20 + 10}%` }}><path d="M2 0 13 13 24 0" /></svg>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div class="senarai">
        {senarai.map((s, i) => (
          <button key={s.hari + s.nama + i} onClick={() => buka(s.hari)}>
            <span class={'cop ' + s.jenis + (s.teks.length > 2 ? ' tempoh' : '')}><span style={{ background: s.warna }}>{s.teks}</span></span>
            <span class="butir"><b>{s.nama}</b><small>{s.nota}</small><Milik nama={s.pemilik} warna={s.warna} /></span>
            {s.gambar ? <Foto id={s.gambar} /> : s.negeri ? <Bendera negeri={s.negeri} /> : (s.jenis === 'ramadan' || s.jenis === 'syawal') && <Hiasan jenis={s.jenis} />}
          </button>
        ))}
        {!data.tahun.has(tahun) ? <p>{belumAda(tahun)}</p> : !senarai.length && <p>Tiada cuti umum bulan ini.</p>}
      </div>
      </div>
      </div>
    </main>
  )
}
