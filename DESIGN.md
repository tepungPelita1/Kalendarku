# Kalendarku: design

Satu tempat untuk rupa dan fitur Kalendarku. Bila ada keputusan baru, fail ini yang dikemas kini.

**Kemas kini terakhir:** 22 Disember 2026
**Peringkat:** app sudah hidup di internet, di server sendiri. Belum dicuba pada phone sebenar.
**Tengok draf:** buka [`draf/index.html`](draf/index.html) dalam browser, saiz phone.

## Tujuan

Kalendar dinding Malaysia dalam phone, tanpa iklan, yang boleh dikongsi satu family. Orang buka app dan terus nampak tarikh hari ini dan cuti seterusnya.

## Fitur

| Fitur | Status |
|---|---|
| Hari ini dan kiraan cuti seterusnya, ikut waktu Malaysia | Siap |
| Cuti umum Johor, Disember 2026 hingga Disember 2027 | Siap |
| Cuti sekolah Kumpulan B | Siap |
| Tarikh Islam | Siap |
| Perayaan bukan cuti, contohnya Hari Ibu dan Nuzul Al-Quran | Siap |
| Cuti panjang, termasuk cadangan ambil cuti sehari | Siap |
| Hari gaji dan pencen kerajaan | Siap, default tutup |
| Butang + untuk tambah, ubah dan padam acara sendiri | Siap |
| Acara beberapa hari, contohnya percutian | Siap |
| Tekan tarikh untuk butiran, tekan lama untuk buih | Siap |
| Paparan setahun | Siap |
| Hari keputeraan Sultan, Raja dan TYT dengan bendera negeri | Siap |
| Animasi slide dan tekan | Siap |
| Install dan guna tanpa internet | Siap, belum dicuba pada phone sebenar |
| Letak di internet supaya boleh dibuka dari phone | Siap |
| Gambar pada acara, sampai 10 setiap acara | Siap |
| Scan QR jemputan dengan kamera | Siap, belum dicuba dengan kamera phone sebenar |
| Scan gambar kad: baca nama, tarikh, masa dan tempat | Siap, belum dicuba dengan kad sebenar |
| Tampal mesej jemputan WhatsApp untuk isi borang | Siap |
| Butang "Buka di Google Maps" selepas scan jumpa tempat, dan pada butiran acara | Siap |
| Kongsi dengan keluarga melalui kod jemputan, termasuk gambar | Siap |
| Reminder | Dirancang, fasa 4 |

**Tak buat:** iklan, hari lumba kuda, tarikh Tamil, tarikh Cina, perayaan Cina yang bukan cuti umum, nombor minggu, widget home screen.

## Gaya asas: ikut tab Tahun

Semua skrin guna bahan yang sama:

1. Latar putih kosong, tiada kotak sekeliling tarikh.
2. Tajuk hitam atas satu bentuk potongan kertas kuning, dengan garisan hitam nipis di bawah.
3. Angka tahun gaya krayon hitam.
4. Cuti umum bulatan merah lukisan tangan.
5. Cuti sekolah jalur kuning bersambung, bulat di hujung.
6. Nama hari di kiri, hari turun ke bawah, minggu bergerak ke kanan.
7. Empat warna sahaja: hitam, merah untuk cuti dan Ahad, kuning untuk cuti sekolah, biru untuk hari ini dan butang. Hijau khas untuk Ramadan dan oren terang khas untuk Syawal. Warna lain hanya pada gambar bulan dan acara yang ditambah sendiri.

## Skrin Bulan

```
┌───────────────────────────────────┐
│ Isnin                    (gambar  │
│ 21 Disember               bulan)  │
│ 4 hari lagi cuti Krismas          │
├───────────────────────────────────┤
│  <      Disember  2026         >  │
│     Jamadilakhir – Rejab 1448     │
├───────────────────────────────────┤
│ Ahd          6    13    20    27  │
│ Isn          7    14   [21]   28  │
│ Sel    1     8    15    22    29  │
│ Rab    2     9    16    23    30  │
│ Kha    3    10    17    24    31  │
│ Jum    4    11    18   (25)       │
│ Sab    5    12    19    26        │
├───────────────────────────────────┤
│ 5-31  Cuti sekolah akhir tahun    │
│ (25)  Krismas                     │
├───────────────────────────────────┤
│ Bulan  Tahun  (+)  Scan  Tetapan  │
└───────────────────────────────────┘
[21] hari ini   (25) cuti umum
```

