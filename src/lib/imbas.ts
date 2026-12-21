// Baca QR dan teks kad. Gambar dibaca dalam phone; hanya alamat link dihantar ke server untuk dibuka.
import { bacaQR, cariDariTeks, tempatPeta, type Hasil, type IsiQR } from './kad'
import { bacaMesej, notaMesej } from './mesej'
import type { Tarikh } from './tarikh'

type Pengesan = { detect(k: HTMLCanvasElement): Promise<{ rawValue: string; cornerPoints: { x: number; y: number }[] }[]> }
let pengesan: Pengesan | null | undefined
/** Pembaca QR bawaan Android lebih laju, tetapi tak semua phone ada. */
async function bawaan() {
  if (pengesan !== undefined) return pengesan
  const B = (globalThis as { BarcodeDetector?: { new (x: object): Pengesan; getSupportedFormats(): Promise<string[]> } }).BarcodeDetector
  try { pengesan = B && (await B.getSupportedFormats()).includes('qr_code') ? new B({ formats: ['qr_code'] }) : null } catch { pengesan = null }
  return pengesan
}

/** Semua QR dalam gambar. Kad selalunya ada beberapa: peta, RSVP dan DuitNow. QR yang dibaca ditutup putih supaya tak mengganggu bacaan tulisan. */
export async function cariQR(k: HTMLCanvasElement, had = 4): Promise<string[]> {
  const c = k.getContext('2d', { willReadFrequently: true })!, jumpa: string[] = []
  const tutup = (bucu: { x: number; y: number }[]) => { c.fillStyle = c.strokeStyle = '#fff'; c.lineWidth = 8; c.beginPath(); bucu.forEach((p) => c.lineTo(p.x, p.y)); c.closePath(); c.fill(); c.stroke() }
  try {
    for (const x of (await (await bawaan())?.detect(k)) ?? []) { jumpa.push(x.rawValue); tutup(x.cornerPoints) }
  } catch { pengesan = null }
  if (jumpa.length) return jumpa
  const { default: jsQR } = await import('jsqr')
  while (jumpa.length < had) {
    const r = jsQR(c.getImageData(0, 0, k.width, k.height).data, k.width, k.height, { inversionAttempts: 'attemptBoth' })
    if (!r) break
    if (r.data) jumpa.push(r.data)
    const l = r.location
    tutup([l.topLeftCorner, l.topRightCorner, l.bottomRightCorner, l.bottomLeftCorner])
  }
  return jumpa
}

/** Teks pada kad. Fail pembaca (kira-kira 5 MB) dimuat turun kali pertama sahaja; lihat sw.js. */
export async function bacaTeks(k: HTMLCanvasElement, maju: (n: number) => void, isyarat: AbortSignal): Promise<string> {
  // Tulisan kecil lebih mudah dibaca bila dibesarkan
  const s = Math.min(3, Math.max(1, 1800 / Math.max(k.width, k.height))), b = document.createElement('canvas')
  b.width = k.width * s; b.height = k.height * s
  b.getContext('2d')!.drawImage(k, 0, 0, b.width, b.height)
  const { createWorker, PSM } = await import('tesseract.js')
  if (!(await fetch(__SCAN__ + '/worker.min.js', { signal: isyarat })).ok) throw new Error('pembaca')
  const w = await createWorker('msa', 1, {
    workerPath: __SCAN__ + '/worker.min.js', corePath: __SCAN__, langPath: __SCAN__, workerBlobURL: false, cacheMethod: 'none', gzip: true,
    logger: (m) => { if (m.status === 'recognizing text') maju(m.progress) }, errorHandler: () => {},
  })
  try {
    await w.setParameters({ tessedit_pageseg_mode: PSM.AUTO })
    const tamat = new Promise<never>((_, tidak) => { isyarat.addEventListener('abort', () => tidak(isyarat.reason)); if (isyarat.aborted) tidak(isyarat.reason) })
    return (await Promise.race([w.recognize(b), tamat])).data.text
  } finally { void w.terminate() }
}

type Halaman = { akhir: string; tajuk: string; teks: string }
async function bukaPautan(url: string, isyarat: AbortSignal): Promise<Halaman | null> {
  try {
    const r = await fetch('/api/pautan', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url }), signal: AbortSignal.any([isyarat, AbortSignal.timeout(12_000)]) })
    return r.ok ? ((await r.json()) as Halaman) : null
  } catch { return null }
}

export type Imbasan = { hasil: Hasil; gagalPautan?: boolean }
/** Satukan isi QR dengan apa yang dibaca pada kad. QR lebih tepat, jadi ia diutamakan. */
export async function kumpul(isi: IsiQR[], dariKad: Hasil, kini: Tarikh, isyarat: AbortSignal): Promise<Imbasan> {
  const acara = isi.find((x) => x.jenis === 'acara')
  if (acara) return { hasil: { ...dariKad, ...acara.hasil } }
  let hasil = { ...dariKad }, gagalPautan = false
  const nota: string[] = []
  const link = isi.filter((x) => x.jenis === 'pautan'), buka = await Promise.all(link.map((x) => bukaPautan(x.url, isyarat)))
  link.forEach(({ url }, i) => {
    const h = buka[i], peta = tempatPeta(h?.akhir ?? url)
    if (url.length <= 400) nota.push(url)
    if (peta) hasil.tempat = hasil.tempat ?? peta
    else if (h) { const x = cariDariTeks(h.teks, kini); hasil = { ...hasil, ...x, nama: x.nama ?? hasil.nama ?? (h.tajuk.slice(0, 80) || undefined) } } else gagalPautan = true
  })
  for (const x of isi) if (x.jenis === 'teks') { hasil = { ...cariDariTeks(x.teks, kini), ...hasil }; nota.push(x.teks) }
  const n = nota.join('\n').slice(0, 500)
  if (n) hasil.nota = n
  return { hasil, gagalPautan }
}
/** Mesej yang ditampal. Link hanya dibuka kalau ada butiran yang tiada dalam mesej itu sendiri. */
export async function kumpulMesej(teks: string, kini: Tarikh, isyarat: AbortSignal): Promise<Imbasan & { relatif: boolean }> {
  const { hasil: h, link, relatif } = bacaMesej(teks, kini), nota = notaMesej(teks)
  if ((h.nama && h.mula && h.masa && h.tempat) || !link.length) return { hasil: { ...h, nota }, relatif }
  const x = await kumpul(link.slice(0, 3).map((url) => ({ jenis: 'pautan', url })), {}, kini, isyarat)
  // Tarikh penuh dalam link lebih pasti daripada "Sabtu ni"
  const hasil = { ...x.hasil, ...h, nota }
  if (relatif && x.hasil.mula) { hasil.mula = x.hasil.mula; hasil.tamat = x.hasil.tamat }
  return { hasil, gagalPautan: x.gagalPautan, relatif: relatif && !x.hasil.mula }
}
export { bacaQR }
