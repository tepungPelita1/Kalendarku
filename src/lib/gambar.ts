// Gambar acara. Disimpan dalam IndexedDB phone ini; acara hanya menyimpan id gambarnya.
import { idBaru, type Acara } from './acara'

export const HAD_GAMBAR = 10
export type GambarBaru = { id: string; blob: Blob }
const SISI = 1600, SAIZ = 500_000, SEHARI = 864e5

/** Lukis gambar pada kanvas, dikecilkan kalau sisi panjangnya melebihi had. Butiran lokasi dalam gambar turut hilang. */
export async function kanvas(f: Blob, had: number): Promise<HTMLCanvasElement> {
  const b = await createImageBitmap(f), k = document.createElement('canvas'), s = Math.min(1, had / Math.max(b.width, b.height))
  k.width = Math.max(1, Math.round(b.width * s)); k.height = Math.max(1, Math.round(b.height * s))
  const c = k.getContext('2d', { willReadFrequently: true })!
  c.fillStyle = '#fff'; c.fillRect(0, 0, k.width, k.height)
  c.drawImage(b, 0, 0, k.width, k.height)
  b.close()
  return k
}
export async function kecilkan(f: Blob): Promise<GambarBaru> {
  const k = await kanvas(f, SISI)
  let blob: Blob | null = null
  for (const q of [0.85, 0.7, 0.55, 0.4]) {
    blob = await new Promise<Blob | null>((s) => k.toBlob(s, 'image/jpeg', q))
    if (!blob) throw new Error('kanvas')
    if (blob.size <= SAIZ) break
  }
  return { id: idBaru(), blob: blob! }
}

let db: Promise<IDBDatabase> | undefined
const buka = () => (db ??= new Promise<IDBDatabase>((ya, tidak) => {
  const q = indexedDB.open('kalendarku', 1)
  q.onupgradeneeded = () => { q.result.createObjectStore('gambar') }
  q.onsuccess = () => { q.result.onclose = () => { db = undefined }; ya(q.result) }
  q.onerror = () => tidak(q.error)
}).catch((e) => { db = undefined; throw e }))

const urus = async <T>(mod: IDBTransactionMode, buat: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> => {
  const d = await buka()
  return new Promise((ya, tidak) => {
    const t = d.transaction('gambar', mod), q = buat(t.objectStore('gambar'))
    t.oncomplete = () => ya(q ? q.result : undefined)
    t.onabort = t.onerror = () => tidak(t.error)
  })
}

export const ambilGambar = (id: string) => urus<Blob>('readonly', (s) => s.get(id))
export const simpanGambar = (g: GambarBaru[]) => urus('readwrite', (s) => { for (const x of g) s.put(x.blob, x.id) })
export const padamGambar = (id: string[]) => urus('readwrite', (s) => { for (const x of id) s.delete(x) })

/** Buang gambar tanpa acara (contohnya app ditutup separuh jalan). Yang baru dibiarkan kerana mungkin sedang disimpan. */
export async function kemasGambar(semua: Acara[], kini = Date.now()) {
  const guna = new Set(semua.flatMap((a) => a.gambar ?? []))
  const id = ((await urus<IDBValidKey[]>('readonly', (s) => s.getAllKeys())) ?? []).map(String)
  const lebih = id.filter((x) => !guna.has(x) && kini - parseInt(x, 36) > SEHARI)
  if (lebih.length) await padamGambar(lebih)
}
