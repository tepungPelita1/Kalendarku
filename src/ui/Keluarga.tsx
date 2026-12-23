import { useEffect, useState } from 'preact/hooks'
import { bacaMasa, type Acara } from '../lib/acara'
import { muda, saya as sayaDalam, warnaAhli } from '../lib/ahli'
import { bacaKod, keluar, linkJemputan, segerak, semak, sertai, urusAhli, type Hasil } from '../lib/keluarga'
import { pelekat } from '../lib/pelekat'
import { muatAcara, muatKalendar, type Kalendar } from '../lib/simpanan'
import { jamKini } from '../lib/tarikh'
import { bertembung } from '../lib/tembung'
import { Ikon } from './Lukisan'
import { Pelekat } from './Pelekat'
import { QR } from './QR'

const HITAM = ['#2b252a']
const jenisKal = (nama: string) => (/^(ke|se)?keluarga/i.test(nama) ? 'rumah' : pelekat(nama))
/** Tanda satu kalendar, dipilih daripada namanya. Dua tanda bertindih = Semua; orang = acara peribadi. */
export const Tanda = ({ kals, id }: { kals: Kalendar[]; id: number | null | undefined }) => {
  const k = id === null ? kals.slice(0, 2) : kals.filter((x) => x.id === id)
  return <span class={'tanda-kal' + (id === null ? ' dua' : '')}>{k.length ? k.map((x) => <Pelekat key={x.id} jenis={jenisKal(x.nama)} warna={HITAM} />) : <Ikon nama="orang" />}</span>
}
export const namaKal = (kals: Kalendar[], id: number | null | undefined) => (id === null ? 'Semua' : kals.find((k) => k.id === id)?.nama ?? 'Saya sahaja')
export const LabelKal = ({ kals, a }: { kals: Kalendar[]; a: Acara }) => <span class="label-kal"><Tanda kals={kals} id={a.kal} />{namaKal(kals, a.kal)}</span>
export const Tembung = ({ a, semua, kals }: { a: Acara; semua: Acara[]; kals: Kalendar[] }) => { const t = bertembung(a, semua, kals); return t.length ? <span class="tembung"><Ikon nama="awas" /><span>Bertembung dengan {t.map((b) => b.nama).join(', ')}</span></span> : null }

/** Pilih kalendar untuk dilihat, atau (tanpa `urus`) kalendar untuk acara baru. */
export function Tukar({ kals, aktif, pilih, urus }: { kals: Kalendar[]; aktif?: number | null; pilih(id: number | null): void; urus?(): void }) {
  return <>
    <div class="tukar" role="radiogroup" aria-label="Kalendar">
      {[...(urus ? [null] : []), ...kals.map((k) => k.id)].map((id) => (
        <button key={id} role="radio" aria-checked={id === aktif} onClick={() => pilih(id)}>
          <Tanda kals={kals} id={id} />
          <span><b>{namaKal(kals, id)}</b>{id !== null && <small>{[...new Set(kals.find((k) => k.id === id)!.ahli.map((a) => a.nama))].join(', ')}</small>}</span>
          {id === aktif && <Ikon nama="siap" />}
        </button>
      ))}
    </div>
    {urus && <button class="kedua" onClick={urus}>Ahli dan kod jemputan</button>}
  </>
}

type Props = { kals: Kalendar[]; hasil: Map<number, Hasil>; dibuang: string[]; ubah(): void; buka(id: number): void; baru(): void; masuk(): void }
/** Bahagian kalendar dalam Tetapan: satu baris setiap kalendar. "Kalendar baru" hanya pada phone yang dibenarkan server. */
export function Keluarga({ kals, dibuang, ubah, buka, baru, masuk }: Props) {
  const [boleh, setBoleh] = useState(false)
  useEffect(() => { void semak().then((r) => { setBoleh(r.boleh); if (r.pulih) ubah() }) }, [])
  return (
    <section class="keluarga" aria-label="Kalendar">
      {dibuang.map((n) => <p key={n} role="status" class="semak">Phone ini bukan lagi ahli {n}. Acara yang sudah ada masih disimpan di sini.</p>)}
      <h3>Kalendar</h3>
      <div class="tukar">
        {kals.map((k) => <button key={k.id} onClick={() => buka(k.id)}><Tanda kals={kals} id={k.id} /><span><b>{k.nama}</b><small>{k.ahli.length} ahli</small></span><Ikon nama="kanan" /></button>)}
        {boleh && <button class="aksi" onClick={baru}><i><Ikon nama="tambah" /></i><span>Kalendar baru</span></button>}
        <button class="aksi" onClick={masuk}><i><Ikon nama="imbas" /></i><span>Masukkan kod</span></button>
      </div>
    </section>
  )
}

