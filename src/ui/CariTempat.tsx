import type { RefObject } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { peta } from '../lib/acara'
import { cariTempat, tulisTempat, type Tempat } from '../lib/tempat'
import { Ikon } from './Lukisan'

export const Peta = ({ tempat, nota, ringkas }: { tempat: string; nota: string; ringkas?: boolean }) => { const ke = peta(tempat, nota); return ke ? <a class={ringkas ? 'peta-ringkas' : 'kedua peta'} href={ke} target="_blank" rel="noopener noreferrer" aria-label="Buka di Google Maps">{ringkas ? 'Peta' : <><Ikon nama="peta" />Buka di Google Maps</>}</a> : null }

/** Kotak carian tempat dengan cadangan di bawah. Apa yang ditaip terus dipakai, jadi "Rumah Tok" pun boleh. */
export function CariTempat({ nilai, nota, medan, ubah, pilih }: { nilai: string; nota: string; medan: RefObject<HTMLInputElement | null>; ubah(t: string): void; pilih(t: string): void }) {
  const [cari, setCari] = useState(''), [hasil, setHasil] = useState<Tempat[] | null | undefined>() // undefined = sedang mencari
  const q = cari.trim()
  useEffect(() => {
    if (q.length < 3) return
    setHasil(undefined)
    const henti = new AbortController(), j = setTimeout(() => void cariTempat(q, henti.signal).then((h) => { if (!henti.signal.aborted) setHasil(h) }), 500)
    return () => { clearTimeout(j); henti.abort() }
  }, [q])
  const taip = (t: string) => { ubah(t); setCari(t) }
  return <>
    <div class="kotak cari">
      <Ikon nama="cari" />
      <input ref={medan} aria-label="Nama tempat" name="tempat" type="text" enterkeyhint="done" maxLength={160} autocomplete="off" placeholder="Cari dewan, masjid, hotel…" value={nilai} onInput={(e) => taip(e.currentTarget.value)} />
      {nilai && <button type="button" aria-label="Kosongkan tempat" onClick={() => { taip(''); medan.current?.focus() }}><Ikon nama="buang" /></button>}
    </div>
    {q.length >= 3 && <div class="cadangan" role="group" aria-label="Cadangan tempat" aria-busy={hasil === undefined}>
      {hasil?.map((t) => <button key={tulisTempat(t)} type="button" onClick={() => { pilih(tulisTempat(t)); setCari('') }}><Ikon nama="peta" /><span><b>{t.nama}</b>{t.alamat && <small>{t.alamat}</small>}</span></button>)}
      <p role="status">{hasil === undefined ? 'Mencari…' : hasil === null ? 'Tak dapat cari sekarang. Nama yang ditaip tetap boleh disimpan.' : hasil.length ? 'Tiada dalam senarai? Tekan Siap, nama yang ditaip tetap disimpan.' : 'Tak jumpa. Semak ejaan, atau tekan Siap untuk guna nama ini.'}</p>
    </div>}
    <Peta tempat={nilai} nota={nota} />
    {!!hasil?.length && q && <small class="sumber">Data tempat: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a></small>}
  </>
}
