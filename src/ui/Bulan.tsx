import { LOGO, LOGO_KECIL } from '../lib/bola'
import type { RefObject } from 'preact'
import { useMemo, useRef } from 'preact/hooks'
import { acaraPada } from '../lib/acara'
import { ahliAcara, saya as sayaDalam, warnaAhli } from '../lib/ahli'
import { pelekat, pelekatButir } from '../lib/pelekat'
import type { Kalendar } from '../lib/simpanan'
import { cutiPada, cutiSeterusnya } from '../lib/cuti'
import { BULAN_ISLAM, ISLAM_PENDEK, islam } from '../lib/islam'
import { butirHari, hariKhas, jalur, lorong, petak, senaraiBulan, type Sumber } from '../lib/kandungan'
import { beza, BULAN, haribulan, hariDalamBulan, hariPendek, hujungMinggu, MINGGU, panjang, ym, type Tarikh } from '../lib/tarikh'
import { Foto } from './Gambar'
import { Bendera } from './Bendera'
import type { Siap } from './Berjaya'
import { useLeret, useLuncur } from './gerak'
import { gambarBulan, Hiasan, Ikon, Orang } from './Lukisan'
import { LabelKal, Tembung } from './Keluarga'
import { Pelekat, Tali } from './Pelekat'

const TAHAN = 600 // ms tekan lama
export const belumAda = (tahun: string | number) => `Data cuti ${tahun} belum ada.`

type Props = Sumber & {
  bulan: string; kini: Tarikh; buih: Tarikh | null; awal: string
  /** punca = kalendar yang memberi nama dan warna label. gabung = Semua, jadi setiap acara dilabel. kalendar = nama yang ditulis di sebelah label. */
  /** siap = acara yang baru disimpan; pelekatnya ditampal pada tarikhnya bila popup sampai */
  siap?: Siap | null; punca?: Kalendar; gabung: boolean; kalendar: string
  setBuih(d: Tarikh | null): void; buka(d: Tarikh): void; pergi(n: number): boolean; balik(): void; tetapkan(): void
  halaman: RefObject<HTMLElement | null>
}

