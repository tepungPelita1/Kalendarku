import { expect, test } from 'vitest'
import type { Acara } from '../src/lib/acara'
import { beza, gabungAcara } from '../src/lib/keluarga'

const A = (id: string, lain: Partial<Acara> = {}): Acara => ({ id, nama: 'X', mula: '2027-01-02', tamat: '2027-01-02', masa: '', tempat: '', nota: '', ulang: '', warna: '#0b8a45', ...lain })

test('hanya acara kongsi yang berubah dihantar', () => {
  const lama = [A('peribadi'), A('sama', { kongsi: true }), A('ubah', { kongsi: true }), A('padam', { kongsi: true }), A('mula-kongsi')]
  const baru = [A('peribadi', { nama: 'Y' }), lama[1], A('ubah', { kongsi: true, nama: 'Y' }), A('mula-kongsi', { kongsi: true }), A('baru', { kongsi: true }), A('baru-peribadi')]
  expect(beza(lama, baru).sort()).toEqual(['baru', 'mula-kongsi', 'padam', 'ubah'])
})

test('perubahan server digabung tanpa menimpa yang belum dihantar', () => {
  const sini = [A('peribadi'), A('tunggu', { kongsi: true, nama: 'Baru di sini' }), A('lama', { kongsi: true }), A('buang', { kongsi: true })]
  const h = gabungAcara(sini, [
    { id: 'peribadi', acara: null, oleh: 'Mak' }, { id: 'tunggu', acara: A('tunggu', { nama: 'Dari server' }), oleh: 'Mak' }, { id: 'lama', acara: A('lama', { nama: 'Dari server' }), oleh: 'Mak' },
    { id: 'buang', acara: null, oleh: 'Mak' }, { id: 'rosak', acara: A('rosak', { mula: '2027-02-30' }), oleh: 'Mak' }, { id: 'baru', acara: A('baru'), oleh: 'Mak' },
  ], new Set(['tunggu']))
  expect(h.map((a) => [a.id, a.nama, a.kongsi, a.oleh])).toEqual([['peribadi', 'X', undefined, undefined], ['tunggu', 'Baru di sini', true, undefined], ['lama', 'Dari server', true, 'Mak'], ['baru', 'X', true, 'Mak']])
})
