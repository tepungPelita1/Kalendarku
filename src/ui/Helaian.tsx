import type { ComponentChildren } from 'preact'
import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { bacaMasa, type Acara } from '../lib/acara'
import { latar } from '../lib/ahli'
import { BULAN_ISLAM, islam } from '../lib/islam'
import { butirHari, type Sumber } from '../lib/kandungan'
import type { Tetapan as T } from '../lib/simpanan'
import { beza, BULAN, haribulan, pendek, type Tarikh } from '../lib/tarikh'
import { Bendera } from './Bendera'
import { Peta } from './Borang'
import { Foto } from './Gambar'
import { Bulat, Ikon, Lembar, Orang } from './Lukisan'

/** Helaian dari bawah. <dialog> mengunci fokus dan menutup dengan Esc. */
export function Helaian({ buka, kunci, tajuk, tutup, children }: { buka: boolean; kunci: unknown; tajuk: string; tutup(): void; children: ComponentChildren }) {
  const r = useRef<HTMLDialogElement>(null), n = useRef(0), dulu = useRef(kunci), sambung = useRef(false)
  // Isi yang bertukar semasa helaian terbuka meluncur dari tepi; helaian itu sendiri tak ditutup dan dibuka semula
  if (dulu.current !== kunci) { dulu.current = kunci; n.current++; sambung.current = !!r.current?.open }
  useLayoutEffect(() => { if (buka) r.current?.showModal(); else r.current?.close() }, [buka])
  useLayoutEffect(() => { if (sambung.current && r.current) { r.current.scrollTop = 0; r.current.focus() } }, [kunci])
  return (
    <dialog ref={r} class="helaian" tabIndex={-1} aria-label={tajuk} onCancel={(e) => { e.preventDefault(); tutup() }} onClick={(e) => { if (e.target === r.current) tutup() }}>
      <div class="dalam">
        <div class="kepala"><h2>{tajuk}</h2><button class="tutup" onClick={tutup}>Tutup</button></div>
        <div key={n.current} class={'kandungan' + (sambung.current ? ' sambung' : '')}>{children}</div>
      </div>
    </dialog>
  )
}

const Baris = ({ a, b, kelas }: { a: string; b: ComponentChildren; kelas?: string }) => <div class="baris"><span>{a}</span><b class={kelas}>{b}</b></div>

/** Link dalam nota boleh ditekan. */
const adaLink = (s: string) => s.split(/(https?:\/\/[^\s<>()]+)/).map((x, i) => (i % 2 ? <a href={x} target="_blank" rel="noopener noreferrer">{x}</a> : x))

export function Hari({ d, tambah, ubah, padam, lihat, ...x }: Sumber & { d: Tarikh; lihat(a: Acara, i: number): void; tambah(): void; ubah(a: Acara): void; padam(a: Acara): boolean }) {
  const [pasti, setPasti] = useState(''), [gagal, setGagal] = useState(false), h = islam(d, x.data.islam)
  return <>
    <p class="tarikh-islam">{h.hari} {BULAN_ISLAM[h.bulan - 1]} {h.tahun}</p>
    {butirHari(d, x).map((b, i) => {
      const a = b.acara
      if (!a) return <div key={i} class={'butir-hari ' + b.jenis}><Bulat /><div><b>{b.nama}</b>{b.nota && <small>{b.nota}</small>}</div>{b.negeri && <Bendera negeri={b.negeri} />}</div>
      const tambahan = a.kongsi && a.oleh && !b.siapa?.includes(a.oleh) && `Ditambah oleh ${a.oleh}`
      return (
        <section key={a.id} class="acara">
          <i class="tepi" style={{ background: latar(b.warna!) }} />
          <h3>{a.nama}</h3>
          <Orang siapa={b.siapa} ahli={x.ahli} />
          {a.mula !== a.tamat && <div class="dua-kad kecil"><Lembar d={a.mula} /><Ikon nama="kanan" /><Lembar d={a.tamat} /><span>{beza(a.mula, a.tamat) + 1} hari</span></div>}
          {a.masa && <p class="fakta"><Ikon nama="jam" />{bacaMasa(a.masa)}</p>}
          {a.tempat && <p class="fakta"><Ikon nama="peta" />{a.tempat}</p>}
          {a.nota && <p class="fakta"><Ikon nama="rujukan" /><span class="nota">{adaLink(a.nota)}</span></p>}
          {(a.ulang || tambahan) && <small>{[a.ulang && `Setiap ${a.ulang}`, tambahan].filter(Boolean).join('. ')}</small>}
          {a.gambar && <div class="petak-foto">{a.gambar.map((g, i) => <button key={g} aria-label={`Besarkan gambar ${i + 1}`} onClick={() => lihat(a, i)}><Foto id={g} /></button>)}</div>}
          <Peta tempat={a.tempat} nota={a.nota} />
          <div class="pilih">
            <button aria-label={`Ubah ${a.nama}`} onClick={() => ubah(a)}><Ikon nama="pena" />Ubah</button>
            <button class="padam" aria-label={pasti === a.id ? undefined : `Padam ${a.nama}`} onClick={() => { if (pasti !== a.id) setPasti(a.id); else if (!padam(a)) setGagal(true) }}><Ikon nama="tong" />{pasti === a.id ? `Betul padam ${a.ulang ? 'semua ulangan ' : ''}${a.nama}?` : 'Padam'}</button>
          </div>
        </section>
      )
    })}
    {gagal && <p role="alert" class="ralat">Tak dapat padam. Cuba buka semula app.</p>}
    <button class="utama" onClick={tambah}><Ikon nama="tambah" />Tambah pada tarikh ini</button>
  </>
}

const SUIS: [keyof T, string][] = [['islam', 'Tarikh Islam'], ['sekolah', 'Cuti sekolah'], ['perayaan', 'Perayaan lain'], ['panjang', 'Cuti panjang'], ['gaji', 'Hari gaji kerajaan'], ['pencen', 'Hari pencen kerajaan']]
export const Tetapan = ({ t, tukar }: { t: T; tukar(k: keyof T): void }) => <><h3>Nak tunjuk apa?</h3>{SUIS.map(([k, n]) => <button key={k} role="switch" aria-checked={t[k]} class="suis" onClick={() => tukar(k)}><span>{n}</span><i /></button>)}</>

export const Panjang = ({ data, tahun }: { data: Sumber['data']; tahun: number }) => <>
  <p>Kira hujung minggu Sabtu dan Ahad, dan cuti umum Johor.</p>
  {data.panjang.filter((p) => +p.tamat.slice(0, 4) === tahun).map((p) => <Baris key={p.mula + p.tamat} a={`${haribulan(p.mula)}–${haribulan(p.tamat)} ${BULAN[+p.tamat.slice(5, 7) - 1].slice(0, 3)}`} b={`${p.hari} hari, ${p.nama}${p.ambil ? ` (ambil cuti ${pendek(p.ambil)})` : ''}`} />)}
</>
