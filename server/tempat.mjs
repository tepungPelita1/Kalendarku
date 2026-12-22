// Cadangan nama tempat di Malaysia semasa orang menaip, supaya ejaan yang salah masih jumpa tempat yang betul.
// Data OpenStreetMap melalui Photon. Carian dibuat dari server, jadi alamat IP phone tak sampai ke sana.
const ALAMAT = 'https://photon.komoot.io/api/', MASA = 6000, HAD = 6
const KOTAK = '99.5,0.8,119.5,7.6' // Semenanjung, Sabah dan Sarawak
const BUANG = new Set(['bus_stop', 'platform', 'stop_position', 'parking', 'parking_entrance', 'construction', 'service', 'ferry_terminal'])

const teks = (x) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, 80) : '')

/** Hasil Photon menjadi nama dan alamat pendek, tanpa hentian bas dan tanpa yang berulang. */
export function kemas(isi) {
  const ada = new Set(), hasil = []
  for (const { properties: p } of Array.isArray(isi?.features) ? isi.features : []) {
    if (!p || p.countrycode !== 'MY' || BUANG.has(p.osm_value)) continue
    const nama = teks(p.name)
    if (!nama) continue
    const alamat = [p.street, p.district, p.city, p.state].map(teks).filter((x, i, s) => x && x !== nama && s.indexOf(x) === i).join(', ')
    const kunci = `${nama}|${alamat}`.toLowerCase()
    if (ada.has(kunci)) continue
    ada.add(kunci)
    if (hasil.push({ nama, alamat }) === HAD) break
  }
  return hasil
}

const simpan = new Map() // carian yang sama tak dihantar dua kali
export async function cari(carian, ambil = fetch) {
  const q = teks(carian), k = q.toLowerCase()
  if (q.length < 3) return []
  if (simpan.has(k)) return simpan.get(k)
  const r = await ambil(`${ALAMAT}?${new URLSearchParams({ q, limit: '20', bbox: KOTAK })}`, { headers: { 'user-agent': 'calendar-app', accept: 'application/json' }, signal: AbortSignal.timeout(MASA), redirect: 'error' })
  if (!r.ok) throw new Error(String(r.status))
  const hasil = kemas(await r.json())
  if (simpan.size >= 500) simpan.delete(simpan.keys().next().value)
  simpan.set(k, hasil)
  return hasil
}
