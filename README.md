# TaskMate 1.39.2 Smart Retail Operations

TaskMate memakai Capacitor Android 8 dan Supabase. Package ID Android `com.taskmate.reminder`. Pekerjaan utama tetap berada di modul tugas, shift, jadwal, Sadar Rak, Sisir Harga, Map Do It, dan galeri.

Untuk instalasi database baru, pembuatan Admin pertama, deployment Edge Function, dan rilis signed APK, ikuti PETUNJUK.txt pada paket TaskMate_V1_39_1.zip. Dokumen versi terdahulu menyimpan riwayat dan menggunakan konfigurasi versi sebelumnya.

## Pengembangan

Gunakan Node.js 22 atau lebih baru dan Java 21. Jalankan `npm ci`, lalu `npm run android:init` untuk membuat project Android. Gunakan `npm run android:sync` untuk sinkronisasi setelah platform dibuat.

Browser memuat vendor Supabase dari source lokal. Modul Excel, PDF, dan ZIP dimuat saat dipakai. Web membutuhkan HTTPS untuk kamera dan worker. APK tidak menjalankan service worker.

## Data dan sinkronisasi

Antrean IndexedDB dipisah per akun. Foto menyimpan blob sampai Storage dan catatan database terkonfirmasi. Perubahan checklist dan status memakai versi terbaru dari server. Jika versi berubah, buka pekerjaan, periksa kondisi server, dan ulangi perubahan jika masih diperlukan.

Publishable key di config.js digunakan oleh browser. Secret Auth Admin hanya berada pada lingkungan Edge Function Supabase.