/** Halaman untuk buat kalendar baru, atau masuk dengan kod. */
export function Masuk({ baru, kals, kod, siap, imbas, kembali }: { baru?: boolean; kals: Kalendar[]; kod?: string; siap(id: number): void; imbas?(): void; kembali(): void }) {
  const [ralat, setRalat] = useState(''), [sibuk, setSibuk] = useState(false), pertama = !kals.length, [nama, setNama] = useState(baru && pertama ? 'Keluarga' : '')
  const peribadi = muatAcara().filter((a) => a.kal === undefined).length
  const hantar = async (e: Event) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget as HTMLFormElement), isi = (k: string) => String(f.get(k) ?? '').trim(), kalendar = nama.trim()
    if (sibuk) return
    if (baru && !kalendar) return setRalat('Isi nama kalendar dahulu.')
    if (baru && kals.some((k) => k.nama.toLowerCase() === kalendar.toLowerCase())) return setRalat('Nama ini sudah ada. Guna nama lain.')
    if (!isi('ahli')) return setRalat('Isi nama anda dahulu.')
    setSibuk(true); setRalat('')
    const r = await sertai({ nama: isi('ahli'), kod: baru ? null : isi('kod'), kalendar, kongsiSemua: f.has('semua') })
    setSibuk(false)
    if ('ralat' in r) return setRalat(r.ralat)
    siap(r.id)
  }
  return (
    <form class="borang masuk" onSubmit={hantar} noValidate>
      {imbas && !kod && <button type="button" class="kedua" onClick={imbas}>Scan QR jemputan</button>}
      {baru ? <>
        <div class="tanda-baru"><Pelekat key={jenisKal(nama)} jenis={jenisKal(nama)} warna={['#7440c9']} /></div>
        <label>Nama kalendar<input name="kalendar" type="text" maxLength={20} autocomplete="off" placeholder="Contoh: Sarapan" value={nama} onInput={(e) => setNama(e.currentTarget.value)} /></label>
      </> : <label>Kod jemputan<input name="kod" type="text" maxLength={12} autocomplete="off" autocapitalize="characters" spellcheck={false} placeholder="ABCD-EFGH" defaultValue={kod ? bacaKod(kod) : ''} /></label>}
      <label>Nama anda<input name="ahli" type="text" maxLength={30} autocomplete="off" placeholder="Contoh: Mak" defaultValue={sayaDalam(kals[0]?.ahli) ?? ''} /></label>
      {peribadi > 0 && <label class="tanda"><input type="checkbox" name="semua" defaultChecked={pertama && baru} />Kongsi juga {peribadi} acara peribadi dalam phone ini</label>}
      {ralat && <p role="alert" class="ralat">{ralat}</p>}
      <button class="utama" disabled={sibuk}>{sibuk ? 'Tunggu sekejap…' : baru ? 'Buat' : 'Masuk'}</button>
      <button type="button" class="teks" onClick={kembali}>Kembali</button>
    </form>
  )
}

