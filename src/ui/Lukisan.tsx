import type { ComponentChildren } from 'preact'
import { warnaAhli } from '../lib/ahli'
import type { Ahli } from '../lib/simpanan'
import { BULAN, HARI, haribulan, hariKe, hujungMinggu, type Tarikh } from '../lib/tarikh'
import { BENTUK } from './bentuk'

/** Potongan kertas kuning di belakang nama bulan. */
export const Bentuk = ({ bulan }: { bulan: number }) => {
  const b = BENTUK[bulan - 1]
  return <svg class="bentuk" viewBox="0 0 80 60" aria-hidden="true"><path class={b.garis && 'garis'} d={b.d} /></svg>
}

/** Gambar potongan kertas setiap bulan, Januari hingga Disember. */
const GAMBAR = ['jan', 'feb', 'mac', 'apr', 'mei', 'jun', 'jul', 'ogo', 'sep', 'okt', 'nov', 'dis']
export const gambarBulan = (m: number) => `/art/${GAMBAR[m - 1]}.png`

const IKON = {
  kiri: 'M16.5 4.5 7.5 13.3l9.3 8.2',
  kanan: 'M9.5 4.5l9 8.8-9.3 8.2',
  tambah: 'M13 4v18M4 13h18',
  bulan: 'M3.5 5.5 22.6 5l.4 17.5-19.8.5zM3.8 10.7l18.8-.4M8.5 2.5v5M17.7 2.3v5',
  tahun: 'M3.5 3.8l7-.3.2 7-7.2.2zM15.7 3.5l7 .2-.2 7-6.8-.2zM3.3 15.7l7.3-.2-.1 7.2-7 .1zM15.6 15.5l7.2.2-.2 7-7-.1z',
  tampal: 'M9.200 5.200H5.300L5 22.700l15.800.2.3-17.600h-3.900M9.300 3.200l7.700-.2.1 4.600-7.900.1zM9 13h8M9.100 17.500l5.500-.1',
  peta: 'M13 23.5C8.6 18.4 5.8 14.6 5.8 10.6a7.2 7.2 0 0 1 14.4-.2C20.3 14.5 17.5 18.3 13 23.5zM15.6 10.5a2.6 2.6 0 1 1-5.2 0a2.6 2.6 0 1 1 5.2 0',
  imbas: 'M3.5 9V4.2l5-.2M17.5 4l5 .2V9M22.5 17v4.8l-5 .2M8.5 22l-5-.2V17M3.5 13.2l19-.3',
  tetapan: 'M3 7.5h8M18 7.3h5M3 18.4h4M14.5 18.6h8.5M17.7 7.4a3.2 3.2 0 1 1-6.4 0a3.2 3.2 0 1 1 6.4 0M13.7 18.5a3.2 3.2 0 1 1-6.4 0a3.2 3.2 0 1 1 6.4 0',
  jam: 'M22.500 13a9.500 9.500 0 1 1-19 0a9.500 9.500 0 1 1 19 0M13 7.300V13l4 2.600',
  rujukan: 'M21.500 12.200l-8.700 8.700a5.300 5.300 0 0 1-7.500-7.500l9.200-9.200a3.500 3.500 0 0 1 5 5l-9.200 9.200a1.800 1.800 0 0 1-2.500-2.500l8-8',
  tolak: 'M5 13h16',
  cari: 'M18.500 11.500a7 7 0 1 1-14 0a7 7 0 1 1 14 0M16.700 16.500l5.300 5.300',
  buang: 'M6.500 6.500l13 13M19.500 6.500l-13 13',
  siap: 'M5 13.500l5.500 5.500L21.500 7',
  pena: 'M4.500 21.500l1.200-5L17 5.200a2.300 2.300 0 0 1 3.300 0l.6.6a2.300 2.300 0 0 1 0 3.300L9.500 20.300z',
  tong: 'M4.500 7h17M10 7V4.200h6V7M6.800 7l1 15h10.400l1-15M11 11.500v6M15 11.500v6',
}
export type NamaIkon = keyof typeof IKON
export const Ikon = ({ nama }: { nama: NamaIkon }) => <svg class="ikon" viewBox="0 0 26 26" aria-hidden="true"><path d={IKON[nama]} /></svg>

/** Sehelai kalendar koyak: nama hari di jalur atas, tarikh besar di tengah. Jalur merah pada hujung minggu dan cuti. */
export const Lembar = ({ d, merah, bawah }: { d: Tarikh; merah?: boolean; bawah?: ComponentChildren }) => (
  <span class={'lembar' + (merah || hujungMinggu(d) ? ' merah' : '')}><span class="kepala-lembar">{HARI[hariKe(d)]}</span><b key={d}>{haribulan(d)}</b><span class="kaki-lembar">{bawah ?? BULAN[+d.slice(5, 7) - 1]}</span></span>
)

/** Bulan sabit untuk Ramadan, ketupat untuk Syawal. */
export const Hiasan = ({ jenis }: { jenis: 'ramadan' | 'syawal' }) => (
  <svg class="hiasan" viewBox="0 0 48 48" aria-hidden="true">
    {jenis === 'ramadan' ? <>
      <path fill="#ffd21f" d="M30.5 7.2C18.6 4.4 6.8 12.6 6.6 24.8 6.4 37.4 18.8 45 30 41.2c2.6-.9 4.700-2.300 6.300-4.200C24.700 38.600 17.300 31.800 17.600 23.200c.2-7.200 5.400-13.300 12.900-16z" />
      <path fill="#0a7d42" d="M35.200 14.200l2.300 5.100 5.500.7-4.100 3.800 1.100 5.500-4.800-2.800-4.900 2.700 1.200-5.500-4-3.900 5.500-.6z" />
    </> : <>
      <path fill="none" stroke="#1d7a3f" stroke-width="2.400" stroke-linecap="round" d="M24 9.500C23.600 6.500 25.200 4.200 27.800 3M20.500 37.500C19.800 41 17.500 43.500 14.800 45M27.500 37.500C28.200 41 30.500 43.500 33.200 45" />
      <path fill="#3fa55c" d="M24.200 8.500 40.300 23.800 23.900 39.600 7.800 24.200z" />
      <path fill="#ffe066" d="M24.200 8.500l5.350 5.100-5.400 5.200-5.350-5.100zM34.900 18.700l5.400 5.100-5.450 5.300-5.400-5.200zM24.100 18.900l5.350 5.100-5.450 5.300-5.400-5.200zM13.300 18.900l5.350 5.200-5.450 5.300-5.400-5.200zM23.950 29.300l5.400 5.100-5.450 5.200-5.400-5.200z" />
    </>}
  </svg>
)

/** Nama orang yang ikut serta, setiap satu dalam warnanya sendiri. */
export const Orang = ({ siapa, ahli }: { siapa?: string[]; ahli?: Ahli[] }) => siapa?.length ? <span class="orang">{siapa.map((n) => <span key={n} style={{ background: warnaAhli(n, ahli) }}>{n}</span>)}</span> : null
/** Penapis yang menjadikan angka tahun macam krayon. Dirujuk oleh .krayon dalam gaya.css. */
export const Krayon = () => (
  <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
    <filter id="krayon" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves={2} seed={4} result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale={2.6} result="d" />
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5 4" result="g" />
      <feComposite in="d" in2="g" operator="in" />
    </filter>
  </svg>
)
