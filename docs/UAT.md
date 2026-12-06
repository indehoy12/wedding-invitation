# Uji coba dengan Firebase sungguhan

Bagian ini belum bisa dikerjakan dari sisi penyusun: butuh proyek Firebase dan perangkat nyata. PRD tidak ikut di zip, jadi nomor UAT-01..19 di bawah belum dipetakan. Pakai daftar ini sebagai pelengkap, lalu cocokkan ke nomor PRD.

## Persiapan
1. Proyek Firebase terpisah (atau `EVENT_ID=uji` di proyek yang sama). Netlify: `FIREBASE_SERVICE_ACCOUNT`, `TOKEN_SECRET`, `EVENT_ID=uji`, `STORAGE_BUCKET` bila uji foto.
2. `FIREBASE_SERVICE_ACCOUNT='...' EVENT_ID=uji TOKEN_SECRET=... node scripts/seed-demo.js` (1 admin, 2 usher, 30 tamu, 2 sesi).
3. Firestore: aktifkan kebijakan TTL pada koleksi `rl`, bidang `exp`.
4. Siapkan 2 ponsel (satu iOS bila ada), 1 monitor/TV.

## Risiko utama, uji berurutan
- **CSP**: buka admin, scan, layar, pratinjau, undangan dengan konsol browser terbuka. Tidak boleh ada "Refused to ...". Pratinjau memakai iframe, maka `frame-src 'self'` wajib ada.
- **Kamera**: pindai QR dari layar lain di Chrome Android dan Safari iOS. Uji senter, kamera belakang, izin ditolak.
- **Transaksi check-in**: dua usher memindai QR yang sama bersamaan (jatah 1). Hanya satu berhasil.
- **Offline**: buka scan.html online, matikan data, pindai 3 tamu, nyalakan lagi. Antrean 0 dan tidak ada catatan ganda di Log.
- **Sesi**: pos Akad memindai tamu Resepsi. Harus ditolak.
- **Layar sambutan**: buka /layar.html di monitor, check-in dari ponsel, nama dan meja muncul kurang dari 5 detik.
- **Pembatas laju**: kirim 100 permintaan/menit ke /api/invitation/... dari satu IP. Ke-91 dan seterusnya mendapat 429, dan hitungan terlihat di koleksi `rl`.
- **Foto**: usher mengambil foto verifikasi, admin melihatnya lewat Tamu > Daftar tamu > Aksi > Lihat foto verifikasi.
- **Cetak**: Tamu > QR dan cetak, cetak di kertas A4, cek keterbacaan.
- **Anonimkan**: foto di Storage ikut terhapus.

## Tambahan fase 6
- **Pencarian langsung**: di pemindai, matikan data, ketik "hend" lalu "bank hendra". Hasil muncul tanpa jeda dan tanpa pesan galat.
- **Tamu dadakan offline**: catat satu tamu dadakan saat offline, nyalakan sinyal. Tepat satu tamu baru di daftar, tidak ganda.
- **Form acara**: ubah jam Resepsi, simpan, buka undangan tamu. Jam tampil sesuai zona waktu yang dipilih.
- **Persiapan dan hari-H**: centang item manual, muat ulang halaman admin, centang tetap. Mode hari-H terbaca dari 2 meter di ponsel.
- **Reset gladi**: setelah gladi, jalankan Reset data gladi. Ringkasan kembali 0 hadir, tamu dadakan hilang, QR tamu lama tetap berlaku.
- **Pengingat RSVP**: tekan 3 kali berturut-turut, tiap kali tamu berbeda.
