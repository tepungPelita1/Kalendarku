import { useEffect, useState } from 'preact/hooks'

const TEPI = 4 // jalur putih yang diperlukan oleh pembaca QR
/** QR dilukis dalam phone ini, jadi isinya tak dihantar ke mana-mana. Tiga penjuru ikut warna orang yang menjemput. */
export function QR({ isi, nama, warna }: { isi: string; nama: string; warna: string }) {
  const [x, setX] = useState<{ d: string; n: number } | null>(null)
  useEffect(() => {
    let hidup = true
    void import('qrcode').then((m) => {
      const { size, data } = (m.default ?? m).create(isi, { errorCorrectionLevel: 'M' }).modules
      const penjuru = (i: number, j: number) => (j < 7 && (i < 7 || i >= size - 7)) || (i < 7 && j >= size - 7)
      let d = ''
      for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) if (data[j * size + i] && !penjuru(i, j)) d += `M${i + TEPI} ${j + TEPI}h1v1h-1z`
      if (hidup) setX({ d, n: size + TEPI * 2 })
    }).catch(() => {}) // kod di bawahnya masih boleh digunakan
    return () => { hidup = false }
  }, [isi])
  const n = x?.n ?? 1
  return (
    <svg class="qr" role="img" aria-label={nama} viewBox={`0 0 ${n} ${n}`}>
      {x && <>
        <path d={x.d} shape-rendering="crispEdges" />
        {[[TEPI, TEPI], [n - TEPI - 7, TEPI], [TEPI, n - TEPI - 7]].map(([i, j]) => <g key={i + ' ' + j} style={{ fill: warna, stroke: warna }}><rect x={i + .5} y={j + .5} width="6" height="6" rx="1.6" style={{ fill: 'none' }} /><rect x={i + 2} y={j + 2} width="3" height="3" rx=".8" style={{ stroke: 'none' }} /></g>)}
      </>}
    </svg>
  )
}
