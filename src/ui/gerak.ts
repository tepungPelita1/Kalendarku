import { useLayoutEffect, useRef } from 'preact/hooks'

const LICIN = 'cubic-bezier(.22, 1, .36, 1)'
export const tenang = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Slide antara dua halaman. Letak ref pada elemen yang bertukar bila `kunci` bertukar (key yang sama).
 * Halaman lama sudah dibuang oleh Preact; ia dipinjam sekejap untuk meluncur keluar, kemudian dibuang semula.
 */
export function useLuncur(kunci: string | number, tatal: (e: HTMLElement) => HTMLElement = (e) => e) {
  const ref = useRef<HTMLElement>(null), dulu = useRef<{ kunci: string | number; e: HTMLElement } | null>(null), naik = useRef(0)
  // Dibaca sebelum Preact membuang halaman lama, kerana kedudukan skrol hilang selepas itu
  if (dulu.current && dulu.current.kunci !== kunci) naik.current = tatal(dulu.current.e).scrollTop
  useLayoutEffect(() => {
    const baru = ref.current!, d = dulu.current
    dulu.current = { kunci, e: baru }
    if (!d || d.kunci === kunci) return
    const lama = d.e, bekas = baru.parentElement!, t = tatal(baru), mula = parseFloat(lama.style.translate) || 0
    t.scrollTop = 0
    for (const x of bekas.querySelectorAll(':scope > .pergi')) x.remove()
    if (tenang()) return
    const arah = kunci > d.kunci ? 1 : -1, cara = { duration: 340, easing: LICIN }
    lama.classList.add('pergi')
    lama.inert = true
    if (t !== baru) lama.style.top = `${-naik.current}px`
    bekas.append(lama)
    if (t === baru) lama.scrollTop = naik.current
    const a = lama.animate([{ translate: `${mula}px` }, { translate: `${arah * -100}%` }], { ...cara, fill: 'forwards' })
    a.onfinish = a.oncancel = () => lama.remove()
    baru.animate([{ translate: `calc(${arah * 100}% + ${mula}px)` }, { translate: '0' }], cara)
  }, [kunci])
  return ref
}

/** Halaman ikut jari semasa leret, dan balik ke tempatnya kalau leret tak cukup jauh. */
export function useLeret(ambil: () => HTMLElement | null, tukar: (n: 1 | -1) => boolean, boleh: () => boolean) {
  const s = useRef({ x: 0, y: 0, arah: '' as '' | 'x' | 'y', e: null as HTMLElement | null }).current
  const lepas = (e: HTMLElement) => {
    const dari = e.style.translate
    e.style.translate = ''
    if (dari && !tenang()) e.animate([{ translate: dari }, { translate: '0' }], { duration: 260, easing: LICIN })
  }
  return {
    onTouchStart: (e: TouchEvent) => { const t = e.changedTouches[0]; Object.assign(s, { x: t.clientX, y: t.clientY, arah: '', e: ambil() }) },
    onTouchMove: (e: TouchEvent) => {
      const t = e.changedTouches[0], dx = t.clientX - s.x, dy = t.clientY - s.y
      if (!s.arah && Math.hypot(dx, dy) > 10) s.arah = Math.abs(dx) > 1.5 * Math.abs(dy) && boleh() ? 'x' : 'y'
      if (s.arah === 'x' && s.e && e.touches.length === 1) s.e.style.translate = `${dx}px`
    },
    onTouchEnd: (e: TouchEvent) => {
      const t = e.changedTouches[0], dx = t.clientX - s.x, dy = t.clientY - s.y
      const cukup = boleh() && Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)
      if (!(cukup && tukar(dx < 0 ? 1 : -1)) && s.e) lepas(s.e)
    },
    onTouchCancel: () => { if (s.e) lepas(s.e) },
  }
}

/** Setiap butang melantun sedikit bila ditekan, termasuk tekan pantas yang :active tak sempat tunjuk. */
export function pasangLantun() {
  document.addEventListener('click', (e) => {
    const b = (e.target as Element).closest?.('button')
    if (!b || b.classList.contains('tirai') || tenang()) return
    const kecil = b.offsetWidth > 160 ? 0.975 : 0.88
    b.animate([{ scale: kecil }, { scale: 1 + (1 - kecil) / 3, offset: 0.55 }, { scale: 1 }], { duration: 280, easing: 'ease-out' })
  }, { capture: true })
}
