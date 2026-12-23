import { useEffect, useRef, useState } from 'preact/hooks'
import { kanvas, kecilkan, type GambarBaru } from '../lib/gambar'
import { bacaTeks, cariQR, kumpul } from '../lib/imbas'
import { kodPautan } from '../lib/keluarga'
import { bacaQR, cariDariTeks, type Hasil, type IsiQR } from '../lib/kad'
import type { Tarikh } from '../lib/tarikh'

/** Apa yang dijumpai, untuk mengisi borang. Tiada apa disimpan sebelum orang tekan Simpan. */
export type Isi = { hasil: Hasil; gambar: GambarBaru[]; mesej: string }

const PERLU: [keyof Hasil, string][] = [['nama', 'aktiviti'], ['mula', 'tarikh'], ['masa', 'masa'], ['tempat', 'tempat']]
export const mesej = (h: Hasil, tambahan: string) => {
  const tiada = PERLU.filter(([k]) => !h[k]).map(([, n]) => n)
  return [tambahan, tiada.length === PERLU.length ? 'Butiran acara tak dapat dibaca. Isi sendiri di bawah.' : `Sudah diisi. Semak dahulu sebelum simpan.${tiada.length ? ` Tak jumpa: ${tiada.join(', ')}.` : ''}`].filter(Boolean).join(' ')
}

/** jemput = QR itu jemputan masuk kalendar, bukan kad acara. */
export function Imbas({ kini, siap, jemput }: { kini: Tarikh; siap(x: Isi): void; jemput(kod: string): void }) {
  const video = useRef<HTMLVideoElement>(null), henti = useRef(new AbortController())
  const [kamera, setKamera] = useState<'buka' | 'hidup' | 'tiada' | 'rehat'>('buka'), [kerja, setKerja] = useState(''), [nota, setNota] = useState('')
  useEffect(() => () => henti.current.abort(), [])

  const tamat = async (isi: IsiQR[], dariKad: Hasil, gambar: GambarBaru[], tambahan = '') => {
    const s = henti.current.signal
    if (isi.some((x) => x.jenis === 'pautan')) setKerja('Membuka link…')
    const { hasil, gagalPautan } = await kumpul(isi, dariKad, kini, s)
    if (!s.aborted) siap({ hasil, gambar, mesej: mesej(hasil, tambahan || (gagalPautan ? 'Link tak dapat dibuka.' : '')) })
  }

  // Kamera hidup semasa skrin ini terbuka sahaja
  const aktif = kamera === 'buka' || kamera === 'hidup'
  useEffect(() => {
    if (!aktif || kerja) return
    let hidup = true, jam = 0, arus: MediaStream | undefined
    const k = document.createElement('canvas'), c = k.getContext('2d', { willReadFrequently: true })!
    const cuba = async () => {
      const v = video.current
      if (hidup && v && v.readyState >= 2 && v.videoWidth) {
        const s = Math.min(1, 900 / Math.max(v.videoWidth, v.videoHeight))
        k.width = v.videoWidth * s; k.height = v.videoHeight * s
        c.drawImage(v, 0, 0, k.width, k.height)
        const q = (await cariQR(k, 1).catch(() => []))[0], isi = q && bacaQR(q)
        if (!hidup) return
        const kod = q && kodPautan(q)
        if (kod) return jemput(kod)
        if (isi && isi.jenis === 'bayaran') setNota('Itu QR bayaran, bukan jemputan. Ambil gambar kad sahaja.')
        else if (isi) { setKerja('Membaca QR…'); void tamat([isi], {}, []); return }
      }
      if (hidup) jam = window.setTimeout(cuba, 200)
    }
    void (async () => {
      try {
        arus = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 1280 } } })
        if (!hidup) return arus.getTracks().forEach((t) => t.stop())
        const v = video.current!
        v.srcObject = arus
        await v.play()
        if (hidup) { setKamera('hidup'); void cuba() }
      } catch { if (hidup) setKamera('tiada') }
    })()
    return () => { hidup = false; clearTimeout(jam); arus?.getTracks().forEach((t) => t.stop()) }
  }, [aktif, !!kerja])

  const bacaGambar = async (f: File) => {
    const s = henti.current.signal
    setKerja('Membaca kad…'); setNota('')
    try {
      const k = await kanvas(f, 2400), qr = await cariQR(k), kod = qr.map(kodPautan).find(Boolean)
      if (s.aborted) return
      if (kod) return jemput(kod)
      const gambar = [await kecilkan(f)], isi = qr.map(bacaQR)
      if (isi.some((x) => x.jenis === 'acara' && x.hasil.mula && x.hasil.nama)) return await tamat(isi, {}, gambar)
      let teks = '', tambahan = ''
      try { teks = await bacaTeks(k, (n) => setKerja(`Membaca kad… ${Math.round(n * 100)}%`), AbortSignal.any([s, AbortSignal.timeout(90_000)])) } catch { tambahan = 'Tulisan pada kad tak dapat dibaca. Pastikan ada internet untuk scan kali pertama.' }
      if (!s.aborted) await tamat(isi, cariDariTeks(teks, kini), gambar, tambahan)
    } catch { if (!s.aborted) { setKerja(''); setKamera('buka'); setNota('Gambar itu tak dapat dibuka. Cuba gambar lain.') } }
  }
  const pilih = (kamera: boolean) => (
    <input type="file" accept="image/*" capture={kamera ? 'environment' : undefined} onClick={() => setKamera('rehat')} onCancel={() => setKamera('buka')}
      onChange={(e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (f) void bacaGambar(f); else setKamera('buka') }} />
  )

  if (kerja) return <div class="imbas"><p role="status" class="kerja"><i />{kerja}</p><p>Kad kahwin ambil masa sikit, terutama kali pertama.</p></div>
  return (
    <div class="imbas">
      {kamera === 'tiada' ? <p>Kamera tak dapat dibuka. Ambil atau pilih gambar kad di bawah.</p> : <>
        <div class="kamera"><video ref={video} muted playsInline aria-label="Pandangan kamera" /></div>
        <p>Halakan kamera pada QR. Kad tanpa QR, ambil gambarnya.</p>
      </>}
      {nota && <p role="alert" class="ralat">{nota}</p>}
      <label class="fail utama">Ambil gambar kad{pilih(true)}</label>
      <label class="fail">Pilih gambar dari phone{pilih(false)}</label>
    </div>
  )
}
