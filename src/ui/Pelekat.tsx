import { useId } from 'preact/hooks'
import type { Pelekat as Jenis } from '../lib/pelekat'

/** a = bentuk berwarna, b = garisan putih di atasnya. */
const LUKIS: Record<Jenis, { a: string; b?: string }> = {
  beg: { a: 'M4 8.500h16a1.900 1.900 0 0 1 1.900 1.900v8.300a1.900 1.900 0 0 1-1.900 1.900H4a1.900 1.900 0 0 1-1.900-1.900v-8.300A1.900 1.900 0 0 1 4 8.500zM7.600 9V5A2 2 0 0 1 9.600 3h4.800a2 2 0 0 1 2 2v4h-2.400V5.400h-4V9z', b: 'M7.200 11.500v6M16.800 11.500v6' },
  kek: { a: 'M3 20.800v-8a2.300 2.300 0 0 1 2.300-2.300h13.400a2.300 2.300 0 0 1 2.300 2.300v8zM10.800 11V6.600h2.400V11zM12 .8q3 3 0 5.200q-3-2.200 0-5.200z', b: 'M3.500 15q2.100 2.400 4.250 0t4.250 0 4.250 0 4.250 0' },
  hadiah: { a: 'M2.800 7.800h18.400v5H2.800zM4.200 12h15.600v9H4.200zM12 8.200C4.800 8.500 4.800 1.600 8.800 2.600 11 3.200 12 8 12 8s1-4.800 3.200-5.400c4-1 4 5.900-3.200 5.600z', b: 'M12 9v11.500M4 12.800h16' },
  makan: { a: 'M2.200 11h19.600c0 4.800-2.700 7.800-5.800 9v1.500H8V20C4.900 18.800 2.200 15.800 2.200 11zM7.300 8.800q-1.600-2 0-3.700t0-3.300h2.200q1.500 1.700 0 3.300t0 3.700zM13.800 8.800q-1.600-2 0-3.700t0-3.300H16q1.500 1.700 0 3.300t0 3.700z', b: 'M6 14.300q1 2 3 3' },
  hati: { a: 'M12 21.300C4 15.200 1.800 11.800 1.800 8.300A5.500 5.500 0 0 1 12 5.700a5.500 5.500 0 0 1 10.200 2.600c0 3.500-2.200 6.900-10.200 13z', b: 'M12 8.800v6.400M8.800 12h6.400' },
  buku: { a: 'M12 5.800C9 3.600 5.300 3.400 1.900 4v15c3.400-.6 7.100-.4 10.100 1.900 3-2.300 6.700-2.500 10.100-1.900V4C18.700 3.400 15 3.600 12 5.800z', b: 'M12 6.500v13M5.200 8.300q2-.1 3.600.6M18.800 8.300q-2-.1-3.600.6' },
  duit: { a: 'M3.500 5.500h17A1.700 1.700 0 0 1 22.200 7.200v9.800a1.700 1.700 0 0 1-1.700 1.700h-17A1.700 1.700 0 0 1 1.800 17V7.200A1.700 1.700 0 0 1 3.500 5.500z', b: 'M14.700 12.100a2.700 2.700 0 1 1-5.400 0a2.700 2.700 0 1 1 5.400 0M5.300 12.100h.1M18.600 12.100h.1' },
  masjid: { a: 'M12 1.200c.6 2.700 7.300 4.300 7.300 9.300H21V21H3V10.500h1.700C4.700 5.500 11.400 3.900 12 1.200z', b: 'M9.600 20.500v-4.200a2.400 2.400 0 0 1 4.800 0v4.200M5.500 11.200h13' },
  piala: { a: 'M6.300 2.800h11.400v2H21c0 4.500-1.400 6.900-4.200 7.200-.8 1.600-1.900 2.500-3.300 2.800v2.700h3.200V21H7.300v-3.500h3.200v-2.700C9.100 14.500 8 13.600 7.200 12 4.400 11.700 3 9.300 3 4.800h3.300z', b: 'M9.700 6v3.300' },
  rumah: { a: 'M12 2.200 22.200 11.500h-2.500V21H4.300v-9.500H1.800z', b: 'M12 20.500v-5.300' },
  kereta: { a: 'M6 4.500h12a1.500 1.500 0 0 1 1.400 1L21.300 10.600a2 2 0 0 1 .9 1.700V18h-1.700v2.700h-3.600V18H7.100v2.700H3.500V18H1.800v-5.700a2 2 0 0 1 .9-1.700L4.600 5.500a1.500 1.500 0 0 1 1.400-1z', b: 'M5.700 10.300h12.600M6 14.200h1.600M16.400 14.200H18' },
  bintang: { a: 'M12 1.800l3.100 6.500 7.100.9-5.200 4.900 1.300 7.100L12 17.700l-6.300 3.500L7 14.100 1.800 9.200l7.100-.9z' },
}

