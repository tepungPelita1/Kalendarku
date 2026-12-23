# Kalendarku: design

Satu tempat untuk rupa dan fitur Kalendarku. Bila ada keputusan baru, fail ini yang dikemas kini.

**Kemas kini terakhir:** 23 Disember 2026
**Peringkat:** app sudah hidup di internet, di server sendiri. Belum dicuba pada phone sebenar.
**Rupa sekarang:** grid Bulan ikut draf asal dalam [`draf/index.html`](draf/index.html). Borang, butiran hari dan Tetapan ikut reka semula 22 Disember 2026. Kepala Bulan, menu bawah dan Tahun ikut reka semula 23 Disember 2026.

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
| Acara beberapa hari, dengan hari dan tarikh kedua-dua hujung | Siap |
| Minggu bermula Isnin; Sabtu dan Ahad berwarna lain | Siap |
| Satu warna tetap untuk setiap ahli keluarga | Siap |
| Pilih siapa yang ikut dalam satu acara | Siap |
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
| Kongsi dengan keluarga melalui QR, link atau kod, termasuk gambar | Siap, QR belum dicuba dengan kamera phone sebenar |
| Beberapa kalendar dalam satu phone, contohnya keluarga dan kawan sarapan, tanpa ahli satu kalendar nampak yang lain | Siap |
| Amaran acara bertembung merentas kalendar | Siap |
| Perlawanan JDT semua pertandingan, dikemas kini sendiri dari laman rasmi | Siap |
| Reminder | Dirancang, fasa 4 |

**Tak buat:** iklan, hari lumba kuda, tarikh Tamil, tarikh Cina, perayaan Cina yang bukan cuti umum, nombor minggu, widget home screen.

## Gaya asas

1. **Kalendar dinding.** Bulan dan Tahun berlatar putih kosong dengan garisan hitam. Nama bulan dalam tulisan tangan Mali, angka tahun gaya krayon.
2. Cuti umum bulatan merah lukisan tangan, hari ini bulatan biru lukisan tangan, cuti sekolah jalur kuning bersambung.
3. **Pelekat dan tali.** Setiap acara dapat pelekat kecil di atas kanan nombor, dipilih daripada perkataan dalam namanya (`src/lib/pelekat.ts`): beg untuk bercuti, hadiah untuk kenduri, bintang kalau tiada yang sesuai. Warnanya ikut orang yang ikut, dibahagi kalau beberapa orang. Acara beberapa hari disambung tali berpintal dari pelekat sampai ikatan reben pada hari terakhir. Acara kedua pada hari yang sama digantung di bawahnya; kalau ada lebih daripada dua, nombor kecil `+1` keluar pada tarikh itu.
4. **Lembar.** Dalam borang, tarikh Dari dan Sampai dilukis sebagai helai kalendar koyak: nama hari pada jalur atas, nombor besar, bulan di bawah.
5. Hari turun ke bawah, minggu bergerak ke kanan, macam kalendar kuda. Isnin di atas; Sabtu dan Ahad di bawah.
6. Satu perkara besar pada satu masa. Butang yang jarang digunakan disimpan dalam baris yang boleh dibuka.
7. Tiada ayat pengisi. Tulisan hanya untuk nama, data, amaran dan ralat; butang mesti faham sendiri.

## Warna ahli

Setiap ahli dapat satu warna semasa masuk satu kalendar. Warna itu tak boleh dipilih atau diubah, sama di semua phone, dan kekal walaupun ahli lain keluar. Nama yang sama dianggap orang yang sama, jadi phone kedua dapat warna yang sama.

| Ahli | Warna |
|---|---|
| Pertama | ungu `#7440c9` |
| Kedua | hijau `#00856b` |
| Ketiga | oren tua `#c0560a` |
| Keempat dan seterusnya | lima lagi warna dalam `src/lib/ahli.ts`, kemudian berulang |

Tiga warna pertama sudah disemak supaya boleh dibezakan oleh orang yang buta warna. Nama sentiasa ditulis di sebelah warna, jadi warna bukan satu-satunya petunjuk. Warna dikira bagi setiap kalendar, jadi orang yang sama boleh dapat warna lain dalam kalendar lain. Acara peribadi guna warna pertama kalau belum masuk mana-mana kalendar.

## Skrin Bulan

