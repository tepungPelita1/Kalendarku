import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import d26 from '../data/cuti-2026.json'
import d27 from '../data/cuti-2027.json'
import type { Acara } from '../lib/acara'
import { ambilBola, muatBola } from '../lib/bola'
import { gabung, type DataTahun } from '../lib/cuti'
import { kemasGambar, padamGambar, simpanGambar, type GambarBaru } from '../lib/gambar'
import { beza, kalSah, kodPautan, segerak, tandaBelum, type Hasil } from '../lib/keluarga'
import { muatAcara, muatKalendar, muatPilihan, muatTetapan, simpanAcara, simpanPilihan, simpanTetapan, type Tetapan as T } from '../lib/simpanan'
import { geserBulan, hariIni, panjang, ym, type Tarikh } from '../lib/tarikh'
import { Berjaya, HINGGAP, TUNJUK, type Siap } from './Berjaya'
import { Borang } from './Borang'
import { Bulan } from './Bulan'
import { Hari, Helaian, Panjang, Tetapan } from './Helaian'
import { Penuh } from './Gambar'
import { tenang, useLuncur } from './gerak'
import { Imbas, type Isi } from './Imbas'
import { Ahli, Keluarga, Masuk, namaKal, Tanda, Tukar } from './Keluarga'
import { Ikon, Krayon } from './Lukisan'
import { Tahun } from './Tahun'

const DATA = gabung([d26, d27] as DataTahun[])
const AWAL = '2026-12' // data 2026 hanya ada Disember
const TAHUN_AWAL = 2027

type Skrin = { jenis: 'hari'; d: Tarikh } | { jenis: 'borang'; d: Tarikh; dariHari?: boolean; asal?: Acara; isi?: Isi } | { jenis: 'imbas' } | { jenis: 'tetapan' } | { jenis: 'masuk'; kod?: string } | { jenis: 'baru' } | { jenis: 'panjang' }
  /** tukar = pilih kalendar untuk dilihat; pilih = pilih kalendar sebelum menambah acara; urus = ahli satu kalendar */
  | { jenis: 'tukar' } | { jenis: 'pilih'; d: Tarikh; dariHari?: boolean; isi?: Isi } | { jenis: 'urus'; id: number }

/** Tarikh Malaysia, bertukar sendiri lepas tengah malam atau bila app dibuka semula. */
function useHariIni() {
  const [d, set] = useState(() => hariIni())
  useEffect(() => {
    const semak = () => set(hariIni()), jam = setInterval(semak, 30_000)
    document.addEventListener('visibilitychange', semak)
    addEventListener('focus', semak)
    return () => { clearInterval(jam); document.removeEventListener('visibilitychange', semak); removeEventListener('focus', semak) }
  }, [])
  return d
}

/** Kekalkan helaian sekejap selepas ditutup, supaya ia sempat meluncur turun. */
function useLambat(skrin: Skrin | null) {
  const [akhir, setAkhir] = useState<Skrin | null>(null)
  useEffect(() => {
    if (skrin) return setAkhir(skrin)
    const j = setTimeout(() => setAkhir(null), tenang() ? 0 : 240)
    return () => clearTimeout(j)
  }, [skrin])
  return skrin ?? akhir
}

/** Nilai lama dikekalkan kalau isinya sama, supaya skrin tak dilukis semula setiap 30 saat. */
const kalauBeza = <T,>(baru: T) => (lama: T) => (JSON.stringify(baru) === JSON.stringify(lama) ? lama : baru)

/** Hantar dan terima perubahan setiap kalendar: bila app dibuka, bila internet kembali, dan setiap 30 saat semasa dilihat. */
function useKalendar(ubah: () => void) {
  const [kals, setKals] = useState(muatKalendar), [hasil, setHasil] = useState(new Map<number, Hasil>()), [dibuang, setDibuang] = useState<string[]>([]), ada = kals.length > 0
  const muat = () => { const k = muatKalendar(); setKals(kalauBeza(k)); setDibuang((s) => s.filter((n) => !k.some((x) => x.nama === n))); ubah() }
  const jalan = useRef(async () => {
    if (!muatKalendar().length) return
    const h = await segerak()
    setHasil(h.hasil); muat()
    if (h.keluar.length) setDibuang((s) => [...new Set([...s, ...h.keluar])])
  }).current
  useEffect(() => {
    if (!ada) return
    const nampak = () => { if (document.visibilityState === 'visible') void jalan() }, jam = setInterval(nampak, 30_000)
    nampak()
    document.addEventListener('visibilitychange', nampak)
    addEventListener('online', nampak)
    return () => { clearInterval(jam); document.removeEventListener('visibilitychange', nampak); removeEventListener('online', nampak) }
  }, [ada])
  return { kals, hasil, dibuang, jalan, muat: () => { muat(); void jalan() } }
}

