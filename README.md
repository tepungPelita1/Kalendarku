# Kalendarku

Kalendar dinding Malaysia dalam phone. Tiada iklan.

**Status:** app sudah hidup di server sendiri. Belum dicuba pada phone sebenar.

Rupa, fitur dan keputusan terkini ada dalam [`DESIGN.md`](DESIGN.md).

## Jalankan

Perlukan Node 22.

```sh
npm install
npm run dev      # semasa mengubah kod
npm run build    # hasilkan dist/, termasuk service worker untuk offline
npm run preview  # tengok hasil build
npm test         # ujian kiraan tarikh, cuti dan acara
npm run e2e      # ujian dalam Chrome pada saiz phone; jalankan build dahulu
```

## Yang sudah ada

- Tarikh hari ini dan cuti seterusnya di atas
- Cuti umum Johor, Disember 2026 hingga Disember 2027 (merah)
- Cuti sekolah Kumpulan B (kuning)
- Susunan macam kalendar kuda: hari ke bawah, minggu ke kanan
- Tarikh Islam, perayaan, cuti panjang, hari gaji dan pencen kerajaan, semua boleh ditutup
- Butang + untuk tambah acara sendiri, boleh ulang setiap bulan atau tahun (disimpan dalam phone itu sahaja)
- Tekan tarikh untuk butiran, tekan lama untuk tengok acara
- Gambar pada acara (disimpan dalam phone itu sahaja)
- Scan QR atau gambar kad jemputan untuk mengisi acara
- Paparan setahun
- Boleh di-install dan jalan tanpa internet

## Pasang di server

Tulis `SERVER=<nama ssh>` dalam `deploy/.env`, commit semua perubahan, kemudian `bash deploy/deploy.sh`. Skrip menjalankan semua ujian dahulu, dan menghidupkan semula versi lama kalau versi baru tak sihat. Ada dua container: kalendar, dan `server/` yang membuka link dari QR kad (alamat dalaman ditolak). Hanya kalendar yang boleh dicapai, di `127.0.0.1:3030`; letak reverse proxy atau tunnel di hadapannya.

## Tambah data tahun baru

Salin `src/data/cuti-2027.json`, isi tarikh dari jadual rasmi, kemudian tambah fail itu dalam `src/ui/App.tsx` dan `tests/cuti.test.ts`. Ujian menolak tarikh yang mustahil atau salah tahun.

Draf rupa asal ada dalam [`draf/index.html`](draf/index.html).

## Dirancang

1. Kongsi dengan family melalui kod jemputan
2. Reminder

## Sumber tarikh

- Cuti umum 2027: jadual Jabatan Perdana Menteri, [salinan FMM GI/15/2026](https://www.fmm.org.my/uploads/files/fmm/20260828_144306_GI15%20-%202027%20Public%20Holiday%20National%20&%20State%20-%2027%20Aug.pdf). Cuti ganti dikira ikut nota dalam jadual itu.
- Cuti sekolah: laman pendidikan yang memetik Kalendar Akademik KPM. Belum disemak dengan surat siaran asal.
- Hari gaji 2027: tiga laman yang memetik jadual Jabatan Akauntan Negara. Hari pencen 2027: [satu laman](https://ecentral.my/tarikh-bayaran-pencen-2027/) sahaja, belum disemak dengan JPA.

Tarikh yang ikut anak bulan boleh berubah. Semak dengan pengumuman rasmi.