```
┌───────────────────────────────────┐
│           [Ayah]  Sarapan         │
│ (gambar)  Disember                │
│           2026      ( Hari ini )  │
├───────────────────────────────────┤
│  <    Jamadilakhir – Rejab 1448 > │
├───────────────────────────────────┤
│ Isn          7    14    21    28  │
│ Sel    1     8    15   [22]   29  │
│ Rab    2     9    16    23•   30  │
│ Kha    3    10    17    24•   31  │
│ Jum    4    11    18   (25)•      │
│ Sab    5    12    19    26•       │
│ Ahd    6    13    20    27•       │
├───────────────────────────────────┤
│ 23-27  Bercuti  [Ayah] [Mak]      │
│ (25)   Krismas                    │
│            ( Tetapan )            │
├───────────────────────────────────┤
│  bulan     (+)     tahun   tukar  │
└───────────────────────────────────┘
[22] hari ini  (25) cuti umum  •  pelekat acara
```

**Kepala:** nama orang itu atas label potongan kertas, dalam warnanya sendiri dan senget sedikit. Tekan label untuk ke Tetapan. Kalau ada dua kalendar atau lebih, nama kalendar yang sedang dibuka ditulis di sebelahnya. Yang belum masuk kalendar tak nampak label. Butang "Hari ini" keluar bila tengok bulan lain.

**Menu bawah:** icon sahaja, dengan butang + biru yang bulat. Icon keempat, penukar kalendar, hanya ada kalau phone itu ada dua kalendar atau lebih.

Kalau bulan ada enam minggu, hari terakhir mengisi ruang kosong di lajur minggu pertama, macam kalendar kuda. Sebulan penuh muat pada skrin 360 x 740 tanpa skrol.

| Bahagian | Rupa |
|---|---|
| Tarikh | Nombor besar, tarikh Islam kecil di bawahnya |
| Awal bulan Islam | Tulisan tebal, contohnya `1 Rej` |
| Sabtu dan Ahad | Nama hari dan nombor merah |
| Cuti umum | Nombor putih atas bulatan merah lukisan tangan; nama ada dalam senarai |
| Cuti sekolah | Jalur kuning turun ke bawah |
| Ramadan dan Syawal | Tarikh Islam jadi kapsul: hijau dengan tulisan putih untuk Ramadan, oren dengan tulisan hitam untuk Syawal. Petaknya sendiri tak diwarnakan, supaya tak bertindih dengan jalur kuning. Nama bulan Islam di antara anak panah guna kapsul yang sama. Dalam Tahun, garisan pendek di bawah nombor. Dikira sendiri untuk setiap tahun; ditutup bersama suis Tarikh Islam |
| Hari ini | Bulatan biru lukisan tangan |
| Ada acara | Pelekat ikut jenis aktiviti dan warna orang yang ikut, dengan tali kalau beberapa hari |
| Hari gaji atau pencen | Titik kelabu |
| Hari keputeraan negeri | Bendera kecil di atas kanan nombor. Kalau ada acara, bendera turun ke bawah pelekat |
| Perlawanan JDT | Logo JDT kecil sahaja di atas kanan nombor. Perlawanan yang sudah lepas lebih kecil dan pudar, dalam petak dan dalam senarai; hari ini kekal jelas. Kalau ada acara, logo pindah ke kiri. Nama lawan tak ditulis dalam petak |

**Senarai di bawah grid** ada nama penuh setiap cuti dan acara, dengan jubin tarikh di kiri. Acara yang dikongsi ada nama orang yang ikut, dan jubinnya dibahagi ikut warna mereka. Acara beberapa hari menyebut kedua-dua hujung: "Rab 23 hingga Ahd 27 Dis (5 hari)". Gambar pertama acara ada di kanan.

**Gerak tangan**
- Tekan tarikh: buka butiran hari.
- Tekan lama 0.6 saat pada tarikh yang ada isi: keluar buih ringkas.
- Swipe kiri atau kanan: halaman ikut jari, kemudian tukar bulan. Kalau tak cukup jauh, ia balik ke tempatnya.

## Gerak

