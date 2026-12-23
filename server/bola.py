"""Jadual perlawanan pasukan dalam pasukan.json, diambil dari laman rasmi dan ditulis ke satu fail yang dibaca oleh app.

Sumber: MFL (Liga Super, Piala FA, Piala Malaysia), AFC (ACL Elite) dan ASEAN United (Shopee Cup).
Kalau satu sumber gagal, perlawanan lama dari sumber itu dikekalkan. Semua masa ditukar kepada waktu Malaysia.

    python bola.py            jalan terus, semak dua kali sehari
    python bola.py --sekali   semak sekali sahaja
"""
import html, io, json, os, re, sys, time
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import quote, urlsplit
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

FAIL = Path(os.environ.get('BOLA', '/data/bola.json'))
SELANG, CUBA_LAGI = 12 * 3600, 3600
HOS = {'files.malaysianfootballleague.com', 'www.the-afc.com', 'assets.the-afc.com', 'aseanutdfc.com'}
MFL = 'https://files.malaysianfootballleague.com/wp-json/wp/v2/media?search=JADUAL&per_page=50&orderby=date&order=desc'
AFC = 'https://www.the-afc.com/en/club/afc_champions_league_elite/downloads.html'
ASEAN = 'https://aseanutdfc.com/asean-club-championship/matches'
MALAYSIA = timezone(timedelta(hours=8))

BULAN = {n: i for i, s in enumerate('JANUARI JANUARY JAN|FEBRUARI FEBRUARY FEB|MAC MARCH MAR|APRIL APR|MEI MAY|JUN JUNE|JULAI JULY JUL|OGOS AUGUST AUG|SEPTEMBER SEP|OKTOBER OCTOBER OCT|NOVEMBER NOV|DISEMBER DECEMBER DEC'.split('|'), 1) for n in s.split()}
# Jadual AFC guna waktu tempatan stadium. Negara yang tiada di sini tak diteka: masanya dikosongkan.
ZON = {'MAS': 'Asia/Kuala_Lumpur', 'SGP': 'Asia/Singapore', 'THA': 'Asia/Bangkok', 'VIE': 'Asia/Ho_Chi_Minh', 'IDN': 'Asia/Jakarta', 'PHI': 'Asia/Manila', 'KOR': 'Asia/Seoul', 'JPN': 'Asia/Tokyo', 'CHN': 'Asia/Shanghai', 'HKG': 'Asia/Hong_Kong',
       'AUS': 'Australia/Sydney', 'KSA': 'Asia/Riyadh', 'QAT': 'Asia/Qatar', 'UAE': 'Asia/Dubai', 'IRN': 'Asia/Tehran', 'UZB': 'Asia/Tashkent', 'IRQ': 'Asia/Baghdad', 'OMA': 'Asia/Muscat', 'JOR': 'Asia/Amman'}

# Pasukan yang diikut. Tukar di sana, bukan di sini (.claude/skills/tukar-pasukan).
# "tambahan" sudah diumumkan tetapi belum ada dalam jadual yang boleh dibaca. Ia diabaikan sebaik sahaja jadual rasmi pertandingan itu menyebut tarikh yang sama atau lebih lewat.
PASUKAN = json.loads(Path(__file__).with_name('pasukan.json').read_text('utf8'))


def ambil(url, had=10_000_000):
    """Hanya laman rasmi di atas, termasuk selepas redirect."""
    def semak(u):
        s = urlsplit(u)
        if s.scheme != 'https' or s.hostname not in HOS: raise ValueError('alamat tak dibenarkan: ' + u)
    semak(url)
    with urlopen(Request(url, headers={'User-Agent': 'jadual/1'}), timeout=30) as r:
        semak(r.url)
        isi = r.read(had + 1)
    if len(isi) > had: raise ValueError('fail terlalu besar')
    return isi


def jadual(pdf):
    """Setiap baris jadual dalam PDF: (halaman, sel yang ada isi, teks penuh halaman)."""
    import pdfplumber
    with pdfplumber.open(io.BytesIO(pdf)) as p:
        for m in p.pages:
            teks = m.extract_text() or ''
            for t in m.extract_tables():
                for b in t: yield [' '.join(c.split()) for c in b if c and c.strip()], teks


def kita(s): return any(c in s.upper() for c in PASUKAN['cari'])


def tarikh(s):
    m = re.search(r'(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})', s or '')
    return date(int(m[3]), BULAN[m[2].upper()], int(m[1])).isoformat() if m and m[2].upper() in BULAN else None


def nama(s):
    """'KELANTAN RED WARRIOR FC' jadi 'Kelantan Red Warrior'."""
    s = re.sub(r'\s*\([A-Z]{3}\)', '', s).strip()
    s = re.sub(r'\s+FC$', '', s)
    return kemas(s) if s.isupper() else s


def kemas(s):
    kecil = {'DPMM': 'DPMM', 'KE-IV,': 'Ke-IV,', 'KE-IV': 'Ke-IV', 'MBPJ': 'MBPJ', '(TBC)': ''}
    return ' '.join(filter(None, (kecil.get(k, k.capitalize()) for k in s.split())))


