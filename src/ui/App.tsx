import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import d26 from '../data/cuti-2026.json'
import d27 from '../data/cuti-2027.json'
import type { Acara } from '../lib/acara'
import { gabung } from '../lib/cuti'
import { muatAcara, muatTetapan, simpanAcara, simpanTetapan, type Tetapan as T } from '../lib/simpanan'
import { geserBulan, hariIni, panjang, ym, type Tarikh } from '../lib/tarikh'
import { Bulan } from './Bulan'
import { Borang, Hari, Helaian, Panjang, Tetapan } from './Helaian'
import { Ikon, Krayon } from './Lukisan'
import { Tahun } from './Tahun'

const DATA = gabung([d26, d27])
const AWAL = '2026-12' // data 2026 hanya ada Disember
const TAHUN_AWAL = 2027

type Skrin = { jenis: 'hari'; d: Tarikh } | { jenis: 'borang'; d: Tarikh; asal?: Acara } | { jenis: 'tetapan' } | { jenis: 'panjang' }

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
  const x = useMemo(() => ({ data: DATA, acara, tetapan }), [acara, tetapan])

  const semalam = useRef(kini)
  useEffect(() => {
    const lama = ym(semalam.current)
    semalam.current = kini
    setBulan((b) => (b === lama ? ym(kini) : b))
  }, [kini])
  useEffect(() => { document.documentElement.classList.toggle('besar', tetapan.besar) }, [tetapan.besar])
  // Versi baru tak boleh memuat semula page semasa helaian terbuka (lihat main.tsx)
  useEffect(() => { document.documentElement.toggleAttribute('data-sibuk', !!skrin) }, [skrin])
  useKembali((tahun ? 1 : 0) + (skrin || buih ? 1 : 0), () => { if (skrin) setSkrin(null); else if (buih) setBuih(null); else setTahun(null) })

  const pergi = (n: number) => { const b = geserBulan(bulan, n); if (b >= AWAL) { setBuih(null); setBulan(b) } }
  /** Baca semula sebelum tulis, supaya acara dari tetingkap lain tak ditimpa. */
  const tulis = (ubah: (a: Acara[]) => Acara[]) => {
    const baru = ubah(muatAcara())
    if (!simpanAcara(baru)) return false
    setAcara(baru)
    setSkrin(null)
    return true
  }
  const simpan = (a: Acara) => {
    if (!tulis((s) => [...s.filter((y) => y.id !== a.id), a])) return false
    setTahun(null)
    if (ym(a.mula) >= AWAL) setBulan(ym(a.mula))
    void navigator.storage?.persist?.() // minta browser jangan buang acara bila ruang phone penuh
    return true
  }
  const tukar = (k: keyof T) => { const t = { ...tetapan, [k]: !tetapan[k] }; simpanTetapan(t); setTetapan(t) }
  const tajuk = (s: Skrin) => (s.jenis === 'hari' ? panjang(s.d) : s.jenis === 'borang' ? (s.asal ? 'Ubah acara' : 'Tambah sendiri') : s.jenis === 'tetapan' ? 'Nak tunjuk apa?' : 'Cuti panjang')

  return <>
    <Krayon />
    {tahun
      ? <Tahun tahun={tahun} awal={TAHUN_AWAL} kini={kini} data={DATA} tetapan={tetapan} setTahun={setTahun} buka={(b) => { setBulan(b); setTahun(null) }} bukaPanjang={() => setSkrin({ jenis: 'panjang' })} />
      : <Bulan {...x} key={bulan} bulan={bulan} kini={kini} buih={buih} awal={AWAL} setBuih={setBuih} buka={(d) => { setBuih(null); setSkrin({ jenis: 'hari', d }) }} pergi={pergi} balik={() => { setBuih(null); setBulan(ym(kini)) }} />}
    <nav aria-label="Menu">
      <button aria-pressed={!tahun} onClick={() => setTahun(null)}><Ikon nama="bulan" />Bulan</button>
      <button aria-pressed={!!tahun} onClick={() => setTahun(tahun ?? Math.max(+bulan.slice(0, 4), TAHUN_AWAL))}><Ikon nama="tahun" />Tahun</button>
      <button onClick={() => setSkrin({ jenis: 'borang', d: bulan === ym(kini) ? kini : `${bulan}-01` })}><span class="bulatan"><Ikon nama="tambah" /></span>Tambah</button>
      <button onClick={() => setSkrin({ jenis: 'tetapan' })}><Ikon nama="tetapan" />Tetapan</button>
    </nav>
    {buih && <button class="tirai" aria-label="Tutup acara" onClick={() => setBuih(null)} />}
    {skrin && (
      <Helaian key={skrin.jenis} tajuk={tajuk(skrin)} bulan={+('d' in skrin ? skrin.d : bulan).slice(5, 7)} tutup={() => setSkrin(null)}>
        {skrin.jenis === 'hari' && <Hari {...x} d={skrin.d} tambah={() => setSkrin({ jenis: 'borang', d: skrin.d })} ubah={(a) => setSkrin({ jenis: 'borang', d: a.mula, asal: a })} padam={(a) => tulis((s) => s.filter((y) => y.id !== a.id))} />}
        {skrin.jenis === 'borang' && <Borang mula={skrin.d} asal={skrin.asal} simpan={simpan} />}
        {skrin.jenis === 'tetapan' && <Tetapan t={tetapan} tukar={tukar} />}
        {skrin.jenis === 'panjang' && <Panjang data={DATA} tahun={tahun ?? TAHUN_AWAL} />}
      </Helaian>
    )}
  </>
}
