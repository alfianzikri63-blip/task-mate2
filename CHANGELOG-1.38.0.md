# TaskMate 1.38.0
- Ringkasan shift dengan progres, sisa pekerjaan, tanggal dan akses cepat.
- Status jaringan aktual pada ringkasan, bukan jaminan koneksi Supabase.
- Kamera: cegah penutupan saat upload, pertahankan catatan Map Do It antar render, hentikan stream yang terlambat, cek jaringan dan izin sebelum upload.
- Cache PWA: aset updater, fallback query versi, pembatasan penghapusan cache.
- Thumbnail lazy loading, fokus keyboard dan reduced motion.
- Versi source 1.38.0, versionCode 138000. Metadata APK lama dipertahankan sampai workflow menerbitkan APK baru.
- Tidak ada migrasi database atau perubahan package ID.

## Verifikasi
Node syntax check dan android:prepare-web berhasil. Belum diuji di perangkat, browser, database aktif atau build Gradle. Uji login admin/karyawan, shift 1–3, foto 10 jepretan termasuk Map Do It, putus koneksi saat upload, dan pembaruan APK sebelum produksi. Antrean foto masih dalam memori; offline penuh, deduplikasi transaksi upload, ranking mingguan dan penjadwalan otomatis belum diimplementasikan.
