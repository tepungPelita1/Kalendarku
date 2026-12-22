import type { RefObject } from 'preact'
import { peta } from '../lib/acara'
import { Ikon } from './Lukisan'

export const Peta = ({ tempat, nota, ringkas }: { tempat: string; nota: string; ringkas?: boolean }) => { const ke = peta(tempat, nota); return ke ? <a class={ringkas ? 'peta-ringkas' : 'kedua peta'} href={ke} target="_blank" rel="noopener noreferrer" aria-label="Buka di Google Maps">{ringkas ? 'Peta' : <><Ikon nama="peta" />Buka di Google Maps</>}</a> : null }

/** Nama tempat, dengan butang untuk menyemak lokasinya di Google Maps sebelum disimpan. */
export const MedanTempat = ({ nilai, nota, medan, ubah }: { nilai: string; nota: string; medan: RefObject<HTMLInputElement | null>; ubah(t: string): void }) => <>
  <div class="kotak">
    <input ref={medan} aria-label="Nama tempat" name="tempat" type="text" enterkeyhint="done" maxLength={160} autocomplete="off" placeholder="Contoh: Dewan Seri, Muar" value={nilai} onInput={(e) => ubah(e.currentTarget.value)} />
    {nilai && <button type="button" aria-label="Kosongkan tempat" onClick={() => { ubah(''); medan.current?.focus() }}><Ikon nama="buang" /></button>}
  </div>
  <Peta tempat={nilai} nota={nota} />
</>
