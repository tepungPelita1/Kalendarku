# Kalendarku

Kalendar dinding Malaysia dalam phone. Tiada iklan.

**Status:** app sudah hidup di server sendiri. Belum dicuba pada phone sebenar.

Rupa, fitur dan keputusan terkini ada dalam [`DESIGN.md`](DESIGN.md).

## Jalankan

Perlukan Node 22.

```sh
npm install
npm run dev      # semasa mengubah kod
TERBUKA=1 DATA=./data-uji HOST=127.0.0.1 node server/keluarga.mjs  # server keluarga, kalau perlu
npm run build    # hasilkan dist/, termasuk service worker untuk offline
npm run preview  # tengok hasil build
npm test         # ujian kiraan tarikh, cuti dan acara
npm run e2e      # ujian dalam Chrome pada saiz phone; jalankan build dahulu
```

## Yang sudah ada

- Tarikh hari ini, dan berapa hari lagi cuti seterusnya
- Cuti umum Johor, Disember 2026 hingga Disember 2027 (merah)
- Cuti sekolah Kumpulan B (kuning)
- Susunan macam kalendar kuda: hari ke bawah, minggu ke kanan. Minggu bermula Isnin, dan Sabtu Ahad berwarna lain
- Tarikh Islam, perayaan, cuti panjang, hari gaji dan pencen kerajaan, semua boleh ditutup
- Tambah acara sendiri, atau tampal mesej jemputan WhatsApp untuk isi borang
- Ramadan dan Syawal diwarnakan khas
- Hari keputeraan Sultan, Raja dan TYT dengan bendera negeri
- Kongsi acara dan gambar dengan keluarga melalui QR, link atau kod jemputan yang tamat selepas 1 jam, dalam Tetapan. Setiap ahli ada warna tetap, dan satu acara boleh melibatkan beberapa ahli
- Beberapa kalendar dalam satu phone, contohnya keluarga dan kawan sarapan. Setiap satu ada ahli, kod dan pas sendiri, jadi ahlinya tak nampak kalendar yang lain
- Tekan tarikh untuk butiran, tekan lama untuk tengok acara
- Perlawanan JDT dalam Liga Super, Piala FA, Piala Malaysia, ACL Elite dan Shopee Cup, dikemas kini sendiri
- Gambar pada acara
- Scan QR atau gambar kad jemputan untuk mengisi acara
- Paparan setahun
- Boleh di-install dan jalan tanpa internet

## Pasang di server

Tulis `SERVER=<nama ssh>` dalam `deploy/.env`, commit semua perubahan, kemudian `bash deploy/deploy.sh`. Skrip menjalankan semua ujian dahulu, dan menghidupkan semula versi lama kalau versi baru tak sihat. Ada empat container: kalendar, `server/bola.py` yang menyemak jadual JDT, `server/index.mjs` yang membuka link dari QR kad (alamat dalaman ditolak), dan `server/keluarga.mjs` yang menyimpan acara setiap kalendar dalam volume `kalendarku-data`. Volume itu tak disentuh oleh deploy. Selepas ada phone yang menyertai dua kalendar, jangan pasang semula versi sebelum 23 Disember 2026: server lama hanya kenal satu pas, jadi acara kalendar kedua boleh masuk ke kalendar pertama. **Belum ada backup automatik.** Hanya kalendar yang boleh dicapai, di `127.0.0.1:3030`; letak reverse proxy atau tunnel di hadapannya.

## Jadual JDT

`server/bola.py` (Python) menyemak laman rasmi MFL, AFC dan ASEAN United dua kali sehari dan menulis `bola.json`, yang dibaca oleh app setiap kali dibuka. Kalau satu laman gagal, perlawanan lama dari laman itu dikekalkan dan ia dicuba semula selepas sejam. Tengok keputusannya di server dengan `docker logs kalendarku-bola`.

```sh
pip install -r server/bola.txt
cd server && python -m unittest uji_bola   # ujian
BOLA=../src/data/bola.json python bola.py --sekali      # ambil jadual terbaru ke dalam app
```

`src/data/bola.json` ialah salinan dalam app untuk kegunaan sebelum jadual server sampai. Pasukan, warna dan pertandingan ditetapkan dalam `server/pasukan.json`. Untuk menukar pasukan, minta Claude guna skill [`tukar-pasukan`](.claude/skills/tukar-pasukan/SKILL.md).

## Siapa boleh buat kalendar

Tiada sesiapa, sehingga ditanda di server. Orang lain hanya boleh masuk dengan kod.

```sh
docker exec kalendarku-keluarga node /app/izin.mjs            # senarai ahli dan nombornya
docker exec kalendarku-keluarga node /app/izin.mjs beri 3     # phone ahli nombor 3 boleh buat kalendar
docker exec kalendarku-keluarga node /app/izin.mjs tarik 3    # tarik balik
```

Tanda ikut phone, jadi phone baru perlu ditanda semula. Kalendar yang dibuat atau dimasuki oleh phone itu turut ditanda, jadi untuk menarik balik, tarik setiap baris orang itu yang bertanda BOLEH. Di server baru yang belum ada kalendar, hidupkan servis dengan `TERBUKA=1` untuk membuat kalendar pertama, kemudian hidupkan semula tanpanya.

## Tambah data tahun baru

Salin `src/data/cuti-2027.json`, isi tarikh dari jadual rasmi, kemudian tambah fail itu dalam `src/ui/App.tsx` dan `tests/cuti.test.ts`. Ujian menolak tarikh yang mustahil atau salah tahun.

Draf rupa yang lama ada dalam [`draf/index.html`](draf/index.html).

## Dirancang

1. Reminder
2. Backup data keluarga

## Sumber tarikh

- Cuti umum 2027: jadual Jabatan Perdana Menteri, [salinan FMM GI/15/2026](https://www.fmm.org.my/uploads/files/fmm/20260828_144306_GI15%20-%202027%20Public%20Holiday%20National%20&%20State%20-%2027%20Aug.pdf). Cuti ganti dikira ikut nota dalam jadual itu.
- Cuti sekolah: laman pendidikan yang memetik Kalendar Akademik KPM. Belum disemak dengan surat siaran asal.
- Hari gaji 2027: tiga laman yang memetik jadual Jabatan Akauntan Negara. Hari pencen 2027: [satu laman](https://ecentral.my/tarikh-bayaran-pencen-2027/) sahaja, belum disemak dengan JPA.

Tarikh yang ikut anak bulan boleh berubah. Semak dengan pengumuman rasmi.