/** Pelekat dengan tepi putih macam digunting. Kalau beberapa orang ikut, warnanya dibahagi sama rata. */
export const Pelekat = ({ jenis, warna, kelas = '' }: { jenis: Jenis; warna: string[]; kelas?: string }) => {
  const id = 'w' + useId(), { a, b } = LUKIS[jenis], n = warna.length
  return (
    <svg class={'pelekat ' + kelas} viewBox="0 0 24 24" aria-hidden="true">
      {n > 1 && <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="3" y1="7" x2="21" y2="17">{warna.flatMap((w, i) => [<stop offset={i / n} stop-color={w} />, <stop offset={(i + 1) / n} stop-color={w} />])}</linearGradient>}
      <path class="tepi-putih" d={a} /><path d={a} fill={n > 1 ? `url(#${id})` : warna[0]} />{b && <path class="garis-putih" d={b} />}
    </svg>
  )
}

/** Satu tali berpintal: setiap warna ialah satu urat. Seorang sahaja bermakna warnanya sendiri dengan urat cerah. */
const Urat = ({ d, warna, panjang }: { d: string; warna: string[]; panjang: number }) => {
  const u = warna.length > 1 ? warna : [warna[0], `color-mix(in srgb, ${warna[0]} 45%, #fff)`], n = u.length, l = panjang / (n * Math.round(panjang / (n * 5)))
  return <><path class="tepi-putih" d={d} />{u.map((w, i) => <path key={i} d={d} pathLength={panjang} stroke={w} stroke-dasharray={`${l} ${l * (n - 1)}`} stroke-dashoffset={-i * l} />)}</>
}

/** Potongan tali dalam satu petak. Hujungnya bertemu tepat dengan petak di bawah, dan hari terakhir diikat reben. */
export const Tali = ({ warna, atas, bawah, kiri }: { warna: string[]; atas: boolean; bawah: boolean; kiri: boolean }) => (
  <svg class={'tali' + (kiri ? ' kiri' : '')} viewBox="0 0 12 62" aria-hidden="true">
    {bawah ? <Urat warna={warna} panjang={atas ? 60 : 50} d={atas ? 'M6 0C10 15 10 16 6 31S2 47 6 62' : 'M6 12C9 20 9 22 6 31S2 47 6 62'} /> : <>
      <Urat warna={warna} panjang={30} d="M6 0C10 15 10 16 6 29" />
      <g class="reben">{['tepi-putih', ''].map((k) => <path key={k} class={k} stroke={k ? undefined : warna[0]} d="M6 30C-1 21-5 33 6 30ZM6 30L1.500 39" />)}{['tepi-putih', ''].map((k) => <path key={k} class={k} stroke={k ? undefined : warna[warna.length - 1]} d="M6 30C13 21 17 33 6 30ZM6 30L10.500 39" />)}</g>
    </>}
  </svg>
)
/** Tali mendatar antara tarikh mula dan tamat. */
export const TaliDatar = ({ warna }: { warna: string[] }) => (
  <svg class="tali-datar" viewBox="0 0 248 12" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><Urat warna={warna} panjang={240} d="M0 6C15 10 16 10 31 6S47 2 62 6S78 10 93 6S109 2 124 6S140 10 155 6S171 2 186 6S202 10 217 6S233 2 248 6" /></svg>
)