/** Jadual bola: semak semula bila app dibuka, bila ia dilihat semula, dan bila internet kembali. */
function useBola(guna: boolean) {
  const [j, set] = useState(muatBola)
  useEffect(() => {
    if (!guna) return
    const semak = () => { if (document.visibilityState === 'visible') void ambilBola(muatBola()).then((x) => set(kalauBeza(x))) }
    semak()
    document.addEventListener('visibilitychange', semak)
    addEventListener('online', semak)
    return () => { document.removeEventListener('visibilitychange', semak); removeEventListener('online', semak) }
  }, [guna])
  return j.perlawanan
}

/** Kod dari link jemputan, contohnya /#kod=ABCDEFGH. Dibuang dari alamat selepas dibaca. */
const kodLink = () => {
  const k = kodPautan(location.href)
  if (k) history.replaceState(history.state, '', location.pathname)
  return k
}

/** Butang kembali phone menutup lapisan paling atas dahulu, bukan terus keluar dari app. */
function useKembali(lapis: number, tutup: () => void) {
  const r = useRef({ ada: 0, mau: 0, undur: false, tutup }).current
  r.tutup = tutup
  // history.go() selesai kemudian, jadi jangan tambah atau undur lagi sebelum popstate-nya tiba
  const segerak = () => {
    if (r.undur) return
    while (r.ada < r.mau) { r.ada++; history.pushState({ lapis: r.ada }, '') }
    if (r.ada > r.mau) { r.undur = true; history.go(r.mau - r.ada); r.ada = r.mau }
  }
  useEffect(() => {
    const f = () => { if (r.undur) { r.undur = false; segerak() } else if (r.ada) { r.ada--; r.tutup() } }
    addEventListener('popstate', f)
    return () => removeEventListener('popstate', f)
  }, [])
  useLayoutEffect(() => { r.mau = lapis; segerak() }, [lapis])
}

