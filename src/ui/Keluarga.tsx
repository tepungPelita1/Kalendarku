import { useEffect, useState } from 'preact/hooks'
import { bacaMasa, type Acara } from '../lib/acara'
import { muda, saya as sayaDalam, warnaAhli } from '../lib/ahli'
import { bacaKod, keluar, linkJemputan, semak, sertai, urusAhli, type Hasil } from '../lib/keluarga'
import { pelekat } from '../lib/pelekat'
import { muatAcara, type Kalendar } from '../lib/simpanan'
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
          <span><b>{namaKal(kals, id)}</b><small>{id === null ? 'Semua acara sekali' : [...new Set(kals.find((k) => k.id === id)!.ahli.map((a) => a.nama))].join(', ')}</small></span>
          {id === aktif && <Ikon nama="siap" />}
        </button>
      ))}
    </div>
    {urus && <button class="kedua" onClick={urus}>Ahli dan kod jemputan</button>}
  </>
}

type Props = { kals: Kalendar[]; hasil: Map<number, Hasil>; dibuang: string[]; kod?: string; ubah(): void; buka(id: number): void; imbas(): void }
/** Bahagian kalendar dalam Tetapan. */
export function Keluarga(p: Props) {
  const { kals, dibuang, kod } = p, lain = <Lain key={kod} {...p} />
  return (
    <section class="keluarga" aria-label="Kalendar">
      {dibuang.map((n) => <p key={n} role="status" class="semak">Phone ini bukan lagi ahli {n}. Acara yang sudah ada masih disimpan di sini.</p>)}
      {kod && lain}
      {kals.length === 1 && <><h3>Kongsi dengan {kals[0].nama}</h3><Ahli {...p} k={kals[0]} /></>}
      {kals.length > 1 && <>
        <h3>Kalendar saya</h3>
        <div class="tukar">{kals.map((k) => <button key={k.id} onClick={() => p.buka(k.id)}><Tanda kals={kals} id={k.id} /><span><b>{k.nama}</b><small>{k.ahli.length} ahli</small></span><Ikon nama="kanan" /></button>)}</div>
      </>}
      {!kod && lain}
    </section>
  )
}

/** Masuk dengan kod, atau buat kalendar baru kalau server membenarkan phone ini. */
function Lain({ kals, kod, ubah, buka, imbas }: Props) {
  const [mod, setMod] = useState<'' | 'baru' | 'masuk'>(kod ? 'masuk' : ''), [ralat, setRalat] = useState(''), [sibuk, setSibuk] = useState(false), [boleh, setBoleh] = useState(false)
  useEffect(() => { void semak().then((r) => { setBoleh(r.boleh); if (r.pulih) ubah() }) }, [])
  const pertama = !kals.length, peribadi = muatAcara().filter((a) => a.kal === undefined).length
  const hantar = async (e: Event) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget as HTMLFormElement), isi = (k: string) => String(f.get(k) ?? '').trim(), kalendar = isi('kalendar')
    if (sibuk) return
    if (mod === 'baru' && !kalendar) return setRalat('Isi nama kalendar dahulu.')
    if (mod === 'baru' && kals.some((k) => k.nama.toLowerCase() === kalendar.toLowerCase())) return setRalat('Nama ini sudah ada. Guna nama lain.')
    if (!isi('ahli')) return setRalat('Isi nama anda dahulu.')
    setSibuk(true); setRalat('')
    const r = await sertai({ nama: isi('ahli'), kod: mod === 'baru' ? null : isi('kod'), kalendar, kongsiSemua: f.has('semua') })
    setSibuk(false)
    if ('ralat' in r) return setRalat(r.ralat)
    setMod(''); ubah()
    if (!pertama) buka(r.id)
  }
  if (!mod) return <div class="lain">
    <h3>{pertama ? 'Kongsi kalendar' : !boleh ? 'Ada kod jemputan lain?' : kals.length === 1 ? 'Nak kalendar lain?' : 'Tambah kalendar'}</h3>
    <p>{pertama ? 'Keluarga atau kawan boleh tengok dan tambah acara yang sama.' : boleh ? 'Contohnya untuk kawan sarapan. Ahli satu kalendar tak nampak kalendar yang lain.' : 'Ahli satu kalendar tak nampak kalendar yang lain.'}{!boleh && ' Masuk dengan kod yang anda terima.'}</p>
    <div class="dua-pilih"><button class="kedua" onClick={() => setMod('masuk')}>Saya ada kod</button>{boleh && <button class="kedua" onClick={() => setMod('baru')}>Buat kalendar</button>}</div>
  </div>
  return (
    <form class="borang lain" onSubmit={hantar} noValidate>
      <h3>{mod === 'baru' ? 'Buat kalendar' : 'Masuk dengan kod'}</h3>
      {mod === 'masuk' && !kod && <button type="button" class="kedua" onClick={imbas}>Scan QR jemputan</button>}
      {mod === 'baru' ? <label>Nama kalendar<input name="kalendar" type="text" maxLength={20} autocomplete="off" placeholder="Contoh: Sarapan" defaultValue={pertama ? 'Keluarga' : ''} /></label>
        : <label>Kod jemputan<input name="kod" type="text" maxLength={12} autocomplete="off" autocapitalize="characters" spellcheck={false} placeholder="ABCD-EFGH" defaultValue={kod ? bacaKod(kod) : ''} /></label>}
      <label>Nama anda<input name="ahli" type="text" maxLength={30} autocomplete="off" placeholder="Contohnya: Mak" defaultValue={sayaDalam(kals[0]?.ahli) ?? ''} /></label>
      {peribadi > 0 && <label class="tanda"><input type="checkbox" name="semua" defaultChecked={pertama && mod === 'baru'} />Kongsi juga {peribadi} acara peribadi dalam phone ini</label>}
      {ralat && <p role="alert" class="ralat">{ralat}</p>}
      <button class="utama" disabled={sibuk}>{sibuk ? 'Tunggu sekejap…' : mod === 'baru' ? 'Buat' : 'Masuk'}</button>
      <button type="button" class="teks" onClick={() => { setMod(''); setRalat('') }}>Kembali</button>
    </form>
  )
}

