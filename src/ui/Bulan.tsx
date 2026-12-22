import type { RefObject } from 'preact'
import { useMemo, useRef } from 'preact/hooks'
import { latar, warnaAhli } from '../lib/ahli'
import { cutiPada, cutiSeterusnya } from '../lib/cuti'
import { BULAN_ISLAM, ISLAM_PENDEK, islam } from '../lib/islam'
import { butirHari, hariKhas, jalur, petak, reben, senaraiBulan, type Sumber } from '../lib/kandungan'
import { beza, BULAN, haribulan, hariDalamBulan, hariPendek, hujungMinggu, MINGGU, panjang, ucapan, ym, type Tarikh } from '../lib/tarikh'
import { Foto } from './Gambar'
import { Bendera } from './Bendera'
import { useLeret, useLuncur } from './gerak'
import { Bulat, gambarBulan, Hiasan, Ikon, Lembar, Orang } from './Lukisan'

const TAHAN = 600 // ms tekan lama
export const belumAda = (tahun: string | number) => `Data cuti ${tahun} belum ada.`

type Props = Sumber & {
  bulan: string; kini: Tarikh; buih: Tarikh | null; awal: string
  setBuih(d: Tarikh | null): void; buka(d: Tarikh): void; pergi(n: number): boolean; balik(): void; tetapkan(): void
  halaman: RefObject<HTMLElement | null>
}