export function App() {
  const kini = useHariIni()
  const [bulan, setBulan] = useState(ym(kini)), [tahun, setTahun] = useState<number | null>(null)
  const [skrin, setSkrin] = useState<Skrin | null>(null), [buih, setBuih] = useState<Tarikh | null>(null)
  const [acara, setAcara] = useState(muatAcara), [tetapan, setTetapan] = useState(muatTetapan)
  const [dalam, setDalam] = useState<{ tutup(): void } | null>(null) // halaman kecil dalam borang
  const [foto, setFoto] = useState<{ a: Acara; i: number } | null>(null)
  const [siap, setSiap] = useState<Siap | null>(null)
  useEffect(() => {
    if (!siap) return
    // Pemasa hanya menyentuh popupnya sendiri: acara lain mungkin baru disimpan
    if (siap.hinggap) { const j = setTimeout(() => setSiap((s) => (s === siap ? null : s)), HINGGAP); return () => clearTimeout(j) }
    const hinggap = () => setSiap((s) => (s === siap ? { ...s, hinggap: true } : s)), j = setTimeout(hinggap, TUNJUK)
    addEventListener('pointerdown', hinggap, { capture: true })
    return () => { clearTimeout(j); removeEventListener('pointerdown', hinggap, { capture: true }) }
  }, [siap])
  const { kals, ...kongsi } = useKalendar(() => setAcara(kalauBeza(muatAcara())))
  const [pilihan, setPilihan] = useState(muatPilihan), ramai = kals.length > 1, tahan = useRef(0)
  /** Kalendar yang sedang dibuka; null = Semua, atau satu-satunya kalendar. */
  const aktif = ramai && kals.some((k) => k.id === pilihan) ? pilihan : null, gabung = ramai && aktif === null
  const pilih = (id: number | null) => { simpanPilihan(id); setPilihan(id); setBuih(null) }
  const bola = useBola(tetapan.bola)
  const papar = useLambat(skrin), halaman = useLuncur(tahun ? 'tahun' : 'bulan')
  const x = useMemo(() => ({ data: DATA, acara: aktif === null ? acara : acara.filter((a) => a.kal === aktif), tetapan, kals, gabung, bola }), [acara, tetapan, kals, aktif, gabung, bola])
  /** Acara baru masuk kalendar yang sedang dibuka. Dalam Semua, orang memilih satu kalendar dahulu. */
  const tambah = (d: Tarikh, lain: { dariHari?: boolean; isi?: Isi } = {}) => setSkrin({ jenis: gabung ? 'pilih' : 'borang', d, ...lain })

  const semalam = useRef(kini)
  useEffect(() => {
    const lama = ym(semalam.current)
    semalam.current = kini
    setBulan((b) => (b === lama ? ym(kini) : b))
  }, [kini])
  useEffect(() => {
    const f = () => { const kod = kodLink(); if (kod) setSkrin({ jenis: 'masuk', kod }) }
    f()
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  useEffect(() => { void kemasGambar(muatAcara()).catch(() => {}) }, [])
  // Versi baru tak boleh memuat semula page semasa helaian terbuka (lihat main.tsx)
  useEffect(() => { document.documentElement.toggleAttribute('data-sibuk', !!skrin) }, [skrin])
  useKembali((tahun ? 1 : 0) + (skrin || buih ? 1 : 0) + (foto || dalam ? 1 : 0), () => { if (foto) setFoto(null); else if (dalam) dalam.tutup(); else if (skrin) setSkrin(null); else if (buih) setBuih(null); else setTahun(null) })

  const pergi = (n: number) => { const b = geserBulan(bulan, n); if (b < AWAL) return false; setBuih(null); setBulan(b); return true }
  /** Baca semula sebelum tulis, supaya acara dari tetingkap lain tak ditimpa. */
  const tulis = (ubah: (a: Acara[]) => Acara[]) => {
    const lama = muatAcara(), baru = ubah(lama)
    if (!simpanAcara(baru)) return false
    const guna = new Set(baru.flatMap((a) => a.gambar ?? [])), lebih = lama.flatMap((a) => a.gambar ?? []).filter((g) => !guna.has(g))
    if (lebih.length) void padamGambar(lebih).catch(() => {})
    tandaBelum(beza(lama, baru))
    void kongsi.jalan()
    setAcara(baru)
    setSkrin(null)
    return true
  }
  /** Gambar dahulu, kemudian acara, supaya acara tak pernah menunjuk gambar yang gagal disimpan. */
  const simpan = async (b: Acara, gambar: GambarBaru[]) => {
    if (gambar.length) try { await simpanGambar(gambar) } catch { return false }
    const a = { ...b, kal: kalSah(b.kal) }
    const baru = !muatAcara().some((y) => y.id === a.id)
    if (!tulis((s) => [...s.filter((y) => y.id !== a.id), a])) return false
    setSiap((s) => ({ n: (s?.n ?? 0) + 1, a, baru, hinggap: false }))
    if (aktif !== null && a.kal !== aktif) pilih(null) // supaya acara peribadi yang baru disimpan nampak
    setTahun(null)
    if (ym(a.mula) >= AWAL) setBulan(ym(a.mula))
    void navigator.storage?.persist?.() // minta browser jangan buang acara bila ruang phone penuh
    return true
  }
  // Tekan lama tak selalu menghasilkan click. Helaian dibuka selepas jari diangkat, supaya sentuhan itu tak jatuh pada butang di dalamnya
  const bukaTukar = () => setSkrin((s) => (s?.jenis === 'tukar' ? s : { jenis: 'tukar' }))
  const tukar = (k: keyof T) => { const t = { ...tetapan, [k]: !tetapan[k] }; simpanTetapan(t); setTetapan(t) }
  const tajuk = (s: Skrin) => {
    if (s.jenis === 'hari') return panjang(s.d)
    if (s.jenis === 'borang') return s.asal ? 'Ubah acara' : s.isi ? 'Semak acara' : ramai ? `Tambah: ${namaKal(kals, aktif)}` : 'Tambah'
    if (s.jenis === 'urus') return namaKal(kals, s.id)
    return { imbas: 'Scan jemputan', tetapan: 'Tetapan', masuk: 'Masukkan kod', baru: 'Kalendar baru', panjang: 'Cuti panjang', tukar: 'Tengok kalendar', pilih: 'Masuk kalendar dahulu' }[s.jenis]
  }

  const sertaSiap = (id: number) => { kongsi.muat(); setSkrin({ jenis: 'urus', id }) }, keTetapan = () => setSkrin({ jenis: 'tetapan' })
  const diurus = papar?.jenis === 'urus' ? kals.find((k) => k.id === papar.id) : undefined

  return <>
    <Krayon />
    <div class="pentas">{tahun
      ? <Tahun key="tahun" halaman={halaman} tahun={tahun} awal={TAHUN_AWAL} kini={kini} data={DATA} tetapan={tetapan} setTahun={setTahun} buka={(b) => { setBulan(b); setTahun(null) }} bukaPanjang={() => setSkrin({ jenis: 'panjang' })} />
      : <Bulan {...x} key="bulan" siap={siap} punca={kals.find((k) => k.id === aktif) ?? kals[0]} kalendar={ramai ? namaKal(kals, aktif) : ''} halaman={halaman} bulan={bulan} kini={kini} buih={buih} awal={AWAL} setBuih={setBuih} buka={(d) => { setBuih(null); setSkrin({ jenis: 'hari', d }) }} pergi={pergi} balik={() => { setBuih(null); setBulan(ym(kini)) }} tetapkan={() => setSkrin({ jenis: 'tetapan' })} />}</div>
    <div role="status" class="ruang-berjaya">{siap && <Berjaya key={siap.n} s={siap} kals={kals} />}</div>
    <nav aria-label="Menu" class={ramai ? 'empat' : ''}>
      <button aria-label="Bulan" aria-pressed={!tahun} onClick={() => (tahun ? setTahun(null) : setBulan(ym(kini)))}><i><Ikon nama="bulan" /></i></button>
      <button class="tambah" aria-label="Tambah" onClick={() => tambah(bulan === ym(kini) ? kini : `${bulan}-01`)}><i><Ikon nama="tambah" /></i></button>
      <button aria-label="Tahun" aria-pressed={!!tahun} onClick={() => (tahun ? halaman.current?.scrollTo({ top: 0, behavior: tenang() ? 'auto' : 'smooth' }) : setTahun(Math.max(+bulan.slice(0, 4), TAHUN_AWAL)))}><i><Ikon nama="tahun" /></i></button>
      {ramai && <button class="akaun" aria-haspopup="dialog" aria-label={`Kalendar: ${namaKal(kals, aktif)}. Tukar kalendar`} onContextMenu={(e) => e.preventDefault()} onPointerDown={(e) => { tahan.current = e.timeStamp }} onPointerUp={(e) => { if (e.timeStamp - tahan.current > 400) setTimeout(bukaTukar, 50) }} onClick={bukaTukar}><i key={aktif}><Tanda kals={kals} id={aktif} /></i></button>}
    </nav>
    {buih && <button class="tirai" aria-label="Tutup acara" onClick={() => setBuih(null)} />}
    {papar && (
      <Helaian buka={!!skrin} kunci={papar} tajuk={tajuk(papar)} tutup={() => setSkrin(null)}>
        {papar.jenis === 'hari' && <Hari {...x} d={papar.d} lihat={(a, i) => setFoto({ a, i })} tambah={() => tambah(papar.d, { dariHari: true })} ubah={(a) => setSkrin({ jenis: 'borang', d: a.mula, asal: a })} padam={(a) => tulis((s) => s.filter((y) => y.id !== a.id))} />}
        {papar.jenis === 'borang' && <Borang mula={papar.d} dariHari={papar.dariHari} kini={kini} asal={papar.asal} isi={papar.isi} acara={acara} kals={kals} kal={aktif ?? kals[0]?.id} imbas={() => setSkrin({ jenis: 'imbas' })} lapis={(tutup) => setDalam(tutup && { tutup })} simpan={simpan} />}
        {papar.jenis === 'imbas' && <Imbas kini={kini} siap={(isi) => tambah(isi.hasil.mula ?? kini, { isi })} jemput={(kod) => setSkrin({ jenis: 'masuk', kod })} />}
        {papar.jenis === 'tetapan' && <><Keluarga kals={kals} hasil={kongsi.hasil} dibuang={kongsi.dibuang} ubah={kongsi.muat} buka={(id) => setSkrin({ jenis: 'urus', id })} baru={() => setSkrin({ jenis: 'baru' })} masuk={() => setSkrin({ jenis: 'masuk' })} /><Tetapan t={tetapan} tukar={tukar} /></>}
        {papar.jenis === 'baru' && <Masuk baru kals={kals} siap={sertaSiap} kembali={keTetapan} />}
        {papar.jenis === 'masuk' && <Masuk key={papar.kod} kals={kals} kod={papar.kod} siap={sertaSiap} imbas={() => setSkrin({ jenis: 'imbas' })} kembali={keTetapan} />}
        {papar.jenis === 'tukar' && <Tukar kals={kals} aktif={aktif} pilih={(id) => { pilih(id); setSkrin(null) }} urus={() => setSkrin({ jenis: 'tetapan' })} />}
        {papar.jenis === 'pilih' && <Tukar kals={kals} pilih={(id) => { pilih(id); setSkrin({ ...papar, jenis: 'borang' }) }} />}
        {papar.jenis === 'urus' && diurus && <section key={diurus.id} class="keluarga tamat" aria-label={diurus.nama}><Ahli k={diurus} hasil={kongsi.hasil} ubah={() => { kongsi.muat(); if (!muatKalendar().some((k) => k.id === diurus.id)) setSkrin({ jenis: 'tetapan' }) }} /></section>}
        {papar.jenis === 'panjang' && <Panjang data={DATA} tahun={tahun ?? TAHUN_AWAL} />}
      </Helaian>
    )}
    {foto && <Penuh id={foto.a.gambar ?? []} mula={foto.i} nama={foto.a.nama} tutup={() => setFoto(null)} />}
  </>
}