Kalau bulan ada enam minggu, hari terakhir mengisi ruang kosong di lajur minggu pertama, macam kalendar kuda.

| Bahagian | Rupa |
|---|---|
| Baris | Semua sama tinggi. Garisan kelabu nipis lalu di atas semua warna, lurus hujung ke hujung; baris terakhir tiada garisan |
| Nama hari | Tulisan hitam, sebaris dengan nombor tarikh |
| Tarikh | Nombor besar, tarikh Islam kecil di bawahnya |
| Awal bulan Islam | Tulisan tebal, contohnya `1 Rej` |
| Ahad | Nombor merah |
| Cuti umum | Nombor putih atas bulatan merah; nama ada dalam senarai |
| Cuti sekolah | Jalur kuning turun ke bawah |
| Ramadan dan Syawal | Tarikh Islam jadi kapsul: hijau dengan tulisan putih untuk Ramadan, oren dengan tulisan hitam untuk Syawal. Petaknya sendiri tak diwarnakan, supaya tak bertindih dengan jalur kuning. Nama bulan Islam di bawah tajuk guna kapsul yang sama. Dalam Tahun, garisan pendek di bawah nombor. Dalam senarai ada bulan sabit dan ketupat. Dikira sendiri untuk setiap tahun; ditutup bersama suis Tarikh Islam |
| Hari ini | Bulatan biru lukisan tangan, tak menyentuh tarikh Islam |
| Ada acara sendiri | Titik ikut warna acara |
| Ada perayaan, gaji atau pencen | Titik kelabu |
| Hari keputeraan negeri | Bendera kecil di atas kanan nombor. Kalau ada acara sendiri, titik acara didahulukan |

**Senarai di bawah grid** ada nama penuh setiap cuti dan acara, dengan garisan pemisah. Acara yang ada gambar menunjukkan gambar pertamanya di kanan, dan hari keputeraan menunjukkan bendera negeri. Gambar tak diletak dalam grid, supaya tarikh kekal bersih.

**Gerak tangan**
- Tekan tarikh: buka butiran hari.
- Tekan lama 0.6 saat pada tarikh yang ada isi: keluar buih ringkas.
- Swipe kiri atau kanan: halaman ikut jari, kemudian tukar bulan. Kalau tak cukup jauh, ia balik ke tempatnya.

## Gerak

| Bila | Apa yang bergerak |
|---|---|
| Tukar bulan atau tahun | Halaman lama meluncur keluar, yang baru masuk dari arah yang sama dengan masa: depan dari kanan, belakang dari kiri. Tarikh hari ini dan anak panah kekal di tempatnya |
| Bulan ke Tahun | Tahun masuk dari kanan, Bulan dari kiri, ikut susunan menu |
| Buka dan tutup helaian | Naik dari bawah, turun semula |
| Isi helaian bertukar, contohnya butiran ke borang | Isi baru masuk dari kanan; helaian tak ditutup |
| Tekan mana-mana butang | Mengecil sedikit dan melantun |
| Gambar bulan, buih dan icon menu | Timbul atau melompat sekali |

Semua bawah setengah saat dan tak menghalang tekan seterusnya. Kalau phone ditetapkan untuk kurangkan gerakan, semua animasi ditutup.

## Skrin lain

