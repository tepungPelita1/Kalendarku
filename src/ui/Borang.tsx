import type { ComponentChildren } from 'preact'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { bacaMasa, semak, type Acara } from '../lib/acara'
import { peserta, warnaAhli, saya as sayaDalam } from '../lib/ahli'
import type { GambarBaru } from '../lib/gambar'
import { kumpulMesej } from '../lib/imbas'
import { bacaMesej } from '../lib/mesej'
import type { Kalendar } from '../lib/simpanan'
import { hariSama } from '../lib/tembung'
import { beza, hariKe, hariPendek, pendek, tambahHari, type Tarikh } from '../lib/tarikh'
import { namaKal } from './Keluarga'
import { MedanTempat } from './Tempat'
import { PilihGambar, type Pilihan } from './Gambar'
import { mesej, type Isi } from './Imbas'
import { Ikon, Lembar, type NamaIkon } from './Lukisan'
import { PilihTarikh } from './PilihTarikh'
import { RodaMasa } from './Roda'

const sebut = (d: Tarikh) => (d ? `${hariPendek(hariKe(d))}, ${pendek(d)} ${d.slice(0, 4)}` : 'belum dipilih')
/** Halaman kecil di atas borang untuk satu butiran, dengan satu butang Siap yang sentiasa nampak di atas papan kekunci. */
function Halaman({ buka, tajuk, segar, siap, tutup, children }: { buka: boolean; tajuk: string; segar?: boolean; siap(): void; tutup(): void; children: ComponentChildren }) {
  const r = useRef<HTMLDialogElement>(null), [n, setN] = useState(0)
  // Roda hanya boleh diletak pada kedudukannya selepas dialog nampak, jadi isi `segar` dibina selepas showModal
  useLayoutEffect(() => { if (buka) { r.current?.showModal(); setN((n) => n + 1) } else r.current?.close() }, [buka])
  return (
    <dialog ref={r} class="helaian halaman" tabIndex={-1} aria-label={tajuk} onCancel={(e) => { e.preventDefault(); tutup() }} onClick={(e) => { if (e.target === r.current) tutup() }}>
      <div class="dalam">
        <div class="kepala"><h2>{tajuk}</h2><button type="button" class="siap" onClick={siap}><Ikon nama="siap" />Siap</button></div>
        <div class="kandungan" key={segar ? n : 0}>{(!segar || n > 0) && children}</div>
      </div>
    </dialog>
  )
}

type Butiran = 'masa' | 'tempat' | 'rujukan'
type Bahagian = '' | 'mula' | 'tamat' | Butiran
type Props = { mula: Tarikh; dariHari?: boolean; kini: Tarikh; asal?: Acara; isi?: Isi; /** Semua acara dan kalendar phone ini; kal = kalendar untuk acara baru. */ acara: Acara[]; kals: Kalendar[]; kal?: number; imbas(): void; lapis(tutup: (() => void) | null): void; simpan(a: Acara, baru: GambarBaru[]): Promise<boolean> }

