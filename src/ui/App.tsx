import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import d26 from '../data/cuti-2026.json'
import d27 from '../data/cuti-2027.json'
import type { Acara } from '../lib/acara'
import { gabung, type DataTahun } from '../lib/cuti'
import { kemasGambar, padamGambar, simpanGambar, type GambarBaru } from '../lib/gambar'
import { pemilik } from '../lib/kandungan'
import { beza, segerak, tandaBelum, type Hasil } from '../lib/keluarga'
import { muatAcara, muatKeluarga, muatTetapan, simpanAcara, simpanTetapan, type Tetapan as T } from '../lib/simpanan'
import { geserBulan, hariIni, panjang, ym, type Tarikh } from '../lib/tarikh'
import { Bulan } from './Bulan'
import { Borang, Hari, Helaian, Panjang, Tetapan } from './Helaian'
import { Penuh } from './Gambar'
import { tenang, useLuncur } from './gerak'
import { Imbas, type Isi } from './Imbas'
import { Keluarga } from './Keluarga'
import { Ikon, Krayon } from './Lukisan'
import { Tahun } from './Tahun'
import { Tampal } from './Tampal'

const DATA = gabung([d26, d27] as DataTahun[])
const AWAL = '2026-12' // data 2026 hanya ada Disember
const TAHUN_AWAL = 2027

type Skrin = { jenis: 'hari'; d: Tarikh } | { jenis: 'borang'; d: Tarikh; asal?: Acara; isi?: Isi } | { jenis: 'tampal' } | { jenis: 'imbas' } | { jenis: 'tetapan'; kod?: string } | { jenis: 'panjang' }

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

/** Hantar dan terima perubahan keluarga: bila app dibuka, bila internet kembali, dan setiap 30 saat semasa dilihat. */
function useKeluarga(ubah: () => void) {
  const [k, setK] = useState(muatKeluarga), [hasil, setHasil] = useState<Hasil | null>(null), ada = !!k
  const jalan = useRef(async () => {
    if (!muatKeluarga()) return
    const h = await segerak()
    setHasil(h); setK(muatKeluarga()); ubah()
  }).current
  useEffect(() => {
    if (!ada) return
    const nampak = () => { if (document.visibilityState === 'visible') void jalan() }, jam = setInterval(nampak, 30_000)
    nampak()
    document.addEventListener('visibilitychange', nampak)
    addEventListener('online', nampak)
    return () => { clearInterval(jam); document.removeEventListener('visibilitychange', nampak); removeEventListener('online', nampak) }
  }, [ada])
  return { k, hasil, jalan, muat: () => { setK(muatKeluarga()); void jalan() } }
}

