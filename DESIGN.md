# Kalendarku: design

Satu tempat untuk rupa dan fitur Kalendarku. Bila ada keputusan baru, fail ini yang dikemas kini.

**Kemas kini terakhir:** 21 Disember 2026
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
| Butang + untuk tambah, ubah dan padam acara sendiri | Siap, simpan dalam phone itu sahaja |
| Acara beberapa hari, contohnya percutian | Siap |
| Tekan tarikh untuk butiran, tekan lama untuk buih | Siap |
| Paparan setahun | Siap |
| Tulisan lebih besar | Siap, dalam Tetapan |
| Install dan guna tanpa internet | Siap, belum dicuba pada phone sebenar |
| Letak di internet supaya boleh dibuka dari phone | Siap |
| Gambar pada acara, sampai 10 setiap acara | Siap, simpan dalam phone itu sahaja |
| Scan QR jemputan dengan kamera | Siap, belum dicuba dengan kamera phone sebenar |
| Scan gambar kad: baca nama, tarikh, masa dan tempat | Siap, belum dicuba dengan kad sebenar |
| Tekan tempat untuk buka Google Maps | Siap |
| Kongsi dengan family melalui kod jemputan, termasuk gambar | Dirancang, fasa 3 |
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
7. Empat warna sahaja: hitam, merah untuk cuti dan Ahad, kuning untuk cuti sekolah, biru untuk hari ini dan butang. Warna lain hanya pada gambar bulan dan acara yang ditambah sendiri.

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
| Baris | Semua sama tinggi, dengan garisan kelabu nipis |
| Nama hari | Tulisan hitam, sebaris dengan nombor tarikh |
| Tarikh | Nombor besar, tarikh Islam kecil di bawahnya |
| Awal bulan Islam | Tulisan tebal, contohnya `1 Rej` |
| Ahad | Nombor merah |
| Cuti umum | Nombor putih atas bulatan merah; nama ada dalam senarai |
| Cuti sekolah | Jalur kuning turun ke bawah |
| Hari ini | Bulatan biru lukisan tangan |
| Ada acara sendiri | Titik ikut warna acara |
| Ada perayaan, gaji atau pencen | Titik kelabu |

**Senarai di bawah grid** ada nama penuh setiap cuti dan acara, dengan garisan pemisah. Acara yang ada gambar menunjukkan gambar pertamanya di kanan. Gambar tak diletak dalam grid, supaya tarikh kekal bersih.

**Gerak tangan**
- Tekan tarikh: buka butiran hari.
- Tekan lama 0.6 saat pada tarikh yang ada isi: keluar buih ringkas.
- Swipe kiri atau kanan: tukar bulan.

## Skrin lain

- **Tahun:** 12 bulan, arah sama dengan skrin Bulan, dengan huruf hari di kiri setiap bulan. Anak panah menukar tahun. Butang "Senarai cuti panjang" di atas.
- **Butiran hari:** cuti, acara, tarikh Islam, dan butang tambah pada tarikh itu. Hiasan tajuk ikut bulan tarikh itu.
- **Tambah sendiri (+):** nama, tarikh, sampai tarikh, masa, ulang (sekali, setiap bulan, setiap tahun), tempat, nota, gambar dan warna. Acara sendiri boleh diubah dan dipadam; padam perlu tekan dua kali. Ulangan pada 29, 30 atau 31 jatuh pada hari terakhir kalau bulan itu lebih pendek.
- **Tetapan:** buka atau tutup tarikh Islam, cuti sekolah, perayaan, cuti panjang, hari gaji, hari pencen dan tulisan lebih besar.
- **Gambar:** dikecilkan sebelum disimpan (bawah 500 KB). Tekan gambar untuk besarkan, leret untuk gambar lain.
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
- Tulisan: Mali dan Playpen Sans.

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
| Cuti sekolah | Laman yang memetik Kalendar Akademik KPM | Surat asal belum disemak |
| Hari gaji 2027 | Tiga laman yang memetik jadual JANM, [contoh](https://www.pendidik2u.my/tarikh-pembayaran-gaji-penjawat-awam-2027/) | Ketiga-tiganya sama |
| Hari pencen 2027 | [Satu laman](https://ecentral.my/tarikh-bayaran-pencen-2027/) | Belum disemak dengan JPA |

Tarikh yang ikut anak bulan boleh berubah.

## Belum diputuskan

- Saiz tulisan: biasa atau "Tulisan lebih besar" sebagai default
- Icon app: buat masa ini kertas kalendar 31 atas separuh matahari, sementara sahaja
- Cuti negeri lain: tunjuk atau tidak
- Peranan family: cadangan "tengok sahaja" sebagai default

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