export function Borang({ mula, dariHari, kini, asal, isi, acara, kals, kal: kalBaru, imbas, lapis, simpan }: Props) {
  // Acara tak bertukar kalendar. Yang peribadi boleh dikongsi kemudian kalau hanya ada satu kalendar untuk dituju
  const ramai = kals.length > 1, kal = asal ? asal.kal ?? (ramai ? undefined : kals[0]?.id) : kalBaru, ahli = kals.find((k) => k.id === kal)?.ahli
  const awal = asal ?? isi?.hasil, ulang = asal?.ulang ?? '', saya = sayaDalam(ahli) ?? '', nama = [...new Set(ahli?.map((a) => a.nama))]
  const [x, setX] = useState(() => { const m = awal ? awal.mula ?? '' : mula; return { nama: awal?.nama ?? '', mula: m, tamat: awal?.tamat && awal.tamat > m ? awal.tamat : m, masa: awal?.masa ?? '', tempat: awal?.tempat ?? '', nota: awal?.nota ?? '' } })
  const [gambar, setGambar] = useState<Pilihan[]>(() => isi?.gambar ?? asal?.gambar?.map((id) => ({ id })) ?? [])
  const [siapa, setSiapa] = useState(() => (asal?.kal !== undefined ? peserta(asal, kals) : saya ? [saya] : [])), [kongsi, setKongsi] = useState(!!ahli && (!asal || asal.kal !== undefined))
  const [buka, setBuka] = useState<Bahagian>(''), [ralat, setRalat] = useState(''), [nota, setNota] = useState(isi?.mesej ?? ''), [kerja, setKerja] = useState(false)
  const sibuk = useRef(false), henti = useRef(new AbortController()), medanNama = useRef<HTMLInputElement>(null), medanTempat = useRef<HTMLInputElement>(null), pilih = useRef<HTMLDivElement>(null), tarikhDipilih = useRef(!!dariHari || !!awal)
  useEffect(() => () => henti.current.abort(), [])
  const halaman = buka === 'masa' || buka === 'tempat' || buka === 'rujukan'
  useLayoutEffect(() => { if (buka === 'tempat' && !x.tempat) medanTempat.current?.focus(); pilih.current?.scrollIntoView({ block: 'nearest' }) }, [buka])
  // Butang kembali phone menutup halaman kecil dahulu, bukan seluruh borang
  useLayoutEffect(() => { if (!halaman) return; lapis(() => setBuka('')); return () => lapis(null) }, [halaman])

  const letak = (y: Partial<typeof x>) => { setX((s) => ({ ...s, ...y })); setRalat('') }
  const suis = (b: 'mula' | 'tamat') => setBuka(buka === b ? '' : b), tutup = () => setBuka('')
  const hari = x.mula ? beza(x.mula, x.tamat) + 1 : 0
  /** Tarikh tamat ikut bergerak, supaya percutian 3 hari kekal 3 hari. */
  const pilihTarikh = (d: Tarikh) => { tarikhDipilih.current = true; letak(buka === 'tamat' ? { tamat: d } : { mula: d, tamat: tambahHari(d, Math.max(0, hari - 1)) }); setBuka('') }

  /** Mesej jemputan mengisi borang ini terus. Tarikh yang tiada dalam mesej tak diteka. */
  const baca = async (teks: string) => {
    if (kerja) return
    setKerja(true); setRalat(''); setNota(''); setBuka('')
    const { hasil: h, gagalPautan, relatif } = await kumpulMesej(teks.slice(0, 20_000), kini, henti.current.signal)
    if (henti.current.signal.aborted) return
    setKerja(false)
    if (!h.mula && !h.nama) return setRalat('Tak jumpa butiran acara dalam mesej itu. Isi sendiri di bawah.')
    const m = h.mula ?? (tarikhDipilih.current ? x.mula : '')
    setX((s) => ({ nama: h.nama ?? s.nama, mula: m, tamat: h.mula ? h.tamat ?? m : m && s.tamat, masa: h.masa ?? s.masa, tempat: h.tempat ?? s.tempat, nota: h.nota || s.nota }))
    setNota(mesej({ ...h, mula: m }, relatif ? 'Tarikh dikira dari hari ini.' : gagalPautan ? 'Link tak dapat dibuka.' : ''))
  }
  const bacaRef = useRef(baca)
  bacaRef.current = baca
  const tampal = async () => {
    let t = ''
    try { t = await navigator.clipboard.readText() } catch { medanNama.current?.focus(); return setNota('Tekan lama dalam kotak Aktiviti, kemudian pilih Tampal.') }
    if (t.trim()) void bacaRef.current(t); else setNota('Tiada mesej yang disalin. Salin mesej dalam WhatsApp dahulu.')
  }
  // Mesej yang ditampal terus dalam kotak Aktiviti, atau melalui clipboard papan kekunci, dibaca juga. Nama biasa dibiarkan.
  useLayoutEffect(() => {
    const m = medanNama.current!
    const cuba = (e: Event, t: string) => {
      const s = t.trim(), k = s.length >= 25 && bacaMesej(s, kini)
      if (!s.includes('\n') && !(k && (k.link.length || k.hasil.mula || k.hasil.masa || k.hasil.tempat))) return
      if (!e.cancelable) return
      e.preventDefault(); void bacaRef.current(s)
    }
    const paste = (e: ClipboardEvent) => cuba(e, e.clipboardData?.getData('text') ?? ''), masuk = (e: InputEvent) => cuba(e, e.data ?? '')
    m.addEventListener('paste', paste); m.addEventListener('beforeinput', masuk)
    return () => { m.removeEventListener('paste', paste); m.removeEventListener('beforeinput', masuk) }
  }, [kini])

  const hantar = async (e: Event) => {
    e.preventDefault()
    if (halaman) return tutup() // Enter dalam halaman kecil bermakna Siap, bukan Simpan
    if (sibuk.current || kerja) return
    if (kongsi && nama.length && !siapa.length) return setRalat('Pilih siapa yang ikut.')
    const h = semak({ id: asal?.id, ...x, ulang, gambar: gambar.map((g) => g.id), kal: kongsi ? kal : undefined, oleh: asal?.oleh, siapa })
    if ('ralat' in h) return setRalat(h.ralat)
    sibuk.current = true
    const ok = await simpan(h.acara, gambar.filter((g): g is GambarBaru => !!g.blob))
    sibuk.current = false
    if (!ok) setRalat('Tak dapat simpan. Ruang phone mungkin penuh, atau browser dalam mod private.')
  }
  const kad = (k: 'mula' | 'tamat', label: string) => {
    const d = x[k], sama = k === 'tamat' && hari === 1
    return (
      <button type="button" class={'kad-tarikh' + (sama ? ' sama' : '')} aria-expanded={buka === k} aria-label={`${label}: ${sebut(d)}`} disabled={k === 'tamat' && !x.mula} onClick={() => suis(k)}>
        <span class="label">{label}</span>
        {d ? <Lembar d={d} bawah={`${pendek(d).replace(/^\d+ /, '').slice(0, 3)} ${d.slice(0, 4)}`} /> : <span class="lembar kosong">Pilih tarikh</span>}
      </button>
    )
  }

  const butiran: { k: Butiran; ikon: NamaIkon; label: string; nilai: string }[] = [
    { k: 'masa', ikon: 'jam', label: 'Masa', nilai: bacaMasa(x.masa) },
    { k: 'tempat', ikon: 'peta', label: 'Tempat', nilai: x.tempat.trim() },
    { k: 'rujukan', ikon: 'rujukan', label: 'Rujukan', nilai: [gambar.length && `${gambar.length} gambar`, x.nota && 'nota'].filter(Boolean).join(', ') },
  ]
  const ada = butiran.filter((b) => b.nilai), kosong = butiran.filter((b) => !b.nilai)

  const sama = ramai && !ulang && x.mula ? hariSama({ id: asal?.id ?? '', mula: x.mula, tamat: x.tamat }, acara, kals) : []
  return (
    <form class="borang" onSubmit={hantar} noValidate>
      <div class="medan-nama">
        <label for="nama">Aktiviti</label>
        <div class="kotak">
          <input ref={medanNama} id="nama" name="nama" type="text" required maxLength={80} autocomplete="off" placeholder="Contoh: Kenduri" value={x.nama} onInput={(e) => letak({ nama: e.currentTarget.value })} />
          {!asal && <><button type="button" aria-label="Tampal mesej jemputan" title="Tampal mesej" disabled={kerja} onClick={tampal}><Ikon nama="tampal" /></button>
          <button type="button" aria-label="Scan kad jemputan" title="Scan kad" disabled={kerja} onClick={imbas}><Ikon nama="imbas" /></button></>}
        </div>
      </div>
      {kerja && <p role="status" class="kerja"><i />Membaca mesej…</p>}
      {nota && !kerja && <p role="status" class="semak">{nota}</p>}

      <div class="tarikh-borang">
        <div class="dua-kad">{kad('mula', ulang ? 'Tarikh' : 'Dari')}{!ulang && <><Ikon nama="kanan" />{kad('tamat', 'Sampai')}</>}</div>
        {(buka === 'mula' || buka === 'tamat') && <div ref={pilih}><PilihTarikh key={buka} mula={x.mula} tamat={x.tamat} mana={buka} kini={kini} pilih={pilihTarikh} /></div>}
        {ulang ? <p>Acara ini berulang setiap {ulang}.</p> : hari > 0 && (
          <div class="tempoh" role="group" aria-label="Berapa hari">
            <button type="button" aria-label="Kurang sehari" disabled={hari < 2} onClick={() => letak({ tamat: tambahHari(x.tamat, -1) })}><Ikon nama="tolak" /></button>
            <output aria-live="polite">{hari} hari</output>
            <button type="button" aria-label="Tambah sehari" onClick={() => letak({ tamat: tambahHari(x.tamat, 1) })}><Ikon nama="tambah" /></button>
          </div>
        )}
      </div>

      {sama.length > 0 && <p class="tembung" role="status"><Ikon nama="awas" /><span>Tarikh ini sudah ada: {sama.map((a) => `${a.nama} (${namaKal(kals, a.kal)})`).join(', ')}</span></p>}

      {kongsi && nama.length > 1 && <div class="siapa" role="group" aria-label="Siapa ikut">
        <span class="label">Siapa ikut?</span>
        <div>{[...new Set([...nama, ...siapa])].map((n) => { const ada = siapa.includes(n); return <button key={n} type="button" aria-pressed={ada} aria-label={n} style={{ '--w': warnaAhli(n, ahli) }} onClick={() => { setSiapa(ada ? siapa.filter((s) => s !== n) : [...siapa, n]); setRalat('') }}><Ikon nama={ada ? 'siap' : 'tambah'} />{n}</button> })}</div>
      </div>}

      <div class="butiran">
        {ada.map((b) => <button key={b.k} type="button" class="terisi" aria-label={`${b.label}: ${b.nilai}`} onClick={() => setBuka(b.k)}><Ikon nama={b.ikon} /><span><small>{b.label}</small><b>{b.nilai}</b></span><Ikon nama="pena" /></button>)}
        {kosong.length > 0 && <>
          <span class="label">{ada.length ? 'Tambah lagi' : 'Tambah butiran'} <small>(kalau perlu)</small></span>
          <div class="jubin">{kosong.map((b) => <button key={b.k} type="button" aria-label={`${b.label}: belum diisi`} onClick={() => setBuka(b.k)}><Ikon nama={b.ikon} />{b.label}</button>)}</div>
        </>}
      </div>
      <Halaman segar buka={buka === 'masa'} tajuk="Masa" tutup={tutup} siap={() => { if (!x.masa) letak({ masa: '10:00' }); tutup() }}>
        <RodaMasa nilai={x.masa || '10:00'} ubah={(masa) => letak({ masa })} />
        {x.masa && <button type="button" class="kedua padam" onClick={() => { letak({ masa: '' }); tutup() }}>Buang masa</button>}
      </Halaman>
      <Halaman buka={buka === 'tempat'} tajuk="Tempat" tutup={tutup} siap={tutup}>
        <MedanTempat nilai={x.tempat} nota={x.nota} medan={medanTempat} ubah={(tempat) => letak({ tempat })} />
      </Halaman>
      <Halaman buka={buka === 'rujukan'} tajuk="Rujukan" tutup={tutup} siap={tutup}>
        <PilihGambar gambar={gambar} ubah={setGambar} />
        <label>Nota<textarea name="nota" rows={x.nota.includes('\n') ? 5 : 3} maxLength={1000} autocomplete="off" value={x.nota} onInput={(e) => letak({ nota: e.currentTarget.value })} /></label>
      </Halaman>
      {ahli && asal?.kal === undefined && <label class="tanda"><input type="checkbox" checked={kongsi} onChange={(e) => setKongsi(e.currentTarget.checked)} />Kongsi dengan {namaKal(kals, kal)}</label>}
      <div class="kaki">
        {ralat && <p role="alert" class="ralat">{ralat}</p>}
        <button class="utama">Simpan</button>
      </div>
    </form>
  )
}
