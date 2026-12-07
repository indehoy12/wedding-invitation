# Sistem Undangan Pernikahan Digital dan Check-in Tamu
Halaman: `/admin.html` (admin, menu bercabang: Beranda, Tamu, Acara, Pesan, Petugas, Sistem; alamat seperti `/admin.html#/tamu/daftar`), `/scan.html` (usher/admin), `/u/{slug}` (tamu), `/c/{token}` (QR dipindai kamera biasa).
## Setup
1. Firebase Console: buat proyek, aktifkan Firestore (mode produksi, pakai `firestore.rules` = tolak semua) dan Authentication (Email/Password).
2. Isi `public/config.js` dengan konfigurasi web app Firebase.
3. Netlify > Environment variables: `FIREBASE_SERVICE_ACCOUNT` (isi JSON service account, satu baris), `TOKEN_SECRET` (string acak panjang, jangan diganti setelah QR dicetak), opsional `EVENT_ID`.
4. `npm install`, lalu buat admin pertama: `FIREBASE_SERVICE_ACCOUNT='...' node scripts/make-admin.js email sandi "Nama"`.
5. Deploy ke Netlify (git push atau `netlify deploy --prod`). Uji lokal: `netlify dev`.
6. `npm run check` memastikan tidak ada alert/confirm/prompt (UAT-12).
## Catatan
- Semua akses data lewat fungsi server (`netlify/functions/api.js`); aturan Firestore menolak akses klien langsung.
- Token QR = HMAC(TOKEN_SECRET, id:versi); hanya hash-nya disimpan. Buat ulang token mencabut yang lama.
- Check-in memakai transaksi Firestore dan `opId` (mengulang saat sinyal putus tidak mencatat ganda).

## Fitur tambahan
- Impor `.csv/.xlsx`, ekspor Excel, aksi massal (centang tamu), unduh semua QR (ZIP) dan kartu QR cetak (PDF) di tab Tamu.
- Galeri, kisah, musik latar, dan teks terima kasih diatur di tab Pengaturan (file foto/musik taruh di `public/assets/`).
- App Check: isi `appCheckKey` di `public/config.js` (reCAPTCHA v3), aktifkan di Firebase Console, set env `APPCHECK=1`.
- Batas percobaan login ditangani bawaan Firebase Authentication.

## Fase 4
- Offline: `/scan.html` bisa dipasang (PWA). Data tamu disimpan di perangkat usher saat online; saat sinyal putus, QR dicocokkan lokal dan check-in diantrekan, lalu dikirim otomatis (aman dari ganda lewat opId). Buka halaman pemindai sekali dengan internet sebelum acara.
- Foto verifikasi: butuh Firebase Blaze + Cloud Storage. Set env `STORAGE_BUCKET` (mis. `proyek.appspot.com`). Admin unggah foto referensi lewat Aksi tamu; usher mengambil foto saat check-in.
- Terima kasih: tab Tamu > "Terima kasih berikutnya" membuka WhatsApp untuk tamu yang hadir dan menandainya.

## Tes
`npm test` (unit: slug, nomor WA, validasi, penetral rumus ekspor) dan `npm run check` (tanpa alert/confirm/prompt). Uji manual UAT-01..19 dan gladi lokasi tetap perlu dilakukan.

## Bahasa
Teks halaman tamu ada di `public/assets/i18n.js` (kamus `I18N`). Bahasa Inggris aktif lewat tombol EN/ID di pojok undangan atau `?lang=en` pada link. Di templat WhatsApp pakai `{link_en}` untuk link berbahasa Inggris. Menambah bahasa: salin blok `en` dan ganti kode serta terjemahannya. Admin dan pemindai tetap berbahasa Indonesia, sesuai PRD v1.

## Fase 5
- **Pembatas laju** kini di Firestore (koleksi `rl`, jendela 1 menit): 90/menit per IP untuk halaman tamu, 600/menit per akun staf. Gagal-buka bila Firestore bermasalah. Aktifkan TTL Firestore pada `rl`, bidang `exp`. Biaya: satu transaksi per permintaan.
- **Daftar hadir cadangan**: Tamu > "Cetak daftar hadir" (PDF A4, urut nama/meja/kategori, bisa per sesi).
- **Log**: tab Log (siapa, kapan, apa; filter pengguna, aksi, tanggal, cari; ekspor CSV). Mencatat check-in dan juga aksi admin (ubah/hapus tamu, impor, token, pengaturan, ucapan, staf, anonimkan). Aksi admin baru tercatat sejak versi ini.
- **Foto**: Aksi tamu > "Lihat foto verifikasi" (referensi dan saat check-in). Filter foto di tab Tamu. "Anonimkan data" kini juga menghapus foto di Storage.
- **Layar sambutan**: `/layar.html` di monitor besar, login akun usher/admin. Menampilkan nama dan meja saat check-in.
- **Pratinjau**: Aksi tamu > "Pratinjau undangan", atau Pengaturan > "Pratinjau" (memakai isian yang belum disimpan). Tidak menandai undangan "dibuka" dan tidak menyimpan RSVP/ucapan.
- **Persetujuan ucapan**: Pengaturan > "Ucapan tamu". Ucapan menunggu muncul di tab Ucapan.
- **Sesi Akad/Resepsi**: kolom "Diundang ke sesi" per tamu (kolom `Sesi` di impor; kosong = semua). Tamu hanya melihat acaranya. Usher memilih "Sesi bertugas" di pemindai, tamu sesi lain ditolak (admin bisa override). Tiap acara punya `id` otomatis; jangan diubah di JSON.
- **Panduan usher**: `/panduan.html` (tersedia offline).
- **Perbaikan**: bila App Check aktif, halaman admin dan pemindai salah menganggap koneksi putus. Header App Check kini hanya untuk endpoint undangan.
- Penyiapan uji: `scripts/seed-demo.js`, `docs/UAT.md`.

