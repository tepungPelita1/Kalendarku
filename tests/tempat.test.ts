import { expect, test, vi } from 'vitest'
import { cari, kemas } from '../server/tempat.mjs'

const f = (p: object) => ({ properties: { countrycode: 'MY', ...p } })
const contoh = { features: [
  f({ name: 'Dewan Sivik', city: 'Petaling Jaya', state: 'Selangor', osm_value: 'community_centre' }),
  f({ name: 'Dewan Sivik', street: 'Jalan A', city: 'Petaling Jaya', osm_value: 'bus_stop' }),
  f({ name: 'Dewan Sivik', city: 'Petaling Jaya', state: 'Selangor', osm_value: 'building' }),
  f({ name: 'Merlion', countrycode: 'SG' }),
  f({ street: 'Tanpa nama' }),
  f({ name: 'Putrajaya', city: 'Putrajaya', state: 'Putrajaya' }),
] }

test('nama dan alamat sahaja: tanpa hentian bas, luar Malaysia atau yang berulang', () => {
  expect(kemas(contoh)).toEqual([{ nama: 'Dewan Sivik', alamat: 'Petaling Jaya, Selangor' }, { nama: 'Putrajaya', alamat: '' }])
  for (const x of [null, {}, { features: 'x' }, { features: [{}] }]) expect(kemas(x)).toEqual([])
})

test('carian pendek tak dihantar, dan carian yang sama dihantar sekali', async () => {
  const ambil = vi.fn(async (_: Parameters<typeof fetch>[0]) => new Response(JSON.stringify(contoh)))
  expect(await cari(' de ', ambil)).toEqual([])
  expect(ambil).not.toHaveBeenCalled()
  expect(await cari('Dewan & Sivik', ambil)).toHaveLength(2)
  await cari('dewan  & sivik', ambil)
  expect(ambil).toHaveBeenCalledTimes(1)
  expect(new URL(String(ambil.mock.calls[0][0])).searchParams.get('q')).toBe('Dewan & Sivik')
})

test('ralat tak disimpan', async () => {
  await expect(cari('hospital', async () => new Response('', { status: 429 }))).rejects.toThrow('429')
  expect(await cari('hospital', async () => new Response(JSON.stringify(contoh)))).toHaveLength(2)
})
