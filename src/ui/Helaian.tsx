import type { ComponentChildren } from 'preact'
import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { bacaMasa, peta, semak, WARNA, type Acara } from '../lib/acara'
import { BULAN_ISLAM, islam } from '../lib/islam'
import { butirHari, type Butir, type Sumber } from '../lib/kandungan'
import type { GambarBaru } from '../lib/gambar'
import type { Tetapan as T } from '../lib/simpanan'
import { beza, BULAN, haribulan, hariKe, hariPendek, pendek, tambahHari, tempoh, type Tarikh } from '../lib/tarikh'
import { Bendera } from './Bendera'
import { Foto, PilihGambar, type Pilihan } from './Gambar'
import type { Isi } from './Imbas'
import { Bentuk, Ikon, Milik } from './Lukisan'
import { RodaMasa, RodaTarikh } from './Roda'

/** Helaian dari bawah. <dialog> mengunci fokus dan menutup dengan Esc. */
export function Helaian({ buka, kunci, tajuk, bulan, sisi, tutup, children }: { sisi?: ComponentChildren; buka: boolean; kunci: unknown; tajuk: string; bulan: number; tutup(): void; children: ComponentChildren }) {
  const r = useRef<HTMLDialogElement>(null), n = useRef(0), dulu = useRef(kunci), sambung = useRef(false)
  // Isi yang bertukar semasa helaian terbuka meluncur dari tepi; helaian itu sendiri tak ditutup dan dibuka semula
  if (dulu.current !== kunci) { dulu.current = kunci; n.current++; sambung.current = !!r.current?.open }
  useLayoutEffect(() => { if (buka) r.current?.showModal(); else r.current?.close() }, [buka])
  useLayoutEffect(() => { if (sambung.current && r.current) { r.current.scrollTop = 0; r.current.focus() } }, [kunci])
  return (
    <dialog ref={r} class="helaian" tabIndex={-1} aria-label={tajuk} onCancel={(e) => { e.preventDefault(); tutup() }} onClick={(e) => { if (e.target === r.current) tutup() }}>
      <div class="dalam">
        <div class="kepala"><h2><Bentuk bulan={bulan} />{tajuk}</h2>{sisi}<button class="tutup" onClick={tutup}>Tutup</button></div>
        <div key={n.current} class={'kandungan' + (sambung.current ? ' sambung' : '')}>{children}</div>
      </div>
    </dialog>
  )
}

const Baris = ({ a, b, kelas, warna }: { a: string; b: ComponentChildren; kelas?: string; warna?: string }) => <div class="baris"><span>{a}</span><b class={kelas} style={{ color: warna }}>{b}</b></div>

const Link = ({ ke, children }: { ke: string; children: ComponentChildren }) => <a href={ke} target="_blank" rel="noopener noreferrer">{children}</a>
const Peta = ({ tempat, nota }: { tempat: string; nota: string }) => { const ke = peta(tempat, nota); return ke ? <a class="kedua peta" href={ke} target="_blank" rel="noopener noreferrer"><Ikon nama="peta" />Buka di Google Maps</a> : null }
/** Link dalam nota boleh ditekan. */
const adaLink = (s: string) => s.split(/(https?:\/\/[^\s<>()]+)/).map((x, i) => (i % 2 ? <Link ke={x}>{x}</Link> : x))

const teks = (b: Butir) => {
  if (b.jenis === 'sekolah') return `Cuti, ${b.nota}`
  if (b.jenis === 'cuti') return b.nama + b.nota.replace('Cuti umum', '')
  return b.nama + (b.nota && ` (${b.nota})`)
}