def baris_mfl(baris, piala, sumber):
    """Baris tanpa tarikh (belum dimaklumkan) ditinggalkan sehingga MFL menetapkannya."""
    for b in baris:
        i = next((i for i, c in enumerate(b) if re.search(r'\S\s+v\s+\S', c)), None)
        if i is None: continue
        rumah, lawan = re.split(r'\s+v\s+', b[i], maxsplit=1)
        t = next(filter(None, map(tarikh, b[:i])), None)
        if not t or kita(rumah) == kita(lawan): continue
        m = re.match(r'(\d{1,2})[.:](\d\d)\s*([AP])M', b[-1], re.I)
        masa = f'{int(m[1]) % 12 + (12 if m[3].upper() == "P" else 0):02}:{m[2]}' if m else ''
        yield {'tarikh': t, 'masa': masa, 'lawan': nama(lawan if kita(rumah) else rumah), 'piala': piala, 'rumah': kita(rumah), 'tempat': kemas(b[i + 1]) if len(b) > i + 2 else '', 'sumber': sumber}


def baris_afc(baris):
    """Sel tarikh bercantum untuk beberapa perlawanan, jadi ia dibawa ke baris di bawahnya. `per` = tarikh halaman itu dikemas kini."""
    t = None
    for b, teks in baris:
        if any(c.upper() in ('EAST', 'WEST', 'MATCH') for c in b): t = None; continue
        t = (tarikh(b[0]) if b else None) or t
        if 'vs' not in b: continue
        i = b.index('vs')
        rumah, lawan = b[i - 1], b[i + 1]
        if not t or kita(rumah) == kita(lawan): continue
        j = next((k for k in range(i + 2, len(b)) if re.fullmatch(r'\d{1,2}:\d\d', b[k])), None)
        tempat = b[j + 1] if j and len(b) > j + 1 else ''
        negara = re.search(r'\(([A-Z]{3})\)', rumah)
        neutral = re.search(r'\b([A-Z]{3}) \(Neutral', tempat)
        zon = ZON.get((neutral or negara or [0, ''])[1])
        d, masa = t, ''
        if j and zon:
            w = datetime.fromisoformat(f'{t}T{b[j]:0>5}').replace(tzinfo=ZoneInfo(zon)).astimezone(MALAYSIA)
            d, masa = w.date().isoformat(), w.strftime('%H:%M')
        yield {'tarikh': d, 'masa': masa, 'lawan': nama(lawan if kita(rumah) else rumah), 'piala': 'ACL Elite', 'rumah': None if neutral else kita(rumah), 'tempat': tempat, 'sumber': 'afc', 'per': tarikh((re.search(r'as of (.+)', teks) or [0, ''])[1]) or ''}


def pilih_mfl(media):
    """Fail terbaru bagi setiap pusingan, untuk musim yang sama dengan jadual Liga Super terbaru."""
    pilih, musim = {}, None
    for m in sorted(media, key=lambda m: m['date'], reverse=True):
        u = m['source_url']
        x = re.search(r'/JADUAL-(?:PER\w+-)?(?:UNIFI-)?(LIGA-SUPER|PIALA-FA|PIALA-MALAYSIA)-(\d{4}-\d{4})-(.*?)-?KEMASKINI[^/]*\.pdf$', u, re.I)
        if not x: continue
        if x[1].upper() == 'LIGA-SUPER' and not musim: musim = x[2]
        pilih.setdefault((x[1].upper(), x[2], x[3].upper()), u)
    # Satu fail Liga Super sahaja: ia memuatkan semua pusingan
    liga = next((u for (p, s, _), u in pilih.items() if p == 'LIGA-SUPER' and s == musim), None)
    return liga, [(p, r, u) for (p, s, r), u in pilih.items() if s == musim and p != 'LIGA-SUPER']


def liga(cache):
    url, _ = cache['mfl']
    h = list(baris_mfl((b for b, _ in jadual(ambil(url))), 'Liga Super', 'liga'))
    if len(h) < 15: raise ValueError(f'hanya {len(h)} perlawanan liga dibaca') # 22 semusim; rupa PDF mungkin berubah
    return h


def piala(jenis, tajuk, sumber):
    def f(cache):
        h = []
        for p, pusingan, url in cache['mfl'][1]:
            if p != jenis: continue
            b = [b for b, _ in jadual(ambil(url))]
            if not any(re.search(r'\S\s+v\s+\S', c) for x in b for c in x): raise ValueError('PDF tak dapat dibaca: ' + url)
            akhir = 'AKHIR' in pusingan and not re.search('SUKU|SEPARUH', pusingan)
            h += baris_mfl(b, 'Final ' + tajuk if akhir else tajuk, sumber)
        return h
    return f


