---
name: tukar-pasukan
description: Tukar pasukan bola yang ditunjuk dalam Kalendarku (asalnya JDT) kepada pasukan lain, atau betulkan jadualnya. Guna skill ini setiap kali user sebut mahu pasukan, team, kelab atau logo bola lain dalam kalendar ("tukar ke Selangor", "nak Man United pulak", "ni logo baru"), tukar warna tiket perlawanan, tambah liga atau pertandingan, masukkan perlawanan yang belum keluar, kemas kini jadual bola dalam app, atau bila jadual bola salah, kosong atau tak dikemas kini.
---

# Tukar pasukan

App menunjukkan perlawanan **satu** pasukan. Semua yang khusus kepada pasukan itu ada di tiga tempat:

| Fail | Isi |
|---|---|
| `server/pasukan.json` | Nama, warna, dan pertandingan yang diikut. Dibaca oleh app dan skrip Python |
| `public/art/pasukan.png`, `pasukan-kecil.png` | Logo untuk tiket dan senarai, dan logo untuk petak tarikh |
| `src/data/bola.json` | Jadual yang dibawa oleh app, dipakai sebelum jadual server sampai |

`server/bola.py` mengambil jadual dari laman rasmi, dan jarang perlu diubah untuk pasukan Malaysia.

## Sebelum mula

- **Logo:** minta gambarnya kalau user belum beri. Jangan lukis sendiri atau guna logo pasukan lama.
- **Dua pasukan serentak:** app belum menyokongnya. Petak tarikh hanya ada ruang untuk satu logo, jadi bincang rupanya dengan user dahulu.

## 1. Isi `server/pasukan.json`

| Medan | Maksud |
|---|---|
| `nama` | Nama pendek yang dibaca oleh user: "JDT vs Sabah". Jadual lama dibuang apabila nama ini berubah, jadi ia mesti berbeza daripada pasukan sebelumnya |
| `cari` | Teks HURUF BESAR yang mengenal pasukan ini di semua laman. Laman mengeja berbeza ("SELANGOR FC" dan "Selangor"), jadi guna bahagian yang sama. Pastikan ia tak terkena pasukan lain |
| `negeri` | Untuk "Main di Johor" pada perlawanan di tempat sendiri |
| `warna` | Latar tiket dan nombor dalam senarai. Tulisan di atasnya putih, jadi pilih warna gelap; ujian menolak kontras bawah 4.5 |
| `warna2` | Garisan dalam tiket |
| `sumber` | Pertandingan yang pasukan ini **memang** sertai musim ini: `liga` (Liga Super), `fa`, `malaysia`, `afc` (ACL Elite), `asean` (Shopee Cup) |
| `tambahan` | Perlawanan yang sudah diumumkan tetapi belum ada dalam jadual rasmi. Kosongkan (`[]`) yang milik pasukan lama |

`sumber` penting: `afc` dan `asean` dikira gagal kalau pasukan itu tiada di sana, dan skrip akan mencuba semula setiap jam tanpa henti.

Setiap `tambahan` perlu disokong oleh laman rasmi atau agensi berita, dan masa atau stadium yang belum diumumkan dibiarkan `""`. Keluarga merancang hari mereka ikut kalendar ini, jadi kosong lebih baik daripada tekaan.

## 2. Logo

```sh
python .claude/skills/tukar-pasukan/scripts/logo.py <gambar>
```

Skrip membuang latar rata, menulis kedua-dua fail dan mencadangkan warna untuk `warna` dan `warna2`. Buka kedua-dua hasil dan tengok. Logo dalam petak hanya selebar 14 hingga 19 piksel, jadi kalau ada bintang, tulisan atau reben yang jadi habuk, potong bahagian lambang sahaja dan beri dengan `--kecil`.

## 3. Ambil jadual

```sh
pip install -r server/bola.txt     # sekali sahaja; guna venv di luar repo
cd server && BOLA=../src/data/bola.json python bola.py --sekali
```

Setiap sumber mesti mencetak bilangan perlawanan, bukan `gagal`. `malaysia: 0` atau `fa: 0` biasa sebelum undian. Kemudian bandingkan sekurang-kurangnya tiga perlawanan akan datang dengan laman kelab atau berita: tarikh, masa Malaysia, lawan, dan siapa tuan rumah.

Kalau satu sumber gagal, buka laman itu dan cari apa yang berubah. Punca biasa ialah nama fail PDF MFL (`pilih_mfl`) atau link di halaman Downloads AFC. Jangan salin tarikh dengan tangan ke `src/data/bola.json`, sebab ia akan ditimpa.

## Liga atau pasukan yang belum disokong

Untuk Liga Perdana Inggeris, ACL Two dan lain-lain, tambah satu sumber dalam `server/bola.py`:

1. Cari sumber rasmi penganjur dahulu. Laman agregat seperti TheSportsDB pernah tersilap tuan rumah dan masa, jadi guna untuk semak silang sahaja.
2. Tulis satu fungsi yang memulangkan senarai `{tarikh, masa, lawan, piala, rumah, tempat, sumber}`. Tukar masa kepada `MALAYSIA`; perlawanan malam di Eropah jatuh pada hari berikutnya. `rumah` ialah `None` untuk stadium neutral. Ikut `asean` untuk halaman web dan `afc` untuk PDF.
3. Naikkan ralat (`raise`) kalau tiada perlawanan dibaca. Tanpa itu, laman yang berubah rupa akan memadamkan jadual yang betul.
4. Daftar dalam `SUMBER`, tambah hos ke `HOS`, dan uji satu baris sebenar dalam `server/uji_bola.py`.

Jangan hantar nama projek atau maklumat user kepada laman itu. Kalau ia perlukan kunci API, tanya user dahulu.

## 4. Uji

```sh
cd server && python -m unittest uji_bola
npm test
npm run build && npm run e2e
```

Ujian tak bergantung pada pasukan mana, jadi ia tak patut diubah semasa menukar pasukan. Kalau gagal, betulkan tetapan atau kod.

Kemudian buka app (`npm run preview`) pada lebar 360 dan tengok sendiri: bulan yang ada perlawanan, tiket bila tarikh ditekan, dan suis dalam Tetapan. Nama lawan tak ditulis dalam petak; user memilih logo sahaja.

## 5. Serah

Kemas kini nama pasukan dalam `README.md` dan `DESIGN.md`, termasuk satu baris dalam log keputusan. Beritahu user dengan ringkas: berapa perlawanan masuk, perlawanan seterusnya, dan apa yang belum diumumkan.

Commit, push dan `bash deploy/deploy.sh` hanya bila user minta. Data keluarga tak terlibat, jadi backup tak perlu untuk pertukaran ini. Phone yang belum menerima app baru terus guna jadual lama, sebab app menolak jadual pasukan lain.