export function Bulan({ bulan, kini, buih, awal, setBuih, buka, pergi, balik, tetapkan, halaman, punca, gabung, kalendar, siap, ...x }: Props) {
  const [tahun, m] = bulan.split('-').map(Number), hari = hariDalamBulan(bulan), { data, tetapan, kals = [] } = x
  const tekan = useRef({ jam: 0, x: 0, y: 0, lama: false, e: null as Element | null }).current
  const lepas = () => { clearTimeout(tekan.jam); tekan.e?.classList.remove('tahan') }
  const saya = sayaDalam(punca?.ahli), nx = cutiSeterusnya(kini, data), a = islam(hari[0], data.islam), z = islam(hari[hari.length - 1], data.islam)
  const lain = bulan !== ym(kini), lagi = nx && (nx.tarikh === kini ? 'hari ini' : `${beza(kini, nx.tarikh)} hari lagi`)
  const senarai = senaraiBulan(bulan, x), khas = hariKhas(bulan, x), jalan = useMemo(() => lorong(bulan, x), [bulan, x.acara, kals])
  const namaIslam = (b: number) => <span class={b === 9 ? 'ramadan' : b === 10 ? 'syawal' : ''}>{BULAN_ISLAM[b - 1]}</span>

  const helai = useLuncur(bulan, () => halaman.current!), leret = useLeret(() => helai.current, pergi, () => !buih)
  const mulaTekan = (e: PointerEvent, d: Tarikh, ada: boolean) => {
    lepas()
    Object.assign(tekan, { lama: false, x: e.clientX, y: e.clientY })
    if (!ada) return
    tekan.e = e.currentTarget as Element
    tekan.e.classList.add('tahan')
    tekan.jam = window.setTimeout(() => { lepas(); tekan.lama = true; setBuih(d) }, TAHAN)
  }

  return (
    <main class="skrin bulan" ref={halaman} {...leret}>
      <div class="geser">
      <div class="anak-panah">
        <button aria-label="Bulan sebelum" disabled={bulan <= awal} onClick={() => pergi(-1)}><Ikon nama="kiri" /></button>
        <button aria-label="Bulan seterusnya" onClick={() => pergi(1)}><Ikon nama="kanan" /></button>
      </div>
      <div class="helai" key={bulan} ref={helai as RefObject<HTMLDivElement>}>
      <header class="judul">
        <img src={gambarBulan(m)} alt="" />
        <div>
          {saya && <p class="label-nama"><button aria-label={`${saya}. Buka tetapan`} onClick={tetapkan}><span style={{ background: warnaAhli(saya, punca!.ahli) }}>{saya}</span></button>{kalendar && <small key={kalendar}>{kalendar}</small>}</p>}
          <h1>{BULAN[m - 1]} <span class="krayon">{tahun}</span></h1>
          {lain && <button class="balik" onClick={balik}><span>Hari ini</span></button>}
        </div>
      </header>
      <div class="julat"><span>{tetapan.islam && <>{namaIslam(a.bulan)}{a.tahun !== z.tahun && ' ' + a.tahun}{a.bulan !== z.bulan && <> – {namaIslam(z.bulan)}</>} {z.tahun}</>}</span></div>

      <div class="grid">
        {MINGGU.map((h, i) => <div key={h} class={'nama-hari' + (i > 4 ? ' cuti-minggu' : '')} style={{ gridRow: i + 1 }}>{hariPendek(h)}</div>)}
        {hari.map((d) => {
          const { baris, lajur } = petak(d), butir = butirHari(d, x), h = islam(d, data.islam), j = tetapan.sekolah && jalur(d, data), ini = d === kini, k = khas.get(d), [satu, dua] = jalan.get(d) ?? []
          // Pelekat kedua digantung di bawah yang pertama; hanya tali kedua yang pindah ke kiri nombor
          const tempat = dua && (dua.atas || dua.bawah) ? 'kiri' : satu?.atas && !satu.bawah ? 'bawah hujung-tali' : 'bawah'
          const lebih = acaraPada(d, x.acara).length - +!!satu - +!!dua
          const cuti = cutiPada(d, data).length > 0, main = butir.some((b) => b.bola), negeri = butir.find((b) => b.negeri)?.negeri, bayar = butir.some((b) => b.label === 'Gaji' || b.label === 'Pencen')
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
                {[satu, dua].map((l, i) => l && (l.atas || l.bawah) && <Tali key={i} warna={l.warna} atas={l.atas} bawah={l.bawah} kiri={i === 1} />)}
                {[satu, dua].map((l, i) => l?.pelekat && <Pelekat key={i} jenis={pelekat(l.acara.nama)} warna={l.warna} kelas={(i ? tempat : '') + (l.acara.id === siap?.a.id ? ` siap ${siap.hinggap ? 'baru' : 'tunggu'}` : '')} />)}
                {main && <img class={'logo-bola' + (satu ? ' kiri' : '') + (haribulan(d) < 10 ? ' satu-angka' : '') + (d < kini ? ' lepas' : '')} src={LOGO_KECIL} alt="" />}
                {lebih > 0 && <span class="lebih">+{lebih}</span>}
                {!main && !(satu && dua) && (negeri || bayar) && <span class={'tanda' + (satu ? ' ' + tempat : '')}>{negeri ? <Bendera negeri={negeri} /> : <Pelekat jenis="duit" warna={['#6b656b']} />}</span>}
              </button>
              {buih === d && (
                <div role="status" class="buih" style={{ left: `${-lajur * 100}%`, '--ekor': `${lajur * 20 + 10}%` }} ref={(e) => e?.scrollIntoView({ block: 'nearest' })}>
                  {butir.map((b, i) => <div key={i} class={'isi ' + b.jenis}>{b.bola ? <img src={LOGO} alt="" /> : <Pelekat {...pelekatButir(b)} />}<div><b>{b.nama}</b>{b.nota && <small>{b.nota}</small>}{b.acara && <>{gabung && <LabelKal kals={kals} a={b.acara} />}<Orang siapa={b.siapa} ahli={ahliAcara(b.acara, kals)} /></>}</div>{b.acara?.gambar && <Foto id={b.acara.gambar[0]} />}</div>)}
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
            <span class={'cop ' + s.jenis + (s.teks.length > 2 ? ' tempoh' : '') + (s.jenis === 'lain' && hujungMinggu(s.hari) ? ' cuti-minggu' : '')}>{s.bola && <img class={s.bola.tarikh < kini ? 'lepas' : ''} src={LOGO} alt="" />}{s.jenis === 'acara' && <Pelekat jenis={pelekat(s.nama)} warna={s.warna!} />}<span>{s.teks}</span></span>
            <span class="butir"><b>{s.nama}</b><small>{s.nota}{s.jenis === 'cuti' && s.hari === nx?.tarikh && `, ${lagi}`}</small>{s.acara && <>{gabung && <><LabelKal kals={kals} a={s.acara} /><Tembung a={s.acara} semua={x.acara} kals={kals} /></>}<Orang siapa={s.siapa} ahli={ahliAcara(s.acara, kals)} /></>}</span>
            {s.gambar ? <Foto id={s.gambar} /> : s.negeri ? <Bendera negeri={s.negeri} /> : (s.jenis === 'ramadan' || s.jenis === 'syawal') && <Hiasan jenis={s.jenis} />}
          </button>
        ))}
        {!data.tahun.has(tahun) ? <p>{belumAda(tahun)}</p> : !senarai.length && <p>Tiada cuti umum bulan ini.</p>}
      </div>
      <button class="ke-tetapan" onClick={tetapkan}><Ikon nama="tetapan" />Tetapan</button>
      </div>
      </div>
    </main>
  )
}