/** Kod jemputan dan senarai ahli satu kalendar. */
export function Ahli({ k, hasil: semua, ubah }: Pick<Props, 'hasil' | 'ubah'> & { k: Kalendar }) {
  const [pasti, setPasti] = useState<number | null>(null), [mesej, setMesej] = useState(''), [tunggu, setTunggu] = useState(true), hasil = semua.get(k.id)
  const saya = k.ahli.find((a) => a.saya), kod = k.kod && k.kod.tamat > Date.now() ? k.kod : null
  // Kad hilang tepat pada masanya, walaupun skrin ini dibiarkan terbuka
  const [, segarkan] = useState(0)
  useEffect(() => { if (!kod) return; const t = setTimeout(() => segarkan((n) => n + 1), kod.tamat - Date.now() + 100); return () => clearTimeout(t) }, [kod?.tamat])
  const tamat = kod && bacaMasa(jamKini(kod.tamat)), warna = warnaAhli(saya?.nama ?? '', k.ahli)
  const buat = async (f: () => Promise<boolean>, siap = '') => { setMesej(''); const ok = await f(); setPasti(null); setMesej(ok ? siap : 'Tak berjaya. Semak internet dan cuba lagi.'); if (ok) ubah() }
  // QR keluar sebaik halaman dibuka. Kod yang tamat diganti, tetapi segerak dahulu supaya kod yang baru dibuat oleh admin lain tak dibatalkan
  useEffect(() => {
    if (!saya?.admin) return
    void (async () => {
      if (!kod) {
        await segerak()
        const baru = muatKalendar().find((x) => x.id === k.id)?.kod
        if (!(baru && baru.tamat > Date.now())) await urusAhli(k.id, 'kod')
        ubah()
      }
      setTunggu(false)
    })()
  }, [saya?.admin])
  const salin = async (t: string) => { try { await navigator.clipboard.writeText(t); setMesej('Sudah disalin.') } catch { setMesej('Tak dapat salin. Tekan lama pada kod untuk salin.') } }
  const jemput = async (c: string) => {
    const text = `Jom masuk kalendar ${k.nama}.\nTekan link ini sebelum ${tamat}:\n${linkJemputan(c)}\nKod: ${bacaKod(c)}`
    if (!navigator.share) return salin(text)
    try { await navigator.share({ text }) } catch (e) { if ((e as Error).name !== 'AbortError') await salin(text) }
  }
  return <>
    {hasil === 'luar' && <p role="status" class="semak">{k.belum.length ? `${k.belum.length} perubahan belum dihantar.` : 'Tiada sambungan ke server.'} App akan cuba lagi sendiri.</p>}
    {hasil === 'penuh' && <p role="status" class="semak">Ruang server penuh, jadi ada acara atau gambar yang belum dikongsi.</p>}
    {saya?.admin ? <>
      {kod ? <div class="tiket kod" style={{ background: muda(warna) }}>
        <QR isi={linkJemputan(kod.kod)} nama={`QR jemputan ${k.nama}`} warna={warna} />
        <i class="koyakan" />
        <div class="keratan"><span><small>Kod</small><b>{bacaKod(kod.kod)}</b></span><span><small>Tamat</small>{tamat}</span></div>
        <div class="pilih"><button onClick={() => jemput(kod.kod)}><Ikon nama="hantar" />Hantar link</button><button onClick={() => salin(bacaKod(kod.kod))}><Ikon nama="tampal" />Salin kod</button></div>
      </div> : !tunggu && <button class="utama" onClick={() => buat(() => urusAhli(k.id, 'kod'))}><Ikon nama="imbas" />Tunjuk QR</button>}
    </> : null}
    {kod && saya?.admin && <button class="teks" onClick={() => buat(() => urusAhli(k.id, 'kod'), 'QR dan kod lama tak sah lagi.')}>Buat QR baru</button>}
    <div>
      {k.ahli.map((a) => (
        <div class="ahli" key={a.id}>
          <i style={{ background: warnaAhli(a.nama, k.ahli) }} /><span>{a.nama}{a.saya && ' (anda)'}{a.admin && <small>Admin</small>}</span>
          {saya?.admin && !a.saya && <>
            {!a.admin && <button class="teks" aria-label={`Jadikan ${a.nama} admin`} onClick={() => buat(() => urusAhli(k.id, 'ahli', { id: a.id, aksi: 'admin' }))}>Jadikan admin</button>}
            <button class="teks padam" aria-label={pasti === a.id ? `Betul buang ${a.nama}?` : `Buang ${a.nama}`} onClick={() => (pasti === a.id ? buat(() => urusAhli(k.id, 'ahli', { id: a.id, aksi: 'buang' }), 'Sudah dibuang, dan kod jemputan ditukar.') : setPasti(a.id))}>{pasti === a.id ? 'Betul buang?' : 'Buang'}</button>
          </>}
        </div>
      ))}
    </div>
    {mesej && <p role="status">{mesej}</p>}
    <button class="teks padam" onClick={() => (pasti === 0 ? buat(() => keluar(k.id)) : setPasti(0))}>{pasti === 0 ? (k.ahli.length > 1 ? 'Betul keluar? Acara kekal dalam phone ini.' : `Betul keluar? ${k.nama} akan dipadam dari server.`) : `Keluar dari ${k.nama}`}</button>
  </>
}
