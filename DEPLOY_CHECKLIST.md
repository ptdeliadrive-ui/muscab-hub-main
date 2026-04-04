# Deployment Checklist for Muscab Hub

Gunakan checklist ini setiap kali siap deploy ke production.

## 1. Verifikasi Build
- [ ] Jalankan `npm install` jika ada dependency baru.
- [ ] Jalankan `npm run build`.
- [ ] Pastikan tidak ada error di build.

## 2. Cek Perubahan Git
- [ ] Jalankan `git status` untuk memeriksa file yang diubah.
- [ ] Hapus atau exclude file sementara/helper yang tidak perlu:
  - `check-materials.js`
  - `migrate_base64.py`
  - `tmp_playwright_check.mjs`
- [ ] Jika file sementara masih diperlukan, pindahkan ke folder terpisah di luar repo.

## 3. Commit yang Bersih
- [ ] Tambahkan perubahan yang dibutuhkan:
  - `git add .`
- [ ] Commit dengan pesan jelas:
  - `git commit -m "Deploy ready: fix Materials loading state and optimize performance"`
- [ ] Push ke branch utama:
  - `git push origin main`

## 4. Pastikan Environment Ready
- [ ] `.env` berisi:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_PUBLISHABLE_KEY`
  - `VITE_ADMIN_EMAILS`
- [ ] Di Vercel dashboard, pastikan environment variables sudah dikonfigurasi.
- [ ] Pastikan bucket Supabase Storage `materials` sudah aktif jika aplikasi memuat file.

## 5. Deploy dengan Script
- [ ] Jalankan deployment menggunakan script bawaan:
  - `./deploy.sh vercel`
- [ ] Atau deploy manual ke Vercel:
  - `vercel --prod`

## 6. Verifikasi Setelah Deploy
- [ ] Buka aplikasi di URL Vercel.
- [ ] Klik menu `Materi` dan pastikan halaman tampil normal.
- [ ] Periksa fitur voting, upload, dan auth.
- [ ] Jika muncul error, buka Vercel logs dan console browser.

## 7. Jika Perlu Optimasi Tambahan
- [ ] Pastikan tidak ada data base64 di `materials.file_data`.
- [ ] Pastikan `FileCard` dan `FileViewer` memuat file dari URL storage.
- [ ] Jalankan `npm run lint` dan `npm run test` bila perlu.

## 8. Catatan Keamanan
- [ ] `service_role` key hanya digunakan untuk skrip migrasi lokal, tidak disimpan di frontend.
- [ ] Pastikan `VITE_SUPABASE_PUBLISHABLE_KEY` hanya untuk client.
- [ ] Pastikan bucket Storage tidak berisi data rahasia atau unpublished.
