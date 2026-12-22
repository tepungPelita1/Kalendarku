import type { ComponentChildren } from 'preact'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { bacaMasa, peta, semak, type Acara } from '../lib/acara'
import { peserta, warnaAhli } from '../lib/ahli'
import type { GambarBaru } from '../lib/gambar'
import { kumpulMesej } from '../lib/imbas'
import { bacaMesej } from '../lib/mesej'
import type { Ahli } from '../lib/simpanan'
import { beza, hariKe, hariPendek, pendek, tambahHari, type Tarikh } from '../lib/tarikh'
import { PilihGambar, type Pilihan } from './Gambar'
import { mesej, type Isi } from './Imbas'
import { Ikon, Lembar, type NamaIkon } from './Lukisan'
import { PilihTarikh } from './PilihTarikh'
import { RodaMasa } from './Roda'

export const Peta = ({ tempat, nota }: { tempat: string; nota: string }) => { const ke = peta(tempat, nota); return ke ? <a class="kedua peta" href={ke} target="_blank" rel="noopener noreferrer"><Ikon nama="peta" />Buka di Google Maps</a> : null }
const sebut = (d: Tarikh) => (d ? `${hariPendek(hariKe(d))}, ${pendek(d)} ${d.slice(0, 4)}` : 'belum dipilih')
/** Satu baris yang membuka isinya di bawah. Isi kekal hidup semasa tertutup, supaya gambar yang sedang dikecilkan tak hilang. */
const Lipat = ({ ikon, label, nilai, buka, tekan, children }: { ikon: NamaIkon; label: string; nilai: string; buka: boolean; tekan(): void; children: ComponentChildren }) => (
  <div class="lipat">
    <button type="button" aria-expanded={buka} aria-label={`${label}: ${nilai || 'belum diisi'}`} onClick={tekan}><Ikon nama={ikon} /><span>{label}</span><b>{nilai}</b><Ikon nama="kanan" /></button>
    <div class="isi-lipat" hidden={!buka}>{children}</div>
  </div>
)

type Bahagian = '' | 'mula' | 'tamat' | 'masa' | 'tempat' | 'rujukan'
type Props = { mula: Tarikh; dariHari?: boolean; kini: Tarikh; asal?: Acara; isi?: Isi; ahli?: Ahli[]; imbas(): void; simpan(a: Acara, baru: GambarBaru[]): Promise<boolean> }

export function Borang({ mula, dariHari, kini, asal, isi, ahli, imbas, simpan }: Props) {
  const awal = asal ?? isi?.hasil, ulang = asal?.ulang ?? '', saya = ahli?.find((a) => a.saya)?.nama ?? '', nama = [...new Set(ahli?.map((a) => a.nama))]
  const [x, setX] = useState(() => { const m = awal ? awal.mula ?? '' : mula; return { nama: awal?.nama ?? '', mula: m, tamat: awal?.tamat && awal.tamat > m ? awal.tamat : m, masa: awal?.masa ?? '', tempat: awal?.tempat ?? '', nota: awal?.nota ?? '' } })
  const [gambar, setGambar] = useState<Pilihan[]>(() => isi?.gambar ?? asal?.gambar?.map((id) => ({ id })) ?? [])
  const [siapa, setSiapa] = useState(() => (asal?.kongsi ? peserta(asal, ahli) : saya ? [saya] : [])), [kongsi, setKongsi] = useState(!!ahli && (!asal || !!asal.kongsi))
  const [buka, setBuka] = useState<Bahagian>(''), [ralat, setRalat] = useState(''), [nota, setNota] = useState(isi?.mesej ?? ''), [kerja, setKerja] = useState(false)
  const sibuk = useRef(false), henti = useRef(new AbortController()), medanNama = useRef<HTMLInputElement>(null), medanTempat = useRef<HTMLInputElement>(null), pilih = useRef<HTMLDivElement>(null), tarikhDipilih = useRef(!!dariHari || !!awal)
  useEffect(() => () => henti.current.abort(), [])
  useLayoutEffect(() => { if (buka === 'tempat') medanTempat.current?.focus(); if (buka) pilih.current?.scrollIntoView({ block: 'nearest' }) }, [buka])

  const letak = (y: Partial<typeof x>) => { setX((s) => ({ ...s, ...y })); setRalat('') }
  const suis = (b: Exclude<Bahagian, ''>) => { if (b === 'masa' && !x.masa) letak({ masa: '10:00' }); setBuka(buka === b ? '' : b) }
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
  useEffect(() => {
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
    if (sibuk.current || kerja) return
    if (kongsi && nama.length && !siapa.length) return setRalat('Pilih siapa yang ikut.')
    const h = semak({ id: asal?.id, ...x, ulang, gambar: gambar.map((g) => g.id), kongsi: kongsi || undefined, oleh: asal?.oleh, siapa })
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

      {kongsi && nama.length > 1 && <div class="siapa" role="group" aria-label="Siapa ikut">
        <span class="label">Siapa ikut?</span>
        <div>{[...new Set([...nama, ...siapa])].map((n) => { const ada = siapa.includes(n); return <button key={n} type="button" aria-pressed={ada} aria-label={n} style={{ '--w': warnaAhli(n, ahli) }} onClick={() => { setSiapa(ada ? siapa.filter((s) => s !== n) : [...siapa, n]); setRalat('') }}><Ikon nama={ada ? 'siap' : 'tambah'} />{n}</button> })}</div>
      </div>}

      <div class="lipatan">
        <Lipat ikon="jam" label="Masa" nilai={bacaMasa(x.masa)} buka={buka === 'masa'} tekan={() => suis('masa')}>
          {buka === 'masa' && <><RodaMasa nilai={x.masa} ubah={(masa) => letak({ masa })} />
          <div class="pilih"><button type="button" class="padam" onClick={() => { letak({ masa: '' }); setBuka('') }}>Buang masa</button><button type="button" class="siap" onClick={() => setBuka('')}>Siap</button></div></>}
        </Lipat>
        <Lipat ikon="peta" label="Tempat" nilai={x.tempat} buka={buka === 'tempat'} tekan={() => suis('tempat')}>
          <input ref={medanTempat} aria-label="Nama tempat" name="tempat" type="text" maxLength={160} autocomplete="off" placeholder="Contohnya: Dewan Melati" value={x.tempat} onInput={(e) => letak({ tempat: e.currentTarget.value })} />
          <Peta tempat={x.tempat} nota={x.nota} />
        </Lipat>
        <Lipat ikon="rujukan" label="Rujukan" nilai={[gambar.length && `${gambar.length} gambar`, x.nota && 'nota'].filter(Boolean).join(', ')} buka={buka === 'rujukan'} tekan={() => suis('rujukan')}>
          <PilihGambar gambar={gambar} ubah={setGambar} />
          <label>Nota<textarea name="nota" rows={x.nota.includes('\n') ? 4 : 2} maxLength={1000} autocomplete="off" value={x.nota} onInput={(e) => letak({ nota: e.currentTarget.value })} /></label>
        </Lipat>
      </div>
      {ahli && !asal?.kongsi && <label class="tanda"><input type="checkbox" checked={kongsi} onChange={(e) => setKongsi(e.currentTarget.checked)} />Kongsi dengan keluarga</label>}
      <div class="kaki">
        {ralat && <p role="alert" class="ralat">{ralat}</p>}
        <button class="utama">Simpan</button>
      </div>
    </form>
  )
}
