import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { ambilGambar, HAD_GAMBAR, kecilkan, type GambarBaru } from '../lib/gambar'
import { gambarKeluarga } from '../lib/keluarga'

/** Satu gambar dari simpanan phone, atau gambar baru yang belum disimpan. */
export function Foto({ id, blob, alt = '' }: { id: string; blob?: Blob; alt?: string }) {
  const [url, setUrl] = useState(''), [hilang, setHilang] = useState(false)
  useEffect(() => {
    let u = '', hidup = true
    void (blob ? Promise.resolve(blob) : ambilGambar(id).catch(() => undefined).then((b) => b ?? gambarKeluarga(id))).catch(() => undefined).then((b) => {
      if (!hidup) return
      if (b) setUrl((u = URL.createObjectURL(b))); else setHilang(true)
    })
    return () => { hidup = false; if (u) URL.revokeObjectURL(u) }
  }, [id, blob])
  return url ? <img class="foto" src={url} alt={alt} /> : <span class="foto">{hilang && 'Gambar tiada'}</span>
}

/** Gambar penuh. Leret ke tepi untuk gambar lain. */
export function Penuh({ id, mula, nama, tutup }: { id: string[]; mula: number; nama: string; tutup(): void }) {
  const r = useRef<HTMLDialogElement>(null), jalur = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { r.current?.showModal(); if (jalur.current) jalur.current.scrollLeft = mula * jalur.current.clientWidth }, [])
  return (
    <dialog ref={r} class="penuh" aria-label={`Gambar ${nama}`} onCancel={(e) => { e.preventDefault(); tutup() }}>
      <div ref={jalur} class="jalur-foto">{id.map((x, i) => <div key={x}><Foto id={x} alt={`${nama}, gambar ${i + 1} daripada ${id.length}`} /></div>)}</div>
      <button onClick={tutup}>Tutup</button>
    </dialog>
  )
}

export type Pilihan = { id: string; blob?: Blob }
/** Pilih gambar dalam borang. Belum disimpan sehingga borang disimpan. */
export function PilihGambar({ gambar, ubah }: { gambar: Pilihan[]; ubah(f: (g: Pilihan[]) => Pilihan[]): void }) {
  const [sibuk, setSibuk] = useState(false), [mesej, setMesej] = useState(''), hidup = useRef(true)
  useEffect(() => () => { hidup.current = false }, [])
  const tambah = async (f: File[]) => {
    const muat = f.slice(0, HAD_GAMBAR - gambar.length), baru: GambarBaru[] = []
    let gagal = 0
    setSibuk(true); setMesej('')
    for (const x of muat) try { baru.push(await kecilkan(x)) } catch { gagal++ } // satu demi satu supaya memori phone tak penuh
    if (!hidup.current) return
    ubah((g) => [...g, ...baru])
    setSibuk(false)
    setMesej([gagal && `${gagal} gambar tak dapat dibaca.`, f.length > muat.length && `Had ${HAD_GAMBAR} gambar setiap acara.`].filter(Boolean).join(' '))
  }
  const pilih = (kamera: boolean) => <input type="file" accept="image/*" capture={kamera ? 'environment' : undefined} multiple={!kamera} disabled={sibuk} onChange={(e) => { const f = [...(e.currentTarget.files ?? [])]; e.currentTarget.value = ''; if (f.length) void tambah(f) }} />
  return (
    <div class="pilih-gambar" role="group" aria-label="Gambar">
      <span>Gambar (kalau ada)</span>
      {gambar.length > 0 && <div class="petak-foto">{gambar.map((g, i) => <div key={g.id}><Foto {...g} alt={`Gambar ${i + 1}`} /><button type="button" aria-label={`Buang gambar ${i + 1}`} onClick={() => ubah((s) => s.filter((x) => x.id !== g.id))}><i>×</i></button></div>)}</div>}
      {sibuk && <p role="status">Sedang tambah…</p>}
      {gambar.length < HAD_GAMBAR && <div class="dua-pilih">
        <label class="fail">Ambil gambar{pilih(true)}</label>
        <label class="fail">Pilih gambar{pilih(false)}</label>
      </div>}
      {mesej && <p role="alert" class="ralat">{mesej}</p>}
    </div>
  )
}
