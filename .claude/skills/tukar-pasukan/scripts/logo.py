"""Jadikan satu gambar logo kepada dua fail yang dipakai oleh app, dan cadangkan warna.

    python logo.py <gambar> [--kecil <gambar>] [--simpan-latar]

--kecil         gambar lain untuk petak tarikh, contohnya lambang tanpa bintang atau tulisan
--simpan-latar  jangan buang latar, kalau latar itu sebahagian daripada logo
Jalankan dari folder projek. Perlukan Pillow.
"""
import argparse, colorsys, sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw

ART = Path('public/art')


def buka(fail, simpan_latar):
    g = Image.open(fail).convert('RGBA')
    if not simpan_latar and g.getchannel('A').getextrema()[0] == 255:
        # Latar rata: isi dari tepi sahaja, supaya warna yang sama di dalam logo tak ikut hilang
        g2, tanda = Image.new('RGB', (g.width + 2, g.height + 2), g.getpixel((0, 0))[:3]), (255, 0, 254)
        g2.paste(g.convert('RGB'), (1, 1))
        ImageDraw.floodfill(g2, (0, 0), tanda, thresh=40)
        beza = ImageChops.difference(g2.crop((1, 1, g.width + 1, g.height + 1)), Image.new('RGB', g.size, tanda)).convert('L')
        g.putalpha(beza.point(lambda v: 255 if v else 0))
    kotak = g.getchannel('A').point(lambda v: 255 if v > 16 else 0).getbbox()
    if not kotak: sys.exit(f'{fail}: tiada apa yang tinggal selepas latar dibuang. Cuba --simpan-latar.')
    return g.crop(kotak)


def simpan(g, nama, had):
    if max(g.size) < had: print(f'Amaran: {nama} hanya {g.width}x{g.height}, mungkin kabur. Minta gambar lebih besar.')
    g = g.copy(); g.thumbnail((had, had), Image.LANCZOS)
    g.quantize(64, method=Image.Quantize.FASTOCTREE).save(ART / nama, optimize=True)
    print(f'{ART / nama}: {g.width}x{g.height}, {(ART / nama).stat().st_size // 1024 + 1} KB')


def kontras_putih(w):
    l = [c / 255 / 12.92 if c / 255 <= .04045 else ((c / 255 + .055) / 1.055) ** 2.4 for c in w]
    return 1.05 / (.2126 * l[0] + .7152 * l[1] + .0722 * l[2] + .05)


def warna(g):
    g = g.copy(); g.thumbnail((200, 200))
    kira = {}
    for r, gg, b, a in g.get_flattened_data() if hasattr(g, 'get_flattened_data') else g.getdata():
        if a > 200: k = r // 24, gg // 24, b // 24; kira.setdefault(k, []).append((r, gg, b))
    semua = sum(map(len, kira.values()))
    print('Warna terbanyak (kontras dengan tulisan putih; warna utama perlu 4.5 ke atas):')
    for p in sorted(kira.values(), key=len, reverse=True)[:8]:
        w = tuple(sum(c) // len(p) for c in zip(*p)); s = colorsys.rgb_to_hsv(*(c / 255 for c in w))[1]
        print(f'  #{w[0]:02x}{w[1]:02x}{w[2]:02x}  {len(p) * 100 // semua:3}%  kontras {kontras_putih(w):.1f}' + ('  (kelabu, putih atau hitam)' if s < .2 else ''))


if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('gambar'); a.add_argument('--kecil'); a.add_argument('--simpan-latar', action='store_true')
    a = a.parse_args()
    if not ART.is_dir(): sys.exit('Jalankan dari folder projek kalendarku.')
    besar = buka(a.gambar, a.simpan_latar)
    simpan(besar, 'pasukan.png', 360)
    simpan(buka(a.kecil, a.simpan_latar) if a.kecil else besar, 'pasukan-kecil.png', 120)
    warna(besar)