export function Bulan({ bulan, kini, buih, awal, setBuih, buka, pergi, balik, tetapkan, halaman, ...x }: Props) {
  const [tahun, m] = bulan.split('-').map(Number), hari = hariDalamBulan(bulan), { data, tetapan, ahli } = x
  const tekan = useRef({ jam: 0, x: 0, y: 0, lama: false }).current
  const lepas = () => clearTimeout(tekan.jam)
  const saya = ahli?.find((a) => a.saya)?.nama, nx = cutiSeterusnya(kini, data), a = islam(hari[0], data.islam), z = islam(hari[hari.length - 1], data.islam)
  const senarai = senaraiBulan(bulan, x), khas = hariKhas(bulan, x), jalan = useMemo(() => reben(bulan, x), [bulan, x.acara, ahli])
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
        <Lembar d={kini} merah={nx?.tarikh === kini} />
        <div class="lagi-cuti">
          {bulan !== ym(kini) ? <button class="balik" onClick={balik}>Balik hari ini</button> : saya && <p class="sapa">{ucapan()}, <b>{saya}</b></p>}
          {nx ? <p><strong>{nx.tarikh === kini ? 'Hari ini' : `${beza(kini, nx.tarikh)} hari lagi`}</strong> <span>cuti {nx.nama}</span></p> : <p>{belumAda(+kini.slice(0, 4) + 1)}</p>}
        </div>
        <button class="gear" aria-label="Tetapan" onClick={tetapkan}><Ikon nama="tetapan" /></button>
      </header>

      <div class="geser">
      <button class="panah" aria-label="Bulan sebelum" disabled={bulan <= awal} onClick={() => pergi(-1)}><Ikon nama="kiri" /></button>
      <button class="panah depan" aria-label="Bulan seterusnya" onClick={() => pergi(1)}><Ikon nama="kanan" /></button>
      <div class="helai" key={bulan} ref={helai as RefObject<HTMLDivElement>}>
      <div class="tajuk">
        <img class="gambar" src={gambarBulan(m)} alt="" />
        <div><h1>{BULAN[m - 1]} {tahun}</h1>
        {tetapan.islam && <div class="julat">{namaIslam(a.bulan)}{a.tahun !== z.tahun && ' ' + a.tahun}{a.bulan !== z.bulan && <> – {namaIslam(z.bulan)}</>} {z.tahun}</div>}</div>
      </div>

      <div class="grid">
        <div class="hujung" />
        {MINGGU.map((h, i) => <div key={h} class={'nama-hari' + (i > 4 ? ' cuti-minggu' : '')} style={{ gridRow: i + 1 }}>{hariPendek(h)}</div>)}
        {hari.map((d) => {
          const { baris, lajur } = petak(d), butir = butirHari(d, x), h = islam(d, data.islam), j = tetapan.sekolah && jalur(d, data), ini = d === kini, k = khas.get(d), r = jalan.get(d)
          const cuti = cutiPada(d, data).length > 0, negeri = butir.find((b) => b.negeri)?.negeri, bayar = butir.some((b) => b.label === 'Gaji' || b.label === 'Pencen')
          return (
            <div key={d} class={'petak' + (buih === d ? ' ada-buih' : '')} style={{ gridRow: baris + 1, gridColumn: lajur + 2 }}>
              <button class={'tarikh' + (cuti ? ' cuti' : hujungMinggu(d) ? ' cuti-minggu' : '') + (ini ? ' kini' : '')} aria-current={ini ? 'date' : undefined}
                aria-label={[panjang(d), ...butir.map((b) => (b.jenis === 'cuti' ? 'cuti ' : '') + b.nama + (b.siapa?.length ? ` (${b.siapa.join(', ')})` : '')), ini && 'hari ini'].filter(Boolean).join(', ')}
                onClick={() => { if (tekan.lama) tekan.lama = false; else buka(d) }}
                onPointerDown={(e) => mulaTekan(e, d, butir.length > 0)}
                onPointerMove={(e) => { if (Math.hypot(e.clientX - tekan.x, e.clientY - tekan.y) > 10) lepas() }}
                onPointerUp={lepas} onPointerCancel={lepas} onContextMenu={(e) => e.preventDefault()}>
                {j && <span class={'jalur' + (j.atas ? ' a' : '') + (j.bawah ? ' z' : '')} />}
                <span class="nombor">{haribulan(d)}</span>
                {tetapan.islam && <span class={'islam' + (h.hari === 1 ? ' satu' : '') + (k ? ' khas ' + k : '')}>{h.hari === 1 ? '1 ' + ISLAM_PENDEK[h.bulan - 1] : h.hari}</span>}
                {r ? <span class="reben" style={{ '--n': r.length }}>{r.map((w, i) => <i key={i} class={(w?.atas ? 'a ' : '') + (w?.bawah ? 'z' : '')} style={{ background: w?.warna }} />)}</span> : negeri ? <Bendera negeri={negeri} /> : bayar && <span class="titik" />}
              </button>
              {buih === d && (
                <div role="status" class="buih" style={{ left: `${-lajur * 100}%`, '--ekor': `${lajur * 20 + 10}%` }} ref={(e) => e?.scrollIntoView({ block: 'nearest' })}>
                  {butir.map((b, i) => <div key={i} class={'isi ' + b.jenis}><Bulat warna={b.warna} /><div><b>{b.nama}</b>{b.nota && <small>{b.nota}</small>}<Orang siapa={b.siapa} ahli={ahli} /></div>{b.acara?.gambar && <Foto id={b.acara.gambar[0]} />}</div>)}
                  <svg class="ekor" viewBox="0 0 26 15" aria-hidden="true" style={{ left: `${lajur * 20 + 10}%` }}><path d="M2 0 13 13 24 0" /></svg>
                </div>
              )}
            </div>
          )
        })}
      </div>
      {ahli && ahli.length > 1 && <div class="petunjuk-ahli" aria-label="Warna ahli keluarga">{[...new Set(ahli.map((o) => o.nama))].map((n) => <span key={n}><i style={{ background: warnaAhli(n, ahli) }} />{n}</span>)}</div>}

      <div class="senarai">
        {senarai.map((s, i) => (
          <button key={s.hari + s.nama + i} onClick={() => buka(s.hari)}>
            <span class={'cop ' + s.jenis + (s.teks.length > 2 ? ' tempoh' : '') + (s.jenis === 'lain' && hujungMinggu(s.hari) ? ' cuti-minggu' : '')} style={{ background: s.warna && latar(s.warna) }}>{s.teks}</span>
            <span class="butir"><b>{s.nama}</b><small>{s.nota}</small><Orang siapa={s.siapa} ahli={ahli} /></span>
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