/** Kod jemputan dan senarai ahli satu kalendar. */
export function Ahli({ k, hasil: semua, ubah }: Pick<Props, 'hasil' | 'ubah'> & { k: Kalendar }) {
  const [pasti, setPasti] = useState<number | null>(null), [mesej, setMesej] = useState(''), hasil = semua.get(k.id)
  const saya = k.ahli.find((a) => a.saya), admin = k.ahli.filter((a) => a.admin).map((a) => a.nama).join(' atau '), kod = k.kod && k.kod.tamat > Date.now() ? k.kod : null
  // Kad hilang tepat pada masanya, walaupun skrin ini dibiarkan terbuka
  const [, segarkan] = useState(0)
  useEffect(() => { if (!kod) return; const t = setTimeout(() => segarkan((n) => n + 1), kod.tamat - Date.now() + 100); return () => clearTimeout(t) }, [kod?.tamat])
  const tamat = kod && bacaMasa(jamKini(kod.tamat)), warna = warnaAhli(saya?.nama ?? '', k.ahli)
  const buat = async (f: () => Promise<boolean>, siap = '') => { setMesej(''); const ok = await f(); setPasti(null); setMesej(ok ? siap : 'Tak berjaya. Semak internet dan cuba lagi.'); if (ok) ubah() }
  const salin = async (t: string) => { try { await navigator.clipboard.writeText(t); setMesej('Sudah disalin.') } catch { setMesej('Tak dapat salin. Tekan lama pada kod untuk salin.') } }
  const jemput = async (c: string) => {
    const text = `Jom masuk kalendar ${k.nama}.\nTekan link ini sebelum ${tamat}:\n${linkJemputan(c)}\nKod: ${bacaKod(c)}`
    if (!navigator.share) return salin(text)
    try { await navigator.share({ text }) } catch (e) { if ((e as Error).name !== 'AbortError') await salin(text) }
  }
  return <>
    {hasil === 'luar' && <p role="status" class="semak">{k.belum.length ? `${k.belum.length} perubahan belum dihantar.` : 'Tiada sambungan ke server.'} App akan cuba lagi sendiri.</p>}
    {hasil === 'penuh' && <p role="status" class="semak">Ruang server penuh, jadi ada acara atau gambar yang belum dikongsi.</p>}
    {saya?.admin ? <div class={'tiket' + (kod ? ' kod' : '')} style={{ background: muda(warna) }}>
      <div class="muka"><Pelekat jenis={jenisKal(k.nama)} warna={[warna]} /><div><small>{kod ? 'Jemputan masuk' : 'Jemput orang masuk'}</small><h4>{k.nama}</h4></div></div>
      <i class="koyakan" />
      {kod ? <>
        <QR isi={linkJemputan(kod.kod)} nama={`QR jemputan ${k.nama}`} warna={warna} />
        <p>Scan dengan kamera phone</p>
        <i class="koyakan" />
        <div class="keratan"><span><small>Kod</small><b>{bacaKod(kod.kod)}</b></span><span><small>Tamat</small>{tamat}</span></div>
        <div class="pilih"><button onClick={() => jemput(kod.kod)}><Ikon nama="hantar" />Hantar link</button><button onClick={() => salin(bacaKod(kod.kod))}><Ikon nama="tampal" />Salin kod</button></div>
      </> : <>
        <button class="utama" onClick={() => buat(() => urusAhli(k.id, 'kod'))}><Ikon nama="imbas" />Tunjuk QR</button>
        <p>Boleh digunakan selama 1 jam</p>
      </>}
    </div> : admin && <p class="kecil">Nak jemput orang lain? Minta QR atau kod daripada {admin}.</p>}
    {kod && saya?.admin && <button class="teks" onClick={() => buat(() => urusAhli(k.id, 'kod'), 'QR baru siap. QR, link dan kod lama tak boleh digunakan lagi.')}>Buat QR baru</button>}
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