- **Tahun:** 12 bulan, arah sama dengan skrin Bulan, dengan huruf hari di kiri setiap bulan. Anak panah menukar tahun. Butang "Senarai cuti panjang" di atas.
- **Butiran hari:** cuti, acara, tarikh Islam, dan butang tambah pada tarikh itu. Hiasan tajuk ikut bulan tarikh itu.
- **Tambah (+):** aktiviti, tarikh, sampai tarikh, masa, tempat, nota, gambar dan warna. Acara sendiri boleh diubah dan dipadam; padam perlu tekan dua kali. Pilihan ulang sudah dibuang dari borang kerana jarang diguna; acara berulang yang lama kekal berulang, dan ulangan pada 29, 30 atau 31 jatuh pada hari terakhir kalau bulan itu lebih pendek.
- **Tetapan:** bahagian keluarga di atas, kemudian suis untuk tarikh Islam, cuti sekolah, perayaan (termasuk keputeraan negeri), cuti panjang, hari gaji dan hari pencen.
- **Keluarga (dalam Tetapan):**
  - Seorang tekan "Buat kod jemputan" dan isi nama. Yang lain masuk dengan kod 8 huruf itu, atau tekan link yang dihantar. Tiada email atau password.
  - Semua ahli boleh tengok, tambah, ubah dan padam acara yang dikongsi. Setiap acara yang dikongsi ada tanda pemiliknya, contohnya "Aktiviti Mak", atau "Aktiviti anda", dalam senarai, buih, butiran hari dan borang ubah. Pemilik ialah orang yang mula-mula menambah, dan tak bertukar walaupun orang lain mengubahnya. Acara peribadi tiada tanda.
  - Selepas masuk keluarga, skrin Bulan menyapa dengan nama di bawah tarikh, sebelum kiraan cuti: "Selamat pagi, Mak", ikut waktu Malaysia.
  - Orang yang membuat kod ialah admin: boleh tukar kod, buang ahli dan jadikan orang lain admin. Kod tamat selepas 7 hari, dan ditukar sendiri bila ada ahli dibuang.
  - Acara lama tak dikongsi tanpa ditanya. Setiap acara baru ada pilihan "Kongsi dengan keluarga", ditanda secara default bila sudah masuk.
  - Tanpa internet, perubahan disimpan dalam phone dan dihantar kemudian. Kalau dua orang mengubah acara yang sama, yang terakhir sampai dipakai.
  - Bila keluar atau dibuang, acara yang sudah ada kekal dalam phone itu.
- **Borang Tambah:** nampak terus hanya Aktiviti, Tarikh, Masa, Tempat dan Gambar. Sampai, Nota dan Warna di bawah "Butiran lain", yang terbuka sendiri kalau sudah berisi. Yang wajib ditanda * merah; yang lain tiada tanda.
- **Tampal mesej:** butang "Tampal" di sebelah tajuk Tambah. Mesej WhatsApp yang disalin dibaca dalam phone, dan borang Tambah dibuka dengan aktiviti, tarikh, masa dan tempat yang sudah terisi. Mesej asal disimpan dalam Nota.
  - Faham format jemputan biasa (nama dipisah & atau emoji hati, alamat beberapa baris) dan ayat santai seperti "esok" dan "Sabtu ni".
  - Link dalam mesej hanya dibuka kalau ada butiran yang tiada dalam mesej itu.
  - "Pukul 8" tanpa pagi atau malam dibiarkan kosong, bukan diteka. Kalau tiada butiran langsung, ia memberitahu dan tak membuka borang.
- **Roda tarikh dan masa:** tiga lajur yang dipusing dengan jari, ditekan, atau anak panah papan kekunci. Baris kuning ialah pilihan. Bila tarikh mula berubah, tarikh Sampai ikut supaya tempohnya kekal. Minit setiap 5.
- **Gambar:** dalam borang acara ada "Ambil gambar" (buka kamera terus) dan "Pilih gambar" (dari phone). Dikecilkan sebelum disimpan (bawah 500 KB). Tekan gambar untuk besarkan, leret untuk gambar lain.
- **Scan:** kamera terus hidup dan mencari QR. Di bawahnya ada "Ambil gambar kad" dan "Pilih gambar dari phone", contohnya kad dari WhatsApp.
  - QR acara: isi borang terus.
  - QR link: server buka link itu dan cari butiran. Link disimpan dalam nota.
  - Gambar kad: tulisan dibaca dalam phone; gambar kad tak dihantar ke mana-mana. Kali pertama perlukan internet untuk muat turun pembaca (kira-kira 5 MB).
  - QR DuitNow: diberitahu itu QR bayaran, bukan jemputan.
  - Borang "Semak acara" keluar dengan kotak kuning yang menyebut apa yang tak jumpa. Tiada apa disimpan sebelum tekan Simpan. Tarikh yang tak jumpa dibiarkan kosong, bukan diteka.
  - Nama pada tulisan hiasan mudah tersalah baca, jadi orang diminta menyemaknya.
- **Tahun tanpa data:** kalendar masih keluar, dengan ayat "Data cuti 2028 belum ada."
- **Butang kembali phone:** menutup helaian atau buih dahulu, bukan terus keluar dari app.