/** Kod dari link jemputan, contohnya /#kod=ABCDEFGH. Dibuang dari alamat selepas dibaca. */
const kodLink = () => {
  const k = location.hash.match(/^#kod=([a-z0-9]{8})$/i)?.[1]
  if (k) history.replaceState(history.state, '', location.pathname)
  return k?.toUpperCase()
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
  const [foto, setFoto] = useState<{ a: Acara; i: number } | null>(null)
  const keluarga = useKeluarga(() => setAcara((s) => { const b = muatAcara(); return JSON.stringify(b) === JSON.stringify(s) ? s : b }))
  const papar = useLambat(skrin), halaman = useLuncur(tahun ? 'tahun' : 'bulan')
  const x = useMemo(() => ({ data: DATA, acara, tetapan, ahli: keluarga.k?.ahli }), [acara, tetapan, keluarga.k])

  const semalam = useRef(kini)
  useEffect(() => {
    const lama = ym(semalam.current)
    semalam.current = kini
    setBulan((b) => (b === lama ? ym(kini) : b))
  }, [kini])
  useEffect(() => {
    const f = () => { const kod = kodLink(); if (kod) setSkrin({ jenis: 'tetapan', kod }) }
    f()
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  useEffect(() => { void kemasGambar(muatAcara()).catch(() => {}) }, [])
  // Versi baru tak boleh memuat semula page semasa helaian terbuka (lihat main.tsx)
  useEffect(() => { document.documentElement.toggleAttribute('data-sibuk', !!skrin) }, [skrin])
  useKembali((tahun ? 1 : 0) + (skrin || buih ? 1 : 0) + (foto ? 1 : 0), () => { if (foto) setFoto(null); else if (skrin) setSkrin(null); else if (buih) setBuih(null); else setTahun(null) })

  const pergi = (n: number) => { const b = geserBulan(bulan, n); if (b < AWAL) return false; setBuih(null); setBulan(b); return true }
  /** Baca semula sebelum tulis, supaya acara dari tetingkap lain tak ditimpa. */
  const tulis = (ubah: (a: Acara[]) => Acara[]) => {
    const lama = muatAcara(), baru = ubah(lama)
    if (!simpanAcara(baru)) return false
    const guna = new Set(baru.flatMap((a) => a.gambar ?? [])), lebih = lama.flatMap((a) => a.gambar ?? []).filter((g) => !guna.has(g))
    if (lebih.length) void padamGambar(lebih).catch(() => {})
    tandaBelum(beza(lama, baru))
    void keluarga.jalan()
    setAcara(baru)
    setSkrin(null)
    return true
  }
  /** Gambar dahulu, kemudian acara, supaya acara tak pernah menunjuk gambar yang gagal disimpan. */
  const simpan = async (a: Acara, gambar: GambarBaru[]) => {
    if (gambar.length) try { await simpanGambar(gambar) } catch { return false }
    if (!tulis((s) => [...s.filter((y) => y.id !== a.id), a])) return false
    setTahun(null)
    if (ym(a.mula) >= AWAL) setBulan(ym(a.mula))
    void navigator.storage?.persist?.() // minta browser jangan buang acara bila ruang phone penuh
    return true
  }
  const tukar = (k: keyof T) => { const t = { ...tetapan, [k]: !tetapan[k] }; simpanTetapan(t); setTetapan(t) }
  const tajuk = (s: Skrin) => (s.jenis === 'hari' ? panjang(s.d) : s.jenis === 'borang' ? (s.asal ? 'Ubah acara' : s.isi ? 'Semak acara' : 'Tambah') : s.jenis === 'tampal' ? 'Tampal mesej' : s.jenis === 'imbas' ? 'Scan jemputan' : s.jenis === 'tetapan' ? 'Tetapan' : 'Cuti panjang')

  return <>
    <Krayon />
    <div class="pentas">{tahun
      ? <Tahun key="tahun" halaman={halaman} tahun={tahun} awal={TAHUN_AWAL} kini={kini} data={DATA} tetapan={tetapan} setTahun={setTahun} buka={(b) => { setBulan(b); setTahun(null) }} bukaPanjang={() => setSkrin({ jenis: 'panjang' })} />
      : <Bulan {...x} key="bulan" halaman={halaman} bulan={bulan} kini={kini} buih={buih} awal={AWAL} setBuih={setBuih} buka={(d) => { setBuih(null); setSkrin({ jenis: 'hari', d }) }} pergi={pergi} balik={() => { setBuih(null); setBulan(ym(kini)) }} />}</div>
    <nav aria-label="Menu">
      <button aria-pressed={!tahun} onClick={() => setTahun(null)}><Ikon nama="bulan" />Bulan</button>
      <button aria-pressed={!!tahun} onClick={() => setTahun(tahun ?? Math.max(+bulan.slice(0, 4), TAHUN_AWAL))}><Ikon nama="tahun" />Tahun</button>
      <button onClick={() => setSkrin({ jenis: 'borang', d: bulan === ym(kini) ? kini : `${bulan}-01` })}><span class="bulatan"><Ikon nama="tambah" /></span>Tambah</button>
      <button onClick={() => setSkrin({ jenis: 'imbas' })}><Ikon nama="imbas" />Scan</button>
      <button onClick={() => setSkrin({ jenis: 'tetapan' })}><Ikon nama="tetapan" />Tetapan</button>
    </nav>
    {buih && <button class="tirai" aria-label="Tutup acara" onClick={() => setBuih(null)} />}
    {papar && (
      <Helaian buka={!!skrin} kunci={papar} tajuk={tajuk(papar)} bulan={+('d' in papar ? papar.d : bulan).slice(5, 7)} tutup={() => setSkrin(null)}
        sisi={papar.jenis === 'borang' && !papar.asal && !papar.isi && <button class="tampal" aria-label="Tampal mesej jemputan" onClick={() => setSkrin({ jenis: 'tampal' })}><Ikon nama="tampal" />Tampal</button>}>
        {papar.jenis === 'hari' && <Hari {...x} d={papar.d} lihat={(a, i) => setFoto({ a, i })} tambah={() => setSkrin({ jenis: 'borang', d: papar.d })} ubah={(a) => setSkrin({ jenis: 'borang', d: a.mula, asal: a })} padam={(a) => tulis((s) => s.filter((y) => y.id !== a.id))} />}
        {papar.jenis === 'borang' && <Borang mula={papar.d} asal={papar.asal} isi={papar.isi} keluarga={!!keluarga.k} milik={papar.asal && pemilik(papar.asal, keluarga.k?.ahli)} simpan={simpan} />}
        {papar.jenis === 'tampal' && <Tampal kini={kini} siap={(isi) => setSkrin({ jenis: 'borang', d: isi.hasil.mula ?? kini, isi })} />}
        {papar.jenis === 'imbas' && <Imbas kini={kini} siap={(isi) => setSkrin({ jenis: 'borang', d: isi.hasil.mula ?? kini, isi })} />}
        {papar.jenis === 'tetapan' && <><Keluarga k={keluarga.k} hasil={keluarga.hasil} kod={papar.kod} ubah={keluarga.muat} /><Tetapan t={tetapan} tukar={tukar} /></>}
        {papar.jenis === 'panjang' && <Panjang data={DATA} tahun={tahun ?? TAHUN_AWAL} />}
      </Helaian>
    )}
    {foto && <Penuh id={foto.a.gambar ?? []} mula={foto.i} nama={foto.a.nama} tutup={() => setFoto(null)} />}
  </>
}
