import { expect, test } from 'vitest'
import type { Acara } from '../src/lib/acara'
import { beza, gabungAcara } from '../src/lib/keluarga'

const A = (id: string, lain: Partial<Acara> = {}): Acara => ({ id, nama: 'X', mula: '2027-01-02', tamat: '2027-01-02', masa: '', tempat: '', nota: '', ulang: '', warna: '#0b8a45', ...lain })

test('hanya acara kongsi yang berubah dihantar', () => {
  const lama = [A('peribadi'), A('sama', { kal: 3 }), A('ubah', { kal: 3 }), A('padam', { kal: 3 }), A('mula-kongsi')]
  const baru = [A('peribadi', { nama: 'Y' }), lama[1], A('ubah', { kal: 3, nama: 'Y' }), A('mula-kongsi', { kal: 3 }), A('baru', { kal: 3 }), A('baru-peribadi')]
  expect(beza(lama, baru).map((b) => b.kal + b.id).sort()).toEqual(['3baru', '3mula-kongsi', '3padam', '3ubah'])
})

test('perubahan server digabung tanpa menimpa yang belum dihantar', () => {
  const sini = [A('peribadi'), A('tunggu', { kal: 3, nama: 'Baru di sini' }), A('lama', { kal: 3 }), A('buang', { kal: 3 })]
  const h = gabungAcara(sini, [
    { id: 'peribadi', acara: null, oleh: 'Mak' }, { id: 'tunggu', acara: A('tunggu', { nama: 'Dari server' }), oleh: 'Mak' }, { id: 'lama', acara: A('lama', { nama: 'Dari server' }), oleh: 'Mak' },
    { id: 'buang', acara: null, oleh: 'Mak' }, { id: 'rosak', acara: A('rosak', { mula: '2027-02-30' }), oleh: 'Mak' }, { id: 'baru', acara: A('baru'), oleh: 'Mak' },
  ], new Set(['tunggu']), 3)
  expect(h.map((a) => [a.id, a.nama, a.kal, a.oleh])).toEqual([['peribadi', 'X', undefined, undefined], ['tunggu', 'Baru di sini', 3, undefined], ['lama', 'Dari server', 3, 'Mak'], ['baru', 'X', 3, 'Mak']])
})