## Gaya

- Latar putih, tenang dan mudah dibaca. Bukan krim atau pastel, dan jangan flashy: pengguna utama tak suka warna terlalu banyak.
- Satu gambar besar potongan kertas setiap bulan: beg sekolah, limau, ketupat, kopi, teratai, durian, kucing, bunga raya, wau, pelita, payung, pantai.
- Hiasan jangan ganggu nombor. Nombor sentiasa paling besar pada setiap tarikh.
- Tulisan: Rubik untuk semua, supaya nombor lurus dan senang dibaca. Tulisan tangan Mali hanya pada nama bulan dan angka tahun.
- Bendera negeri dilukis ringkas untuk saiz kecil. Jata Kedah dan Kelantan dipermudahkan.

| Guna | Warna |
|---|---|
| Tulisan, garisan dan angka tahun | `#2b252a` |
| Tarikh Islam | `#4a444a` |
| Bentuk belakang tajuk | `#ffd21f` |
| Cuti umum | `#c9302c` |
| Cuti sekolah | `#ffeb8f` |
| Butang utama | `#1470d1` |

## Data

| Data | Sumber | Status |
|---|---|---|
| Cuti umum 2027 | [Jadual JPM, salinan FMM](https://www.fmm.org.my/uploads/files/fmm/20260828_144306_GI15%20-%202027%20Public%20Holiday%20National%20&%20State%20-%2027%20Aug.pdf) | Rasmi; cuti ganti dikira ikut nota jadual |
| Keputeraan Sultan, Raja dan TYT 2027 | Jadual JPM yang sama | Rasmi |
| Cuti sekolah | Laman yang memetik Kalendar Akademik KPM | Surat asal belum disemak |
| Hari gaji 2027 | Tiga laman yang memetik jadual JANM, [contoh](https://www.pendidik2u.my/tarikh-pembayaran-gaji-penjawat-awam-2027/) | Ketiga-tiganya sama |
| Hari pencen 2027 | [Satu laman](https://ecentral.my/tarikh-bayaran-pencen-2027/) | Belum disemak dengan JPA |

Tarikh yang ikut anak bulan boleh berubah.

## Belum diputuskan

- Icon app: buat masa ini kertas kalendar 31 atas separuh matahari, sementara sahaja
- Cuti negeri lain selain hari keputeraan: tunjuk atau tidak
- Backup data keluarga ke disk lain

## Log keputusan

| Tarikh | Keputusan |
|---|---|
| 21 Dis 2026 | Latar putih dan warna pekat; gambar ikut bulan, bukan kuda |
| 21 Dis 2026 | Cuti ikut Johor |
| 21 Dis 2026 | Buang hari lumba kuda dan tarikh Tamil; butang + untuk custom |
| 21 Dis 2026 | Susunan ikut kalendar kuda |
| 21 Dis 2026 | Buang semua tarikh dan tulisan Cina |
| 21 Dis 2026 | Kotak dipelbagaikan: bentuk, warna baris, gambar cuti, halftone |
| 21 Dis 2026 | Gaya tab Tahun jadi asas semua skrin; kotak dibuang, bentuk nama hari kekal, gambar cuti pindah ke senarai |
| 21 Dis 2026 | Baris tarikh diluruskan; warna dikurangkan kerana terlalu flashy. Bentuk nama hari, gambar cuti dan nama pendek pada tarikh dibuang |
| 21 Dis 2026 | Rupa diterima. App sebenar dibina; butang Scan ditinggalkan sehingga fiturnya siap |
| 21 Dis 2026 | Gambar dan scan dibina dahulu, sebelum family. Simpan dalam phone masing-masing buat masa ini |
| 22 Dis 2026 | Font ditukar kepada Rubik kerana tulisan tangan nampak kurang kemas; tulisan tangan kekal pada nama bulan |
| 22 Dis 2026 | Tambah animasi slide dan tekan |
| 22 Dis 2026 | Tambah hari keputeraan negeri dengan bendera, ikut kalendar kuda |
| 22 Dis 2026 | "Tulisan lebih besar" dibuang dari Tetapan; app ikut saiz tulisan phone |
| 22 Dis 2026 | Kod jemputan keluarga diletak dalam Tetapan. Semua ahli boleh tengok dan tambah |
