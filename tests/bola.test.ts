import { beforeEach, describe, expect, it, vi } from 'vitest'
import asal from '../src/data/bola.json'
import { ambilBola, bacaBola, muatBola, PASUKAN, type Bola } from '../src/lib/bola'
import { gabung, type DataTahun } from '../src/lib/cuti'
import { butirHari, senaraiBulan, type Sumber } from '../src/lib/kandungan'
import { ASAL } from '../src/lib/simpanan'
import d27 from '../src/data/cuti-2027.json'

const b = (x: Partial<Bola> = {}): Bola => ({ tarikh: '2027-01-09', masa: '21:00', lawan: 'Kelantan Red Warrior', piala: 'Liga Super', rumah: false, tempat: 'Kota Bharu', ...x })
const x = (bola: Bola[], hidup = true): Sumber => ({ data: gabung([d27 as DataTahun]), acara: [], tetapan: { ...ASAL, bola: hidup }, bola })
const pasukan = PASUKAN.nama
const isi = new Map<string, string>()
beforeEach(() => { isi.clear(); vi.stubGlobal('localStorage', { getItem: (k: string) => isi.get(k) ?? null, setItem: (k: string, v: string) => { isi.set(k, v) } }) })

describe('jadual bola', () => {
  it('semua perlawanan dalam app sah', () => expect(bacaBola(asal)!.perlawanan).toHaveLength(asal.perlawanan.length))
  it('menolak yang bukan jadual, dan membuang perlawanan yang rosak', () => {
    for (const s of [null, 'x', {}, { pasukan, disemak: 'x', perlawanan: [b()] }, { pasukan, disemak: '2027-01-01T00:00:00Z', perlawanan: [] }]) expect(bacaBola(s)).toBeNull()
    expect(bacaBola({ pasukan, disemak: '2027-01-01T00:00:00Z', perlawanan: [b(), b({ tarikh: '2027-02-30' }), b({ masa: '9pm' }), b({ lawan: '' }), null] })!.perlawanan).toEqual([b()])
  })
  it('jadual server yang lebih baru disimpan untuk offline', async () => {
    const baru = { pasukan, disemak: '2099-01-01T00:00:00Z', perlawanan: [b()] }
    vi.stubGlobal('fetch', async () => ({ json: async () => baru }))
    expect(await ambilBola(muatBola())).toEqual(baru)
    expect(muatBola()).toEqual(baru)
  })
  it('kekal dengan yang ada kalau server gagal, lama atau bukan JSON', async () => {
    const ada = muatBola()
    for (const f of [async () => { throw new Error('offline') }, async () => ({ json: async () => ({ pasukan, disemak: '2020-01-01T00:00:00Z', perlawanan: [b()] }) }), async () => ({ json: async () => JSON.parse('<!doctype html>') })]) {
      vi.stubGlobal('fetch', f)
      expect(await ambilBola(ada)).toBe(ada)
    }
    expect(isi.size).toBe(0)
  })
})

describe('tetapan pasukan', () => {
  it('jadual pasukan sebelum ini ditolak, sama ada dari server atau simpanan phone', async () => {
    const lama = { pasukan: pasukan + ' lama', disemak: '2099-01-01T00:00:00Z', perlawanan: [b()] }
    isi.set('kalendarku.bola', JSON.stringify(lama))
    vi.stubGlobal('fetch', async () => ({ json: async () => lama }))
    expect(muatBola().pasukan).toBe(pasukan)
    expect((await ambilBola(muatBola())).pasukan).toBe(pasukan)
  })
  it('jadual dalam app milik pasukan ini, dan ia bukan lawannya sendiri', () => {
    expect(asal.pasukan).toBe(pasukan)
    for (const p of asal.perlawanan) expect(PASUKAN.cari.some((c) => p.lawan.toUpperCase().includes(c))).toBe(false)
  })
  it('tulisan putih terbaca atas warna pasukan', () => {
    const [r, g, bi] = [1, 3, 5].map((i) => parseInt(PASUKAN.warna.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    expect(1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * bi + 0.05)).toBeGreaterThanOrEqual(4.5)
  })
})

describe('perlawanan dalam kalendar', () => {
  it('keluar dalam butiran hari dan senarai bulan', () => {
    expect(butirHari('2027-01-09', x([b()]))).toMatchObject([{ jenis: 'bola', nama: PASUKAN.nama + ' vs Kelantan Red Warrior', nota: '9 malam, Liga Super' }])
    expect(senaraiBulan('2027-01', x([b()])).filter((s) => s.jenis === 'bola')).toMatchObject([{ hari: '2027-01-09', teks: '9', nota: 'Sabtu, 9 malam, Liga Super' }])
  })
  it('menyebut masa yang belum disahkan', () => expect(butirHari('2027-01-09', x([b({ masa: '' })]))[0].nota).toBe('masa belum disahkan, Liga Super'))
  it('hilang bila suisnya ditutup', () => {
    expect(butirHari('2027-01-09', x([b()], false))).toEqual([])
    expect(senaraiBulan('2027-01', x([b()], false)).some((s) => s.jenis === 'bola')).toBe(false)
  })
})