export function Hari({ d, tambah, ubah, padam, lihat, ...x }: Sumber & { d: Tarikh; lihat(a: Acara, i: number): void; tambah(): void; ubah(a: Acara): void; padam(a: Acara): boolean }) {
  const [pasti, setPasti] = useState(''), [gagal, setGagal] = useState(false), h = islam(d, x.data.islam)
  return <>
    {butirHari(d, x).map((b, i) => {
      const a = b.acara
      if (!a) return <Baris key={i} a={b.label} b={<>{teks(b)}{b.negeri && <Bendera negeri={b.negeri} />}</>} kelas={b.jenis} />
      return (
        <section key={a.id} class="acara">
          <Baris a="Acara" b={<>{a.nama}<Milik nama={b.pemilik} warna={a.warna} /></>} warna={a.warna} />
          {a.mula !== a.tamat && <Baris a="Tarikh" b={tempoh(a.mula, a.tamat)} />}
          {a.masa && <Baris a="Masa" b={bacaMasa(a.masa)} />}
          {a.tempat && <Baris a="Tempat" b={a.tempat} />}
          {a.nota && <Baris a="Nota" b={adaLink(a.nota)} kelas="nota" />}
          {a.kongsi && <Baris a="Kongsi" b="Dengan keluarga" />}
          {a.ulang && <Baris a="Ulang" b={`Setiap ${a.ulang}`} />}
          <Peta tempat={a.tempat} nota={a.nota} />
          {a.gambar && <div class="petak-foto">{a.gambar.map((g, i) => <button key={g} aria-label={`Besarkan gambar ${i + 1}`} onClick={() => lihat(a, i)}><Foto id={g} /></button>)}</div>}
          <div class="pilih">
            <button aria-label={`Ubah ${a.nama}`} onClick={() => ubah(a)}>Ubah</button>
            <button class="padam" onClick={() => { if (pasti !== a.id) setPasti(a.id); else if (!padam(a)) setGagal(true) }}>{pasti === a.id ? `Betul padam ${a.ulang ? 'semua ulangan ' : ''}${a.nama}?` : `Padam ${a.nama}`}</button>
          </div>
        </section>
      )
    })}
    {gagal && <p role="alert" class="ralat">Tak dapat padam. Cuba buka semula app.</p>}
    <Baris a="Islam" b={`${h.hari} ${BULAN_ISLAM[h.bulan - 1]} ${h.tahun}`} kelas="biru" />
    <button class="kedua" onClick={tambah}>+ Tambah pada tarikh ini</button>
  </>
}

const Wajib = () => <i class="wajib" aria-hidden="true"> *</i>
/** Medan yang membuka roda di bawahnya. */
const Medan = ({ label, teks, wajib, buka, tekan }: { label: string; teks: string; wajib?: boolean; buka: boolean; tekan(): void }) => (
  <div class="medan"><span aria-hidden="true">{label}{wajib && <Wajib />}</span><button type="button" class={teks ? '' : 'kosong'} aria-label={`${label}: ${teks || 'belum dipilih'}`} aria-expanded={buka} onClick={tekan}>{teks || 'Pilih'}</button></div>
)
const ringkasTarikh = (d: Tarikh) => d && `${hariPendek(hariKe(d))}, ${haribulan(d)} ${BULAN[+d.slice(5, 7) - 1].slice(0, 3)} ${d.slice(0, 4)}`