| Bila | Apa yang bergerak |
|---|---|
| Tukar bulan atau tahun | Halaman lama meluncur keluar, yang baru masuk dari arah yang sama dengan masa: depan dari kanan, belakang dari kiri. Anak panah kekal di tempatnya |
| Bulan ke Tahun | Tahun masuk dari kanan, Bulan dari kiri, ikut susunan menu |
| Buka dan tutup helaian | Naik dari bawah, turun semula |
| Isi helaian bertukar, contohnya butiran ke borang | Isi baru masuk dari kanan; helaian tak ditutup |
| Tekan mana-mana butang | Mengecil sedikit dan melantun |
| Gambar bulan, buih dan icon menu | Timbul atau melompat sekali |
| Acara berjaya disimpan atau dikemas kini | Skrin malap sedikit, helaian kalendar tarikh itu jatuh di tengah, pelekat dan cop hijau ditampal, reben nama warna ahli terbentang, dan reben kertas terpercik sekali. Selepas 2.8 saat, atau bila orang menekan di mana-mana, helaian itu terbang masuk ke tarikhnya. Popup tak menerima tekan, jadi app di bawahnya terus boleh diguna. Kalau tarikhnya tak nampak, popup pudar di tempatnya |
| Tekan lama pada tarikh yang ada isi | Gelang hitam berputar mengelilingi nombor sehingga penuh, kemudian tarikh itu duduk dalam bulatan kertas putih di bawah buih. Petak dan jalur kuning tak membesar |

Setiap gerakan bawah setengah saat dan tak menghalang tekan seterusnya. Popup simpan siap terbentang dalam kira-kira satu saat. Kalau phone ditetapkan untuk kurangkan gerakan, semua animasi ditutup.

## Skrin lain

- **Tahun:** satu bulan sebaris, selebar skrin.
  - Atas: anak panah kecil di sebelah angka tahun, dan butang "Cuti panjang".
  - Dua belas butang pendek untuk melompat ke satu bulan. Titik merah di bawah nama bulan ialah bilangan hari cuti umumnya.
  - Setiap bulan ada nama hari Isn hingga Ahd di kiri dan garisan halus bagi setiap baris, supaya mata tak tersasar. Cuti umum dalam bulan itu disenaraikan di bawah gridnya. Tekan bulan untuk membukanya.
  - Acara sendiri tak ditunjuk di sini.
  - Tekan icon Tahun sekali lagi untuk balik ke atas.
- **Butiran hari:** setiap acara dalam satu tiket: pelekat, nama dan siapa yang ikut di atas garisan koyak, kemudian tarikh mula dan tamat yang disambung tali, masa, tempat, rujukan, kemudian Ubah dan Padam. Cuti dan tarikh Islam disebut juga. Perlawanan JDT ada tiket sendiri berwarna biru JDT: logo, pertandingan, lawan, masa Malaysia dan stadium, tanpa Ubah atau Padam. Butang "Tambah pada tarikh ini" di bawah.
- **Tambah:** lihat "Borang Tambah" di bawah. Padam perlu tekan dua kali. Pilihan ulang tiada dalam borang; acara berulang yang lama kekal berulang, dan ulangan pada 29, 30 atau 31 jatuh pada hari terakhir kalau bulan itu lebih pendek.
- **Tetapan:** dibuka dengan butang di hujung bawah skrin Bulan, atau dengan menekan label nama. Di atas ada satu baris bagi setiap kalendar, contohnya "Keluarga, 3 ahli", dan butang "Masukkan kod". Tekan baris itu untuk masuk ke halaman kalendar: QR, senarai ahli dan keluar. "Kalendar baru" hanya keluar pada phone yang dibenarkan. Di bawahnya, suis untuk tarikh Islam, cuti sekolah, perayaan (termasuk keputeraan negeri), cuti panjang, hari gaji, hari pencen dan perlawanan JDT.
- **Kalendar yang dikongsi (dalam Tetapan):**
  - Hanya phone yang ditanda oleh orang yang jaga server nampak "Kalendar baru" (keputusan 23 Disember 2026: dua phone sahaja), dan server menolak yang lain. Tanda itu ikut phone, bukan nama. Admin kalendar tak boleh memberinya. Orang lain hanya nampak "Masukkan kod".
  - Phone yang ditanda tekan "Kalendar baru", isi nama kalendar dan namanya sendiri, kemudian terus sampai ke QR jemputannya. Pelekat di atas borang bertukar ikut nama yang ditaip. Yang lain scan QR, tekan link yang dihantar, atau taip kod 8 huruf. Tiada email atau password.
  - Semua ahli boleh tengok, tambah, ubah dan padam acara yang dikongsi.
  - Orang yang menambah acara boleh menanda sesiapa yang ikut, contohnya Ayah dan Mak. Mereka berkongsi satu acara dan tarikh yang sama, bukan salinan. Kalau orang yang menambah tak ikut, butiran hari menyebut "Ditambah oleh ...".
  - Kiraan cuti seterusnya disebut pada cuti itu dalam senarai di bawah grid.
  - Orang yang membuat kalendar ialah admin: boleh buat QR baru, buang ahli dan jadikan orang lain admin.
  - QR jemputan keluar terus bila halaman kalendar dibuka, dan hanya admin nampak. Tiketnya dalam warna orang yang menjemput: QR atas lembar kertas, garisan koyak, kemudian kod dan masa tamat, tanpa ayat lain. QR, link dan kod ialah kod yang sama, tamat selepas 1 jam, dan ditukar bila ada ahli dibuang. Membuka halaman itu membuat kod baru kalau yang lama sudah tamat. Kalau ia tamat semasa halaman terbuka, butang "Tunjuk QR" membuat yang baru.
  - QR jemputan boleh discan dengan kamera phone atau scanner dalam app, termasuk dari gambar.
  - Acara lama tak dikongsi tanpa ditanya. Setiap acara baru ada pilihan "Kongsi dengan" nama kalendar itu, ditanda secara default bila sudah masuk.
  - Tanpa internet, perubahan disimpan dalam phone dan dihantar kemudian. Kalau dua orang mengubah acara yang sama, yang terakhir sampai dipakai.
  - Bila keluar atau dibuang, acara yang sudah ada kekal dalam phone itu.