## Tes
`npm test`: unit, API (Firestore tiruan), dan UI (jsdom).

## Fase 6
- **Daftar persiapan** di Ringkasan: empat langkah dihitung otomatis (data acara, tamu, undangan terkirim, akun usher) dan empat dicentang manual (QR, uji offline, daftar hadir cadangan, gladi). Tersimpan di acara.
- **Mode hari-H** di Ringkasan: angka besar orang masuk, jatah belum dipakai, tamu hadir, RSVP belum datang, per sesi.
- **Form acara** berisi isian biasa (nama, tanggal dan jam, tempat, peta; bank, nomor, nama), bukan JSON. Zona waktu WIB/WITA/WIT dan batas RSVP memakai pemilih tanggal. Jam disimpan lengkap dengan offset zona.
- **Pencarian langsung**: admin (Tamu: nama, instansi, kategori, meja, nomor; tanpa aksen, banyak kata, sorot kata cocok, "Tampilkan lagi" untuk lebih dari 300 tamu, kolom cari tidak hilang fokus), Log (menyaring baris saat mengetik), dan pemindai (dari data lokal, tanpa biaya baca Firestore, berfungsi offline; Enter membuka hasil teratas).
- **Pemindai**: penanda Online/Offline dengan jam data terakhir, penghitung perangkat ini dan total masuk, data tamu diperbarui otomatis tiap 2 menit, layar sukses menutup sendiri (2 detik), tamu dadakan bisa diantrekan saat offline (`opId` mencegah ganda).
- **Pengingat RSVP**: tombol di Tamu membuka WhatsApp bagi tamu yang sudah diundang, bernomor, dan belum menjawab; ditandai agar tidak diulang.
- **Reset data gladi** (Pengaturan, ketik RESET): menghapus check-in, voucher terpakai, RSVP, ucapan, log, foto check-in, dan tamu dadakan. Daftar tamu, QR, dan pengaturan tetap.
- Batas laju halaman tamu kini 240/menit per IP (ubah lewat env `RL_PUBLIC`), karena banyak tamu seluler berbagi IP.

## Tampilan (revisi desain)
- Halaman staf (admin, pemindai, layar sambutan, panduan) memakai `public/assets/app.css`: sidebar hijau tinta, aksi utama hijau zamrud, kuning/merah hanya untuk peringatan. Font Plus Jakarta Sans (di-host sendiri, `public/assets/fonts/`). Variabel warna ada di `:root` pada `app.css`.
- Halaman tamu (`u.html`, `c.html`, `preview.html`) tetap memakai `style.css` (gading, anggur, emas).
- Admin dipecah per halaman: `admin.js` (kerangka, menu, Ringkasan, hari-H), `admin-guests.js`, `admin-event.js`, `admin-sys.js`. Tiap halaman Acara menyimpan bagiannya sendiri dan memberi tahu bila ada isian belum disimpan.
- Tambah tamu: tempel daftar (urutan kolom bebas; nomor WhatsApp, jumlah, dan "Meja A1" dikenali otomatis), unggah Excel/CSV, atau satu per satu.
- Pemindai: kamera di atas, pencarian dan riwayat di bawah (di layar lebar berdampingan). Bila kamera tidak aktif, tampil tombol "Aktifkan kamera" dan pencarian tetap bisa dipakai.

## Kecepatan (revisi)
- Halaman admin tampil dari data sesi (sessionStorage) lebih dulu lalu diperbarui di belakang layar; saat belum ada data tampil kerangka pemuatan, bukan teks "Memuat" yang diam.
- Excel, ZIP, dan PDF (xlsx, jszip, jspdf) dimuat hanya saat tombolnya dipakai (`lib()` di `core.js`); Excel dimuat diam-diam 5 detik setelah halaman siap.
- `stats` memakai kueri agregasi Firestore (hitung/jumlah), bukan membaca semua dokumen tamu tiap 10 detik. Bila agregasi gagal, otomatis memakai cara lama dan mencatat "stats agregasi gagal" di log fungsi Netlify.
- `sw.js` hanya menangani halaman pemindai dan berkas offlinenya; admin, undangan, dan skrip Google tidak lagi lewat service worker (sumber galat CSP di konsol). CSP kini mengizinkan `apis.google.com` yang dipakai Firebase Auth.
- Catatan kuota: `boot` (daftar tamu) masih membaca semua dokumen tamu setiap halaman admin dibuka atau dimuat ulang. Untuk 1.000 tamu itu 1.000 baca per muat; paket gratis Firebase (Spark) dibatasi 50.000 baca per hari.