type Roda = '' | 'mula' | 'tamat' | 'masa'
export function Borang({ mula, asal, isi, keluarga, milik, simpan }: { mula: Tarikh; keluarga: boolean; milik?: string; asal?: Acara; isi?: Isi; simpan(a: Acara, baru: GambarBaru[]): Promise<boolean> }) {
  const awal = asal ?? isi?.hasil, ulang = asal?.ulang ?? '', [ralat, setRalat] = useState('')
  const [gambar, setGambar] = useState<Pilihan[]>(() => isi?.gambar ?? asal?.gambar?.map((id) => ({ id })) ?? []), sibuk = useRef(false)
  const [bila, setBila] = useState({ mula: awal ? awal.mula ?? '' : mula, tamat: awal?.tamat && awal.tamat !== awal.mula ? awal.tamat : '', masa: awal?.masa ?? '' }), [roda, setRoda] = useState<Roda>('')
  const [lagi, setLagi] = useState(!!(bila.tamat || asal?.nota)), [lokasi, setLokasi] = useState({ tempat: awal?.tempat ?? '', nota: awal?.nota ?? '' })
  const taip = (e: Event) => { const t = e.target as HTMLInputElement; if (t.name === 'tempat' || t.name === 'nota') setLokasi((l) => ({ ...l, [t.name]: t.value })) }
  const buka = (r: Exclude<Roda, ''>) => {
    if (roda === r) return setRoda('')
    if (!bila[r]) setBila({ ...bila, [r]: r === 'masa' ? '10:00' : r === 'tamat' ? bila.mula || mula : mula })
    setRoda(r)
  }
  const bekas = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { if (roda) bekas.current?.scrollIntoView({ block: 'nearest' }) }, [roda])
  /** Tarikh tamat ikut bergerak, supaya percutian 3 hari kekal 3 hari. */
  const tukarMula = (d: Tarikh) => setBila((b) => ({ ...b, mula: d, tamat: b.tamat && b.mula ? tambahHari(d, Math.max(0, beza(b.mula, b.tamat))) : b.tamat }))
  const hantar = async (e: Event) => {
    e.preventDefault()
    if (sibuk.current) return
    const f = new FormData(e.currentTarget as HTMLFormElement), v = (k: string) => String(f.get(k) ?? '')
    const h = semak({ id: asal?.id, nama: v('nama'), ...bila, tempat: v('tempat'), nota: v('nota'), ulang, warna: v('warna'), gambar: gambar.map((g) => g.id), kongsi: asal?.kongsi || (f.has('kongsi') ? true : undefined), oleh: asal?.oleh })
    if ('ralat' in h) return setRalat(h.ralat)
    sibuk.current = true
    const ok = await simpan(h.acara, gambar.filter((g): g is GambarBaru => !!g.blob))
    sibuk.current = false
    if (!ok) setRalat('Tak dapat simpan. Ruang phone mungkin penuh, atau browser dalam mod private.')
  }
  const panel = (r: Exclude<Roda, ''>) => roda === r && (
    <div class="panel-roda" ref={bekas}>
      {r === 'masa' ? <RodaMasa nilai={bila.masa} ubah={(masa) => setBila((b) => ({ ...b, masa }))} /> : <RodaTarikh key={r} nilai={bila[r]} ubah={r === 'mula' ? tukarMula : (tamat) => setBila((b) => ({ ...b, tamat }))} />}
      <div class="pilih">{r !== 'mula' && <button type="button" class="padam" onClick={() => { setBila({ ...bila, [r]: '' }); setRoda('') }}>{r === 'masa' ? 'Buang masa' : 'Buang tarikh'}</button>}<button type="button" class="siap" onClick={() => setRoda('')}>Siap</button></div>
    </div>
  )
  return (
    <form class="borang" onSubmit={hantar} onInput={taip} noValidate>
      {isi && <p role="status" class="semak">{isi.mesej}</p>}
      <label><span>Aktiviti<Wajib /></span><input name="nama" type="text" required maxLength={80} autocomplete="off" defaultValue={awal?.nama ?? ''} /></label>
      <div class="bila">
        <Medan label="Tarikh" wajib teks={ringkasTarikh(bila.mula)} buka={roda === 'mula'} tekan={() => buka('mula')} />
        <Medan label="Masa" teks={bacaMasa(bila.masa)} buka={roda === 'masa'} tekan={() => buka('masa')} />
      </div>
      {panel('mula')}{panel('masa')}
      <label>Tempat<input name="tempat" type="text" maxLength={160} autocomplete="off" defaultValue={awal?.tempat ?? ''} /></label>
      <Peta {...lokasi} />
      <PilihGambar gambar={gambar} ubah={setGambar} />
      <details class="lagi" open={lagi} onToggle={(e) => setLagi(e.currentTarget.open)}>
        <summary><span>Butiran lain<small>Sampai bila, nota dan warna</small></span><Ikon nama="kanan" /></summary>
        <div class="bila">
          {ulang ? <p>Acara ini berulang setiap {ulang}.</p> : <Medan label="Sampai" teks={ringkasTarikh(bila.tamat)} buka={roda === 'tamat'} tekan={() => buka('tamat')} />}
        </div>
        {panel('tamat')}
        <label>Nota<textarea name="nota" rows={awal?.nota ? 5 : 2} maxLength={1000} autocomplete="off" defaultValue={awal?.nota ?? ''} /></label>
        <div role="radiogroup" aria-label="Warna" class="warna"><span>Warna</span>{WARNA.map(([w, n], i) => <label key={w}><input type="radio" name="warna" value={w} aria-label={n} defaultChecked={asal ? asal.warna === w : !i} /><span style={{ background: w }} /></label>)}</div>
      </details>
      {keluarga && !asal?.kongsi && <label class="tanda"><input type="checkbox" name="kongsi" defaultChecked={!asal} />Kongsi dengan keluarga</label>}
      {asal?.kongsi && <p>{milik && milik !== 'anda' ? `Ini aktiviti ${milik}. Perubahan` : 'Acara ini dikongsi, jadi perubahan'} nampak pada semua ahli keluarga.</p>}
      {ralat && <p role="alert" class="ralat">{ralat}</p>}
      <button class="utama">Simpan</button>
    </form>
  )
}

const SUIS: [keyof T, string][] = [['islam', 'Tarikh Islam'], ['sekolah', 'Cuti sekolah'], ['perayaan', 'Perayaan lain'], ['panjang', 'Cuti panjang'], ['gaji', 'Hari gaji kerajaan'], ['pencen', 'Hari pencen kerajaan']]
export const Tetapan = ({ t, tukar }: { t: T; tukar(k: keyof T): void }) => <><h3>Nak tunjuk apa?</h3>{SUIS.map(([k, n]) => <button key={k} role="switch" aria-checked={t[k]} class="suis" onClick={() => tukar(k)}><span>{n}</span><i /></button>)}</>

export const Panjang = ({ data, tahun }: { data: Sumber['data']; tahun: number }) => <>
  <p>Kira hujung minggu Sabtu dan Ahad, dan cuti umum Johor.</p>
  {data.panjang.filter((p) => +p.tamat.slice(0, 4) === tahun).map((p) => <Baris key={p.mula + p.tamat} a={`${haribulan(p.mula)}–${haribulan(p.tamat)} ${BULAN[+p.tamat.slice(5, 7) - 1].slice(0, 3)}`} b={`${p.hari} hari, ${p.nama}${p.ambil ? ` (ambil cuti ${pendek(p.ambil)})` : ''}`} />)}
</>