- **Beberapa kalendar:** satu phone boleh ada sampai lima kalendar, contohnya Keluarga dan Sarapan.
  - Icon di hujung menu bawah menukar kalendar. Icon itu dipilih daripada nama kalendar, dengan rumah untuk Keluarga. Pilihan terakhir diingat.
  - **Semua** menunjukkan acara setiap kalendar sekali, dan setiap acara dilabel dengan nama kalendarnya. Acara peribadi hanya ada di sini.
  - Acara baru masuk ke kalendar yang sedang dibuka, dan tajuk borang menyebutnya: "Tambah: Sarapan". Dalam Semua, + meminta satu kalendar dipilih dahulu.
  - Acara tak boleh dipindahkan antara kalendar.
  - Setiap kalendar ada ahli, kod dan admin sendiri. Phone memegang pas berasingan bagi setiap satu, dan server hanya memberi isi kalendar yang pasnya betul. Ahli satu kalendar tak tahu kalendar lain wujud.
  - Borang memberitahu kalau tarikh itu sudah ada acara lain.
  - **Bertembung** disebut dalam Semua kalau masa dua acara kurang dua jam jaraknya, atau salah satunya makan beberapa hari. Hanya acara yang orang itu sendiri ikut dikira, dan hanya dia yang nampak.
  - Orang yang ada satu kalendar sahaja tak nampak semua ini; appnya sama seperti dahulu.
- **Borang Tambah:** dari atas ke bawah:
  - **Aktiviti**, dengan dua icon dalam kotak yang sama: tampal mesej dan scan kad.
  - **Dari** dan **Sampai** sebagai dua lembar, supaya hari dan tarikh kedua-duanya nampak. Butang − dan + menambah atau mengurangkan hari. Tekan lembar untuk memilih tarikh pada kalendar kecil. Bila Dari berubah, Sampai ikut supaya tempohnya kekal.
  - **Siapa ikut?** satu butang bagi setiap ahli. Hanya ada kalau acara itu dikongsi dan kalendarnya ada lebih daripada seorang.
  - **Masa**, **Tempat** dan **Rujukan** sebagai tiga jubin. Setiap satu membuka halaman kecil dengan satu butang **Siap** di atas, supaya ia tak tersorok di belakang papan kekunci. Yang sudah diisi jadi baris penuh yang menunjukkan isinya. Rujukan mengandungi gambar dan nota.
  - **Tempat** ditaip sendiri, dengan butang "Buka di Google Maps" untuk menyemak lokasi sebelum disimpan.
  - Butang Simpan sentiasa nampak di bawah.
- **Tampal mesej:** mesej WhatsApp yang disalin dibaca dalam phone, dan borang yang sama terus terisi. Boleh juga ditampal terus dalam kotak Aktiviti.
  - Nota hanya menyimpan butiran penting yang tiada tempat lain dalam borang: RSVP, nombor telefon, pakaian, tema, barang yang perlu dibawa, dan paling banyak dua link. Mesej asal tak disalin.
  - Faham format jemputan biasa (nama dipisah & atau emoji hati, alamat beberapa baris) dan ayat santai seperti "esok" dan "Sabtu ni".
  - Link dalam mesej hanya dibuka kalau ada butiran yang tiada dalam mesej itu.
  - "Pukul 8" tanpa pagi atau malam dibiarkan kosong, bukan diteka. Kalau tiada butiran langsung, ia memberitahu.
