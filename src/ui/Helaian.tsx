import type { ComponentChildren } from 'preact'
import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { bacaMasa, peta, type Acara } from '../lib/acara'
import { LOGO, PASUKAN, type Bola } from '../lib/bola'
import { BULAN_ISLAM, islam } from '../lib/islam'
import { butirHari, type Sumber } from '../lib/kandungan'
import { pelekatButir } from '../lib/pelekat'
import type { Tetapan as T } from '../lib/simpanan'
import { beza, BULAN, HARI, haribulan, hariKe, hujungMinggu, pendek, type Tarikh } from '../lib/tarikh'
import { Bendera } from './Bendera'
import { ahliAcara, muda } from '../lib/ahli'
import { Peta } from './Tempat'
import { Foto } from './Gambar'
import { Ikon, Orang } from './Lukisan'
import { LabelKal, Tembung } from './Keluarga'
import { Pelekat, TaliDatar } from './Pelekat'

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

const Hujung = ({ d }: { d: Tarikh }) => <span class={'hujung' + (hujungMinggu(d) ? ' cuti-minggu' : '')}>{HARI[hariKe(d)]}<b>{haribulan(d)}</b>{BULAN[+d.slice(5, 7) - 1]}</span>

/** Tiket perlawanan. Jadual datang daripada server, jadi tiada Ubah atau Padam. */
const TiketBola = ({ b }: { b: Bola }) => (
  <section class="tiket-bola">
    <div class="muka-bola"><img src={LOGO} alt={PASUKAN.nama} /><div><small>{b.piala}</small><h3><span>vs</span> {b.lawan}</h3></div></div>
    <i class="koyakan" />
    <p class="fakta"><Ikon nama="jam" />{bacaMasa(b.masa) || 'Masa belum disahkan'}</p>
    <div class="fakta"><Ikon nama="peta" /><span>{b.tempat || 'Stadium belum disahkan'}{b.rumah !== null && <small>{b.rumah ? 'Main di ' + PASUKAN.negeri : 'Main di tempat lawan'}</small>}</span></div>
  </section>
)

export function Hari({ d, tambah, ubah, padam, lihat, gabung, ...x }: Sumber & { d: Tarikh; gabung: boolean; lihat(a: Acara, i: number): void; tambah(): void; ubah(a: Acara): void; padam(a: Acara): boolean }) {
  const [pasti, setPasti] = useState(''), [gagal, setGagal] = useState(false), kals = x.kals ?? [], h = islam(d, x.data.islam)
  return <>
    <p class="tarikh-islam">{h.hari} {BULAN_ISLAM[h.bulan - 1]} {h.tahun}</p>
    {butirHari(d, x).map((b, i) => {
      const a = b.acara
      if (b.bola) return <TiketBola key={i} b={b.bola} />
      if (!a) return <div key={i} class={'butir-hari ' + b.jenis}><Pelekat {...pelekatButir(b)} /><div><b>{b.nama}</b>{b.nota && <small>{b.nota}</small>}</div>{b.negeri && <Bendera negeri={b.negeri} />}</div>
      const tambahan = a.kal !== undefined && a.oleh && !b.siapa?.includes(a.oleh) && `Ditambah oleh ${a.oleh}`
      return (
        <section key={a.id} class="acara" style={{ background: b.warna!.length > 1 ? `linear-gradient(115deg, ${b.warna!.map(muda).join(', ')})` : muda(b.warna![0]) }}>
          <div class="muka"><Pelekat {...pelekatButir(b)} /><div><h3>{a.nama}</h3>{gabung && <LabelKal kals={kals} a={a} />}<Orang siapa={b.siapa} ahli={ahliAcara(a, kals)} /></div></div>
          {gabung && <Tembung a={a} semua={x.acara} kals={kals} />}
          <i class="koyakan" />
          {a.mula !== a.tamat && <div class="jalan"><Hujung d={a.mula} /><span class="berapa-hari"><b>{beza(a.mula, a.tamat) + 1} hari</b><TaliDatar warna={b.warna!} /></span><Hujung d={a.tamat} /></div>}
          {a.masa && <p class="fakta"><Ikon nama="jam" />{bacaMasa(a.masa)}</p>}
          {peta(a.tempat, a.nota) && <div class="fakta"><Ikon nama="peta" /><span>{a.tempat || 'Lokasi'}</span><Peta ringkas tempat={a.tempat} nota={a.nota} /></div>}
          {a.nota && <p class="fakta"><Ikon nama="rujukan" /><span class="nota">{adaLink(a.nota)}</span></p>}
          {(a.ulang || tambahan) && <small>{[a.ulang && `Setiap ${a.ulang}`, tambahan].filter(Boolean).join('. ')}</small>}
          {a.gambar && <div class="petak-foto">{a.gambar.map((g, i) => <button key={g} aria-label={`Besarkan gambar ${i + 1}`} onClick={() => lihat(a, i)}><Foto id={g} /></button>)}</div>}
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

const SUIS: [keyof T, string][] = [['islam', 'Tarikh Islam'], ['sekolah', 'Cuti sekolah'], ['perayaan', 'Perayaan lain'], ['panjang', 'Cuti panjang'], ['gaji', 'Hari gaji kerajaan'], ['pencen', 'Hari pencen kerajaan'], ['bola', 'Perlawanan ' + PASUKAN.nama]]
export const Tetapan = ({ t, tukar }: { t: T; tukar(k: keyof T): void }) => <><h3>Nak tunjuk apa?</h3>{SUIS.map(([k, n]) => <button key={k} role="switch" aria-checked={t[k]} class="suis" onClick={() => tukar(k)}><span>{k === 'bola' && <img src={LOGO} alt="" />}{n}</span><i /></button>)}</>

export const Panjang = ({ data, tahun }: { data: Sumber['data']; tahun: number }) => <>
  <p>Kira hujung minggu Sabtu dan Ahad, dan cuti umum Johor.</p>
  {data.panjang.filter((p) => +p.tamat.slice(0, 4) === tahun).map((p) => <Baris key={p.mula + p.tamat} a={`${haribulan(p.mula)}–${haribulan(p.tamat)} ${BULAN[+p.tamat.slice(5, 7) - 1].slice(0, 3)}`} b={`${p.hari} hari, ${p.nama}${p.ambil ? ` (ambil cuti ${pendek(p.ambil)})` : ''}`} />)}
</>
