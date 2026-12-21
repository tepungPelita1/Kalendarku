import type { Negeri } from '../lib/cuti'

const bintang = (x: number, y: number, r: number, mata: number, dalam: number, putar = 0) =>
  'M' + Array.from({ length: mata * 2 }, (_, i) => { const a = (Math.PI * i) / mata - Math.PI / 2 + putar, j = i % 2 ? r * dalam : r; return `${(x + j * Math.cos(a)).toFixed(2)} ${(y + j * Math.sin(a)).toFixed(2)}` }).join('L') + 'z'
/** Bulan sabit: bulatan yang ditutup bulatan warna latar. */
const Sabit = ({ x, y, r, warna, latar }: { x: number; y: number; r: number; warna: string; latar: string }) => <><circle cx={x} cy={y} r={r} fill={warna} /><circle cx={x + r * 0.32} cy={y} r={r * 0.8} fill={latar} /></>
const K = (x: number, y: number, w: number, h: number, warna: string) => <rect x={x} y={y} width={w} height={h} fill={warna} />

const LUKIS: Record<Negeri, () => preact.JSX.Element> = {
  malaysia: () => <>{K(0, 0, 40, 20, '#fff')}{[0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={i} y={(i * 40) / 14} width="40" height={20 / 14} fill="#c00" />)}{K(0, 0, 20, 160 / 14, '#010066')}<Sabit x={8.6} y={5.7} r={4.5} warna="#fc0" latar="#010066" /><path d={bintang(12.8, 5.7, 3.6, 14, 0.55)} fill="#fc0" /></>,
  johor: () => <>{K(0, 0, 40, 20, '#002b7f')}{K(0, 0, 20, 13, '#ce1126')}<Sabit x={7} y={6.5} r={5} warna="#fff" latar="#ce1126" /><path d={bintang(13.2, 6.5, 4.4, 5, 0.4, 0.3)} fill="#fff" /></>,
  kedah: () => <>{K(0, 0, 40, 20, '#d8121c')}<path d="M5 3.4Q2.6 8 7.8 10.2Q13 8 10.6 3.4" fill="none" stroke="#fcd116" stroke-width="1.3" /><path d="M5.4 6.2a2.7 2.7 0 0 0 4.8 0" fill="none" stroke="#1b7a2f" stroke-width="1.3" /><path d="M5.8 2.2H9.8V5.4L7.8 7.2 5.8 5.4z" fill="#fcd116" /></>,
  kelantan: () => <>{K(0, 0, 40, 20, '#c00')}<path d="M15.2 10.4a4.9 4.9 0 0 0 9.6 0a5.2 5.2 0 0 1-9.6 0z" fill="#fff" stroke="#fff" stroke-width=".8" /><path d="M13.6 7l9 5.6M26.4 7l-9 5.6M17.8 4v8M22.2 4v8" stroke="#fff" stroke-width=".9" stroke-linecap="round" /><path d={bintang(20, 7.6, 1.7, 5, 0.4)} fill="#fff" /></>,
  melaka: () => <>{K(0, 0, 40, 10, '#c00')}{K(0, 10, 40, 10, '#fff')}{K(0, 0, 18, 10, '#002b7f')}<Sabit x={8.4} y={5} r={3.9} warna="#fcd116" latar="#002b7f" /><path d={bintang(11, 5, 2.5, 5, 0.4, 0.3)} fill="#fcd116" /></>,
  sembilan: () => <>{K(0, 0, 40, 20, '#ffd200')}<path d="M0 0H20V10z" fill="#e0261c" /><path d="M0 0 20 10H0z" fill="#000" /></>,
  pahang: () => <>{K(0, 0, 40, 10, '#fff')}{K(0, 10, 40, 10, '#000')}</>,
  pinang: () => <>{K(0, 0, 13.4, 20, '#3a75c4')}{K(13.3, 0, 13.4, 20, '#fff')}{K(26.6, 0, 13.4, 20, '#ff0')}<path d="M20 15.5V7" stroke="#8a4b32" stroke-width="1" /><path d="M20 7Q17.6 5 16.6 8.4M20 7Q22.4 5 23.4 8.4M20 7Q17.4 3.4 16.4 5.6M20 7Q22.6 3.4 23.6 5.6M20 7V3.6M15.8 15.9h8.4" fill="none" stroke="#0a7a3c" stroke-width="1.2" stroke-linecap="round" /></>,
  perak: () => <>{K(0, 0, 40, 6.7, '#fff')}{K(0, 6.66, 40, 6.7, '#fcd116')}{K(0, 13.33, 40, 6.7, '#000')}</>,
  perlis: () => <>{K(0, 0, 40, 10, '#fcd116')}{K(0, 10, 40, 10, '#002b7f')}</>,
  sabah: () => <>{K(0, 0, 40, 6.7, '#0083d7')}{K(0, 6.66, 40, 6.7, '#fff')}{K(0, 13.33, 40, 6.7, '#f8352c')}{K(0, 0, 20, 13.33, '#7ccbff')}<path d="M0 8.2 2.6 6.2 4.6 4.4 6.8 4.4 9 4.6 11.4 4.2 13 3.1 15.4 3.4 17.6 6.2 20 8.2V10H0z" fill="#002b7f" /></>,
  sarawak: () => <>{K(0, 0, 40, 20, '#fcd116')}<path d="M0 0H13.4L40 13.2V20z" fill="#000" /><path d="M0 0 40 20H27L0 6.8z" fill="#ce1126" /><path d={bintang(20, 10, 5, 9, 0.42)} fill="#fcd116" /></>,
  selangor: () => <>{K(0, 0, 40, 20, '#fcb514')}{K(0, 0, 20, 10, '#d52127')}{K(20, 10, 20, 10, '#d52127')}<Sabit x={9.4} y={5} r={3.9} warna="#fff" latar="#d52127" /><path d={bintang(12, 5, 2.4, 5, 0.4, 0.3)} fill="#fff" /></>,
  terengganu: () => <>{K(0, 0, 40, 20, '#fff')}{K(3.3, 3.3, 33.4, 13.4, '#000')}<Sabit x={18.6} y={10} r={4.8} warna="#fff" latar="#000" /><path d={bintang(22.6, 10, 3.2, 5, 0.4, 0.3)} fill="#fff" /></>,
}
/** Bendera ringkas, dilukis untuk saiz kecil. Nama negeri sudah ada dalam teks, jadi ia hiasan sahaja. */
export const Bendera = ({ negeri }: { negeri: Negeri }) => <svg class="bendera" viewBox="0 0 40 20" aria-hidden="true">{LUKIS[negeri]()}</svg>
