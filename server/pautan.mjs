// Buka link dari QR kad dan pulangkan teksnya sahaja. Sesiapa boleh memanggil ini, jadi alamat dalaman mesti ditolak.
import { lookup } from 'node:dns'
import http from 'node:http'
import https from 'node:https'
import { BlockList, isIP } from 'node:net'

const HAD = 1.5e6, MASA = 8000, LOMPAT = 5
const dalaman = new BlockList()
for (const [a, n] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 3]]) dalaman.addSubnet(a, n)
const awam6 = new BlockList()
awam6.addSubnet('2000::', 3, 'ipv6')
// Dalam 2000::/3 tetapi membawa alamat IPv4 di dalamnya, atau untuk dokumentasi
for (const [a, n] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]]) dalaman.addSubnet(a, n, 'ipv6')

export const awam = (ip) => (isIP(ip) === 4 ? !dalaman.check(ip) : isIP(ip) === 6 ? awam6.check(ip, 'ipv6') && !dalaman.check(ip, 'ipv6') : false)

export class Ralat extends Error {}

/** Semakan IP dibuat semasa sambungan, supaya nama domain tak boleh menukar alamat selepas disemak. */
const cari = (benar) => (nama, pilihan, siap) => lookup(nama, { ...pilihan, all: true }, (e, semua) => {
  if (e) return siap(e)
  if (!semua.length || !semua.every((x) => benar(x.address))) return siap(new Ralat('alamat'))
  pilihan.all ? siap(null, semua) : siap(null, semua[0].address, semua[0].family)
})

const satu = (u, benar, isyarat) => new Promise((ya, tidak) => {
  const q = (u.protocol === 'https:' ? https : http).get(u, {
    lookup: cari(benar), signal: isyarat, agent: false,
    headers: { 'user-agent': 'Mozilla/5.0 (compatible; pembaca-pautan)', accept: 'text/html', 'accept-language': 'ms,en;q=0.8', 'accept-encoding': 'identity' },
  }, (r) => {
    if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) { r.destroy(); return ya({ ke: r.headers.location }) }
    if (r.statusCode !== 200 || !/^text\/(html|plain)/i.test(r.headers['content-type'] ?? '')) { r.destroy(); return ya({ html: '' }) }
    const b = []; let n = 0
    const tamat = () => ya({ html: Buffer.concat(b).toString('utf8') })
    r.on('data', (c) => { b.push(c); n += c.length; if (n > HAD) { tamat(); r.destroy() } }).on('end', tamat).on('error', tidak)
  })
  q.on('error', tidak)
})

export async function buka(alamat, { benar = awam, port = ['', '80', '443'] } = {}) {
  const isyarat = AbortSignal.timeout(MASA)
  let u
  try { u = new URL(alamat) } catch { throw new Ralat('alamat') }
  for (let i = 0; i <= LOMPAT; i++) {
    const nama = u.hostname.replace(/^\[|\]$/g, '')
    if (!/^https?:$/.test(u.protocol) || !port.includes(u.port) || u.username || u.password || (isIP(nama) && !benar(nama))) throw new Ralat('alamat')
    const r = await satu(u, benar, isyarat)
    if (r.ke === undefined) return { akhir: u.href, ...ringkas(r.html) }
    try { u = new URL(r.ke, u) } catch { throw new Ralat('alamat') }
  }
  throw new Ralat('lompat')
}

const HURUF = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '–', rsquo: "'", lsquo: "'" }
const nyah = (s) => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (a, k) => {
  if (k[0] !== '#') return HURUF[k.toLowerCase()] ?? a
  const n = /^#x/i.test(k) ? parseInt(k.slice(2), 16) : +k.slice(1)
  return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ''
})
// Laman orang lain boleh sengaja dirosakkan. Setiap langkah di bawah membaca HTML sekali jalan sahaja,
// kerana regex yang mencari penutup tag bermula semula pada setiap tag dan menjadi sangat lambat bila penutupnya tiada.
/** Ganti setiap tag yang bermula dengan `buka` sehingga `>` yang pertama. */
const gantiTag = (html, buka, ganti) => {
  let h = '', i = 0
  for (let m; (m = buka.exec(html)); ) {
    const z = html.indexOf('>', m.index)
    if (z < 0) break
    h += html.slice(i, m.index) + ganti
    i = buka.lastIndex = z + 1
  }
  buka.lastIndex = 0
  return h + html.slice(i)
}
/** Buang skrip, gaya, komen dan lain-lain bersama isinya. Yang tiada penutup dibiarkan. */
const buangBlok = (html) => {
  const buka = /<(?:(script|style|noscript|svg|head)\b|!--)/gi, tiada = new Set()
  let h = '', i = 0
  for (let m; (m = buka.exec(html)); ) {
    const nama = m[1]?.toLowerCase() ?? '--'
    if (tiada.has(nama)) continue
    const tutup = nama === '--' ? /-->/g : new RegExp(`</${nama}\\s*>`, 'gi')
    tutup.lastIndex = buka.lastIndex
    if (!tutup.exec(html)) { tiada.add(nama); continue }
    h += html.slice(i, m.index) + ' '
    i = buka.lastIndex = tutup.lastIndex
  }
  return h + html.slice(i)
}
const semuaMeta = (html) => {
  const t = [], buka = /<meta/gi
  for (let m; (m = buka.exec(html)); ) {
    const z = html.indexOf('>', m.index)
    if (z < 0) break
    if (z - m.index < 2500) t.push(html.slice(m.index, z + 1))
    buka.lastIndex = z + 1
  }
  return t
}
/** Tajuk, ringkasan dan teks yang nampak, satu baris bagi setiap blok. */
export function ringkas(html) {
  const tag = semuaMeta(html)
  const meta = (k) => { const r = new RegExp(`(?:property|name)=["']${k}["']`, 'i'), m = tag.find((t) => r.test(t))?.match(/content=(?:"([^"]*)"|'([^']*)')/i); return m ? nyah(m[1] ?? m[2] ?? '') : '' }
  const a = html.search(/<title/i), z = a < 0 ? -1 : html.indexOf('>', a)
  const tajuk = (meta('og:title') || nyah(z < 0 ? '' : html.slice(z + 1).match(/^[^<]*/)[0])).replace(/\s+/g, ' ').trim()
  const mula = html.match(/"startDate"\s*:\s*"(\d{4}-\d\d-\d\d)(?:T(\d\d:\d\d))?/)
  const badan = nyah(gantiTag(gantiTag(buangBlok(html), /<(?:br|\/?(?:p|div|h\d|li|tr|section|article|table|ul|ol))\b/gi, '\n'), /</g, ' '))
  const teks = [mula && `${mula[1]} ${mula[2] ?? ''}`, tajuk, meta('og:description') || meta('description'), badan].filter(Boolean).join('\n').split('\n').map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n')
  return { tajuk: tajuk.slice(0, 200), teks: teks.slice(0, 6000) }
}
