import { useEffect, useRef, useState } from 'preact/hooks'
import { kumpulMesej } from '../lib/imbas'
import type { Tarikh } from '../lib/tarikh'
import { mesej, type Isi } from './Imbas'

/** Tampal mesej jemputan. Kalau ada butiran dijumpai, borang Tambah dibuka dengan butiran itu. */
export function Tampal({ kini, siap }: { kini: Tarikh; siap(x: Isi): void }) {
  const [teks, setTeks] = useState(''), [ralat, setRalat] = useState(''), [kerja, setKerja] = useState(false), henti = useRef(new AbortController())
  useEffect(() => {
    // Mesej yang baru disalin terus dimasukkan kalau phone benarkan; kalau tidak, orang tampal sendiri
    void (async () => { try { const s = await navigator.clipboard.readText(); if (s.trim() && !henti.current.signal.aborted) setTeks((t) => t || s) } catch { /* tiada kebenaran */ } })()
    return () => henti.current.abort()
  }, [])
  const baca = async (e: Event) => {
    e.preventDefault()
    if (kerja) return
    if (!teks.trim()) return setRalat('Tampal mesej dahulu.')
    setRalat(''); setKerja(true)
    const { hasil: h, gagalPautan, relatif } = await kumpulMesej(teks.slice(0, 20_000), kini, henti.current.signal)
    if (henti.current.signal.aborted) return
    setKerja(false)
    if (!h.mula && !h.nama) return setRalat('Tak jumpa butiran acara dalam mesej ini. Semak mesej, atau isi sendiri dalam Tambah.')
    siap({ hasil: h, gambar: [], mesej: mesej(h, relatif ? 'Tarikh dikira dari hari ini.' : gagalPautan ? 'Link tak dapat dibuka.' : '') })
  }
  return (
    <form class="borang" onSubmit={baca} noValidate>
      <label>Mesej jemputan<textarea rows={9} maxLength={20_000} placeholder="Tekan lama di sini, kemudian pilih Tampal atau Paste" value={teks} onInput={(e) => { setTeks(e.currentTarget.value); setRalat('') }} /></label>
      {ralat && <p role="alert" class="ralat">{ralat}</p>}
      <button class="utama" disabled={kerja}>{kerja ? 'Membaca…' : 'Isi borang'}</button>
      {teks && !kerja && <button type="button" class="teks" onClick={() => { setTeks(''); setRalat('') }}>Kosongkan</button>}
    </form>
  )
}
