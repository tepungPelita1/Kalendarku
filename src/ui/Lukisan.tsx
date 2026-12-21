import { BENTUK } from './bentuk'

/** Potongan kertas kuning di belakang tajuk. */
export const Bentuk = ({ bulan }: { bulan: number }) => {
  const b = BENTUK[bulan - 1]
  return <svg class="bentuk" viewBox="0 0 80 60" aria-hidden="true"><path class={b.garis && 'garis'} d={b.d} /></svg>
}

const IKON = {
  kiri: 'M16.5 4.5 7.5 13.3l9.3 8.2',
  kanan: 'M9.5 4.5l9 8.8-9.3 8.2',
  tambah: 'M13 4v18M4 13h18',
  bulan: 'M3.5 5.5 22.6 5l.4 17.5-19.8.5zM3.8 10.7l18.8-.4M8.5 2.5v5M17.7 2.3v5',
  tahun: 'M3.5 3.8l7-.3.2 7-7.2.2zM15.7 3.5l7 .2-.2 7-6.8-.2zM3.3 15.7l7.3-.2-.1 7.2-7 .1zM15.6 15.5l7.2.2-.2 7-7-.1z',
  peta: 'M13 23.5C8.6 18.4 5.8 14.6 5.8 10.6a7.2 7.2 0 0 1 14.4-.2C20.3 14.5 17.5 18.3 13 23.5zM15.6 10.5a2.6 2.6 0 1 1-5.2 0a2.6 2.6 0 1 1 5.2 0',
  imbas: 'M3.5 9V4.2l5-.2M17.5 4l5 .2V9M22.5 17v4.8l-5 .2M8.5 22l-5-.2V17M3.5 13.2l19-.3',
  tetapan: 'M3 7.5h8M18 7.3h5M3 18.4h4M14.5 18.6h8.5M17.7 7.4a3.2 3.2 0 1 1-6.4 0a3.2 3.2 0 1 1 6.4 0M13.7 18.5a3.2 3.2 0 1 1-6.4 0a3.2 3.2 0 1 1 6.4 0',
}
export const Ikon = ({ nama }: { nama: keyof typeof IKON }) => <svg class="ikon" viewBox="0 0 26 26" aria-hidden="true"><path d={IKON[nama]} /></svg>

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