def afc(_):
    x = html.unescape(ambil(AFC).decode('utf8')).replace('\\u002F', '/')
    pdf = {x[x.rindex('"', 0, m.start()) + 1:m.end()] for m in re.finditer(r'\.pdf(?=")', x)}
    pdf = [u for u in pdf if u.startswith('https://assets.the-afc.com/') and re.search('schedule', u, re.I)]
    terbaru = {}
    for u in pdf:
        for p in baris_afc(jadual(ambil(quote(u, safe=':/()%')))):
            k = p['lawan'], p['rumah']
            if k not in terbaru or p['per'] >= terbaru[k]['per']: terbaru[k] = p
    if not terbaru: raise ValueError('tiada perlawanan ACL dibaca')
    return [{k: v for k, v in p.items() if k != 'per'} for p in terbaru.values()]


def ld(halaman):
    for s in re.findall(r'<script[^>]*application/ld\+json[^>]*>(.*?)</script>', halaman, re.S): yield from cari(json.loads(s))


def cari(x):
    """Setiap objek dalam JSON-LD, sedalam mana pun."""
    if isinstance(x, dict):
        yield x
        for v in x.values(): yield from cari(v)
    elif isinstance(x, list):
        for v in x: yield from cari(v)


def satu_asean(objek):
    for o in objek:
        if o.get('@type') != 'SportsEvent' or 'Cancelled' in o.get('eventStatus', ''): continue
        rumah, lawan = o['homeTeam']['name'], o['awayTeam']['name']
        if kita(rumah) == kita(lawan): return None
        w = datetime.fromisoformat(o['startDate']).astimezone(MALAYSIA)
        tunda = 'Postponed' in o.get('eventStatus', '')
        return {'tarikh': w.date().isoformat(), 'masa': '' if tunda else w.strftime('%H:%M'), 'lawan': nama(lawan if kita(rumah) else rumah), 'piala': 'Shopee Cup', 'rumah': kita(rumah), 'tempat': (o.get('location') or {}).get('name') or '', 'sumber': 'asean'}


def asean(_):
    url = {o['url'] for o in ld(ambil(ASEAN).decode('utf8')) if kita(o.get('name', '')) and '/match/' in o.get('url', '')}
    h = [p for u in sorted(url) if (p := satu_asean(ld(ambil(u).decode('utf8'))))]
    if not h: raise ValueError('tiada perlawanan Shopee Cup dibaca')
    return h


SUMBER = {'liga': liga, 'fa': piala('PIALA-FA', 'Piala FA', 'fa'), 'malaysia': piala('PIALA-MALAYSIA', 'Piala Malaysia', 'malaysia'), 'afc': afc, 'asean': asean}


def gabung(lama, baru, hari):
    """`baru` hanya ada sumber yang berjaya. Yang gagal guna perlawanan lama. Yang sudah dimainkan kekal walaupun jadual baru tak menyebutnya lagi."""
    kunci = lambda p: (p['sumber'], p['lawan'], p['rumah'])
    ada = {kunci(p) for s in baru.values() for p in s}
    h = [p for p in lama if p['sumber'] not in baru or p['tarikh'] < hari and kunci(p) not in ada] + [p for s in baru.values() for p in s]
    for t in PASUKAN['tambahan']:
        if not any(p['sumber'] == t['sumber'] and p['tarikh'] >= t['tarikh'] for p in h): h.append(t)
    return sorted(h, key=lambda p: (p['tarikh'], p['masa'], p['lawan']))


def jalan():
    """Pulangkan True kalau semua sumber berjaya."""
    try: ada = json.loads(FAIL.read_text('utf8'))
    except (OSError, ValueError): ada = {}
    # Jadual pasukan sebelum ini, atau pertandingan yang tak diikut lagi, jangan terbawa
    lama = [p for p in ada.get('perlawanan', []) if p['sumber'] in PASUKAN['sumber']] if ada.get('pasukan') == PASUKAN['nama'] else []
    baru, cache = {}, {}
    try: cache['mfl'] = pilih_mfl(json.loads(ambil(MFL)))
    except Exception as e: print('gagal: senarai MFL:', e, flush=True)
    for n in PASUKAN['sumber']:
        f = SUMBER[n]
        if n in ('liga', 'fa', 'malaysia') and 'mfl' not in cache: continue
        try: baru[n] = f(cache); print(f'{n}: {len(baru[n])} perlawanan', flush=True)
        except Exception as e: print(f'gagal: {n}: {type(e).__name__}: {e}', flush=True)
    if baru:
        FAIL.parent.mkdir(parents=True, exist_ok=True)
        s = FAIL.with_suffix('.baru')
        s.write_text(json.dumps({'pasukan': PASUKAN['nama'], 'disemak': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'perlawanan': gabung(lama, baru, datetime.now(MALAYSIA).date().isoformat())}, ensure_ascii=False, indent=1) + '\n', 'utf8', newline='\n')
        s.replace(FAIL) # app tak pernah nampak fail separuh siap
    return len(baru) == len(PASUKAN['sumber'])


if __name__ == '__main__':
    if '--sekali' in sys.argv: sys.exit(0 if jalan() else 1)
    while True: time.sleep(SELANG if jalan() else CUBA_LAGI)