- **Roda masa:** tiga lajur yang dipusing dengan jari, ditekan, atau anak panah papan kekunci. Baris kuning ialah pilihan. Minit setiap 5.
- **Gambar:** dalam Rujukan ada "Ambil gambar" (buka kamera terus) dan "Pilih gambar" (dari phone). Dikecilkan sebelum disimpan (bawah 500 KB). Tekan gambar untuk besarkan, leret untuk gambar lain.
- **Scan:** dibuka dari icon dalam kotak Aktiviti. Kamera terus hidup dan mencari QR. Di bawahnya ada "Ambil gambar kad" dan "Pilih gambar dari phone", contohnya kad dari WhatsApp.
  - QR acara: isi borang terus.
  - QR link: server buka link itu dan cari butiran. Link disimpan dalam nota.
  - Gambar kad: tulisan dibaca dalam phone; gambar kad tak dihantar ke mana-mana. Kali pertama perlukan internet untuk muat turun pembaca (kira-kira 5 MB).
  - QR DuitNow: diberitahu itu QR bayaran, bukan jemputan.
  - Borang keluar dengan kotak kuning yang menyebut apa yang tak jumpa. Tiada apa disimpan sebelum tekan Simpan. Tarikh yang tak jumpa dibiarkan kosong, bukan diteka.
  - Nama pada tulisan hiasan mudah tersalah baca, jadi orang diminta menyemaknya.
- **Tahun tanpa data:** kalendar masih keluar, dengan ayat "Data cuti 2028 belum ada."
- **Butang kembali phone:** menutup helaian atau buih dahulu, bukan terus keluar dari app.

## Gaya

- Latar putih, tenang dan mudah dibaca. Bukan krim atau pastel, dan jangan flashy.
- Satu gambar besar potongan kertas setiap bulan: beg sekolah, limau, ketupat, kopi, teratai, durian, kucing, bunga raya, wau, pelita, payung, pantai.
- Nombor sentiasa paling besar pada setiap tarikh.
- Tulisan: Rubik untuk semua. Mali hanya pada nama bulan, label nama, angka tahun dan tajuk tiket. App ikut saiz tulisan phone, dan disemak sampai 200%.
- Bendera negeri dilukis ringkas untuk saiz kecil. Jata Kedah dan Kelantan dipermudahkan.

| Guna | Warna |
|---|---|
| Tulisan dan garisan | `#2b252a` |
| Tarikh Islam dan butiran | `#575157` |
| Cuti umum, Sabtu dan Ahad | `#c8141c` |
| Cuti sekolah | `#ffeb8f` |
| Hari ini dan butang utama | `#1257b0` |
| Ramadan | `#0a7d42` |
| Syawal | `#ff9d1c` |

## Data

