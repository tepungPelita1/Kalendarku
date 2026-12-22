import { useState } from 'preact/hooks'
import { warnaAhli } from '../lib/ahli'
import { bacaKod, keluar, linkJemputan, sertai, urusAhli, type Hasil } from '../lib/keluarga'
import { muatAcara, type Keluarga as K } from '../lib/simpanan'
import { hariIni, pendek } from '../lib/tarikh'

type Props = { k: K | null; hasil: Hasil | null; kod?: string; ubah(): void }

/** Bahagian keluarga dalam Tetapan: cipta atau masuk, kemudian kod jemputan dan senarai ahli. */
export function Keluarga(p: Props) {
  return <section class="keluarga" aria-label="Keluarga"><h3>Kongsi dengan keluarga</h3>{p.k ? <Ahli {...p} k={p.k} /> : <Sertai {...p} />}</section>
}

function Sertai({ kod, hasil, ubah }: Props) {
  const [mod, setMod] = useState<'' | 'baru' | 'masuk'>(kod ? 'masuk' : ''), [ralat, setRalat] = useState(''), [sibuk, setSibuk] = useState(false)
  const ada = muatAcara().length
  const hantar = async (e: Event) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget as HTMLFormElement), nama = String(f.get('ahli') ?? '').trim()
    if (sibuk) return
    if (!nama) return setRalat('Isi nama dahulu.')
    setSibuk(true); setRalat('')
    const r = await sertai(nama, mod === 'baru' ? null : String(f.get('kod') ?? ''), f.has('semua'))
    setSibuk(false)
    if (r) setRalat(r); else ubah()
  }
  if (!mod) return <>
    {hasil === 'keluar' && <p role="status" class="semak">Phone ini bukan lagi ahli keluarga. Acara yang sudah ada masih disimpan di sini.</p>}
    <p>Satu keluarga boleh tengok dan tambah acara yang sama.</p>
    <button class="kedua" onClick={() => setMod('baru')}>Buat kod jemputan</button>
    <button class="kedua" onClick={() => setMod('masuk')}>Saya ada kod</button>
  </>
  return (
    <form class="borang" onSubmit={hantar} noValidate>
      {mod === 'masuk' && <label>Kod jemputan<input name="kod" type="text" maxLength={12} autocomplete="off" autocapitalize="characters" spellcheck={false} placeholder="ABCD-EFGH" defaultValue={kod ? bacaKod(kod) : ''} /></label>}
      <label>Nama anda<input name="ahli" type="text" maxLength={30} autocomplete="off" placeholder="Contohnya: Mak" /></label>
      {ada > 0 && <label class="tanda"><input type="checkbox" name="semua" defaultChecked={mod === 'baru'} />Kongsi juga {ada} acara yang sudah ada dalam phone ini</label>}
      {ralat && <p role="alert" class="ralat">{ralat}</p>}
      <button class="utama" disabled={sibuk}>{sibuk ? 'Tunggu sekejap…' : mod === 'baru' ? 'Buat kod' : 'Masuk'}</button>
      <button type="button" class="teks" onClick={() => { setMod(''); setRalat('') }}>Kembali</button>
    </form>
  )
}

function Ahli({ k, hasil, ubah }: Props & { k: K }) {
  const [pasti, setPasti] = useState<number | null>(null), [mesej, setMesej] = useState('')
  const saya = k.ahli.find((a) => a.saya), admin = k.ahli.filter((a) => a.admin).map((a) => a.nama).join(' atau '), kod = k.kod && k.kod.tamat > Date.now() ? k.kod : null
  const buat = async (f: () => Promise<boolean>, siap = '') => { setMesej(''); const ok = await f(); setPasti(null); setMesej(ok ? siap : 'Tak berjaya. Semak internet dan cuba lagi.'); if (ok) ubah() }
  const salin = async (t: string) => { try { await navigator.clipboard.writeText(t); setMesej('Sudah disalin.') } catch { setMesej('Tak dapat salin. Tekan lama pada kod untuk salin.') } }
  const jemput = async (c: string) => {
    const text = `Jom masuk kalendar keluarga kita.\nKod: ${bacaKod(c)}\n${linkJemputan(c)}`
    if (!navigator.share) return salin(text)
    try { await navigator.share({ text }) } catch (e) { if ((e as Error).name !== 'AbortError') await salin(text) }
  }
  return <>
    {hasil === 'luar' && <p role="status" class="semak">{k.belum.length ? `${k.belum.length} perubahan belum dihantar.` : 'Tiada sambungan ke server.'} App akan cuba lagi sendiri.</p>}
    {hasil === 'penuh' && <p role="status" class="semak">Ruang server penuh, jadi ada acara atau gambar yang belum dikongsi.</p>}
    {kod ? <>
      <div class="kod"><small>Kod jemputan</small><b>{bacaKod(kod.kod)}</b><small>Boleh guna sampai {pendek(hariIni(new Date(kod.tamat)))}</small></div>
      <div class="dua-pilih"><button class="kedua" onClick={() => jemput(kod.kod)}>Hantar kod</button><button class="kedua" onClick={() => salin(bacaKod(kod.kod))}>Salin kod</button></div>
      <button class="teks" onClick={() => buat(() => urusAhli('kod'), 'Kod baru siap. Kod lama tak boleh digunakan lagi.')}>Tukar kod baru</button>
    </> : saya?.admin ? <button class="kedua" onClick={() => buat(() => urusAhli('kod'))}>Buat kod jemputan baru</button> : admin && <p class="kecil">Nak jemput orang lain? Minta kod daripada {admin}.</p>}
    <div>
      {k.ahli.map((a) => (
        <div class="ahli" key={a.id}>
          <i style={{ background: warnaAhli(a.nama, k.ahli) }} /><span>{a.nama}{a.saya && ' (anda)'}{a.admin && <small>Admin</small>}</span>
          {saya?.admin && !a.saya && <>
            {!a.admin && <button class="teks" aria-label={`Jadikan ${a.nama} admin`} onClick={() => buat(() => urusAhli('ahli', { id: a.id, aksi: 'admin' }))}>Jadikan admin</button>}
            <button class="teks padam" aria-label={pasti === a.id ? `Betul buang ${a.nama}?` : `Buang ${a.nama}`} onClick={() => (pasti === a.id ? buat(() => urusAhli('ahli', { id: a.id, aksi: 'buang' }), 'Sudah dibuang, dan kod jemputan ditukar.') : setPasti(a.id))}>{pasti === a.id ? 'Betul buang?' : 'Buang'}</button>
          </>}
        </div>
      ))}
    </div>
    {mesej && <p role="status">{mesej}</p>}
    <button class="teks padam" onClick={() => (pasti === 0 ? buat(keluar) : setPasti(0))}>{pasti === 0 ? (k.ahli.length > 1 ? 'Betul keluar? Acara kekal dalam phone ini.' : 'Betul keluar? Keluarga ini akan dipadam dari server.') : 'Keluar dari keluarga'}</button>
  </>
}