| Data | Sumber | Status |
|---|---|---|
| Cuti umum 2027 | [Jadual JPM, salinan FMM](https://www.fmm.org.my/uploads/files/fmm/20260828_144306_GI15%20-%202027%20Public%20Holiday%20National%20&%20State%20-%2027%20Aug.pdf) | Rasmi; cuti ganti dikira ikut nota jadual |
| Keputeraan Sultan, Raja dan TYT 2027 | Jadual JPM yang sama | Rasmi |
| Cuti sekolah | Laman yang memetik Kalendar Akademik KPM | Surat asal belum disemak |
| Hari gaji 2027 | Tiga laman yang memetik jadual JANM, [contoh](https://www.pendidik2u.my/tarikh-pembayaran-gaji-penjawat-awam-2027/) | Ketiga-tiganya sama |
| Hari pencen 2027 | [Satu laman](https://ecentral.my/tarikh-bayaran-pencen-2027/) | Belum disemak dengan JPA |
| Perlawanan JDT | MFL (Liga Super, Piala FA, Piala Malaysia), AFC (ACL Elite), ASEAN United (Shopee Cup) | Rasmi; disemak dua kali sehari oleh `server/bola.py`. Tarikh final Piala FA dari MFL, lawan dari [Bernama](https://bernama.com/en/news.php?id=2631779); masa dan stadium belum diumumkan |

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
| 22 Dis 2026 | Reka semula: lembar kalendar, reben ahli dan kepala kuning. Bentuk krayon dan tulisan tangan Mali dibuang |
| 22 Dis 2026 | Minggu bermula Isnin; Sabtu dan Ahad dibezakan warnanya |
| 22 Dis 2026 | Setiap ahli ada warna tetap; pilihan warna sendiri dibuang. Warna pilihan pada acara lama tak digunakan lagi |
| 22 Dis 2026 | Satu acara boleh dikongsi beberapa ahli melalui "Siapa ikut?" |
| 22 Dis 2026 | Borang Tambah dipermudahkan: dua lembar tarikh, dan butiran lain dalam baris yang tertutup. "Gambar" jadi "Rujukan" |
| 22 Dis 2026 | Tampal dan Scan jadi icon dalam kotak Aktiviti; menu bawah tinggal tiga. Tetapan pindah ke atas |
| 22 Dis 2026 | Mesej yang ditampal tak disalin ke Nota; hanya butiran penting disimpan |
| 22 Dis 2026 | Rupa kalendar asal dikembalikan untuk Bulan dan Tahun: latar putih, tajuk Mali, bulatan lukisan tangan. Fungsi, borang, warna ahli dan susunan minggu daripada reka semula dikekalkan |
| 22 Dis 2026 | Bahagian atas skrin Bulan dikecilkan jadi satu baris: nama, gambar bulan dan Tetapan. Tarikh besar dibuang kerana hari ini sudah dibulatkan dalam grid |
| 22 Dis 2026 | Masa, Tempat dan Rujukan jadi jubin dengan halaman sendiri dan butang Siap. |
| 22 Dis 2026 | Reben ahli diganti dengan satu titik sehari, dan petunjuk warna di bawah grid dibuang, kerana grid nampak semak |
| 22 Dis 2026 | Titik diganti dengan pelekat ikut jenis aktiviti, dan tali untuk acara beberapa hari. Kad acara jadi tiket: pelekat dan nama di atas, garisan koyak, kemudian tarikh mula dan tamat yang disambung tali |
| 22 Dis 2026 | Cadangan tempat semasa menaip dibuang: servis percuma Photon tak dijamin hidup dan hanya untuk carian sekali-sekala |
| 23 Dis 2026 | Satu phone boleh ada beberapa kalendar. Setiap kalendar ada pas sendiri, bukan satu akaun untuk semua |
| 23 Dis 2026 | Penukar kalendar di hujung menu bawah, hanya bila ada dua kalendar atau lebih |
| 23 Dis 2026 | Hanya phone ayah boleh buat kalendar baru (kemudian ditambah satu phone lagi) |
| 23 Dis 2026 | Jemput melalui QR dalam bentuk tiket. QR, link dan kod tamat selepas 1 jam, bukan 7 hari |
| 23 Dis 2026 | Borang tiada pilihan kalendar; orang mesti masuk kalendar itu dahulu |
| 23 Dis 2026 | Baris sapaan, suria dan icon Tetapan di atas dibuang. Nama jadi label potongan kertas di atas nama bulan, dan potongan kertas kuning di belakang nama bulan dibuang |
| 23 Dis 2026 | Menu bawah icon sahaja, tanpa tulisan |
| 23 Dis 2026 | Tahun disusun semula: satu bulan sebaris, nama hari penuh, garisan setiap baris dan senarai cuti di bawah setiap bulan |
| 23 Dis 2026 | Perlawanan JDT masuk sendiri dalam kalendar. Petak tunjuk logo sahaja; lawan siapa keluar bila tarikh ditekan. Jadual ini lapisan berasingan macam cuti, bukan acara keluarga |
| 23 Dis 2026 | Pasukan bola jadi satu tetapan (`server/pasukan.json`), supaya senang ditukar. Satu pasukan pada satu masa |
| 23 Dis 2026 | Ahli dan QR pindah dari Tetapan ke halaman kalendar masing-masing, walaupun phone itu ada satu kalendar sahaja. Tekan kalendar itu dan QR terus keluar |
| 23 Dis 2026 | Ayat pengisi dibuang dari semua skrin |
| 23 Dis 2026 | "Kalendar baru" ada halaman sendiri, dan hanya keluar pada dua phone |
| 23 Dis 2026 | Logo JDT dikecilkan, dan pudar selepas hari perlawanan |
| 23 Dis 2026 | Popup simpan jadi helaian kalendar yang terbang ke tarikhnya; tekan lama guna gelang dan bulatan, bukan petak. Logo JDT yang sudah lepas dikecilkan lagi, pelekat dan bendera dalam petak dibesarkan sedikit |
