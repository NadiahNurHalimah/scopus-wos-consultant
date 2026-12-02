# Progress Pengembangan Frontend – Scientia Advantage

Dokumen ini memantau status pengembangan antarmuka pengguna (frontend) Scientia Advantage berdasarkan Software Requirements Specification (SRS) versi 1.0 dan kapabilitas backend Express 5 + MySQL.

---

## 1. Status Fitur Target 4A (per 11 November 2026)

| Target | Fitur | Status | Keterangan |
|---|---|---|---|
| **Target G** | **Riwayat Konsultasi** | **SELESAI** | Tab status terstruktur dengan counter jumlah (**Semua**, **Menunggu pembayaran**, **Berjalan**, **Selesai**, **Dibatalkan**) bersumber dari `GET /api/consultations/summary`, kolom pencarian kode atau judul (`?q=`), dan penanda badge pesan belum dibaca (`unread_count > 0` dengan animasi pulsing). |
| **Target H** | **Detail Konsultasi Lengkap** | **SELESAI** | - **Timeline Status**: Menampilkan urutan alur status utama dan riwayat perubahan status (`status_logs`).<br>- **Versi Naskah**: Daftar versi naskah lengkap dengan nama pengunggah dan tanggal, serta unduhan ber-token (fetch blob lalu simpan sebagai file).<br>- **Panel Pesan**: Kirim pesan (maks 2000 char), lampiran (≤ 5 MB), polling pesan baru tiap 15 detik menggunakan `after_id` yang otomatis berhenti saat tab tidak aktif (`visibilitychange`), serta otomatis menandai pesan sebagai terbaca saat dibuka.<br>- **Bagian Tagihan**: Biaya layanan (`base_amount`), kode unik (`unique_code`), total transfer (`amount`), informasi rekening transfer dari `/api/settings/payment` dengan tombol salin 1-klik, unggah bukti transfer (JPG, PNG, PDF ≤ 5 MB), badge status (Menunggu, Lunas, Ditolak), catatan penolakan jika ditolak, dan opsi unggah ulang bukti. |
| **Target I** | **Formulir Ajukan Konsultasi** | **SELESAI** | Modal pengajuan konsultasi otomatis memuat data profil pengusul (nama, nomor WhatsApp, institusi, dan bidang riset) dari akun aktif pengguna. Dilengkapi kartu ringkasan estimasi harga dan deskripsi layanan begitu pengguna memilih opsi layanan pada dropdown. |
| **Target J** | **Halaman Profil & Keamanan** | **SELESAI** | Halaman khusus [`/profil`](file:///home/nadiah/Documents/projectku/scopus-wos-consultant/frontend/src/pages/ProfilePage.jsx) untuk memperbarui informasi pribadi (nama, WhatsApp, institusi, bidang riset) dengan catatan email tidak dapat diubah, serta formulir pembaruan kata sandi (kata sandi lama, kata sandi baru min 8 karakter, konfirmasi) dengan ikon mata untuk melihat kata sandi. |
| **Target K** | **Dashboard Klien (4 Kartu Ringkasan)** | **SELESAI** | Menampilkan 4 kartu ringkasan di bagian atas dashboard klien:<br>1. **Konsultasi Aktif**: Total konsultasi yang sedang dalam penanganan.<br>2. **Pesan Baru**: Akumulasi pesan belum dibaca dari seluruh konsultasi.<br>3. **Tagihan Menunggu**: Konsultasi dengan tagihan atau status menunggu pembayaran.<br>4. **Status Terakhir**: Indikator status konsultasi paling baru yang diajukan. |

---

## 2. File yang Dikerjakan & Diperbarui pada Target 4A

1. **`frontend/src/pages/DashboardPage.jsx`**:
   - Menambahkan 4 kartu ringkasan metrik klien di atas dashboard.
   - Mengimplementasikan 5 tab status utama sesuai Target G (Semua, Menunggu pembayaran, Berjalan, Selesai, Dibatalkan) dengan akumulasi counter dari API summary.
   - Menyempurnakan `NewConsultationModal`: pre-fill data profil pengusul dan kartu ringkasan harga layanan yang dipilih secara dinamis.
2. **`frontend/src/pages/ConsultationDetailPage.jsx`**:
   - Memperbarui sistem polling pesan menjadi interval 15 detik dengan parameter `after_id`.
   - Mengintegrasikan deteksi tab aktif/tidak aktif (`document.hidden` dan event `visibilitychange`) agar tidak membebani jaringan saat browser diminimalkan.
   - Memastikan pengunduhan naskah dan bukti transfer ber-token (fetch blob dan trigger download).
3. **`frontend/src/pages/ProfilePage.jsx`**:
   - Membuat halaman baru untuk pembaruan profil pengguna dan perubahan kata sandi.
4. **`frontend/src/App.jsx` & `frontend/src/components/Navbar.jsx`**:
   - Mendaftarkan rute terlindungi `/profil` (`PrivateRoute`) dengan layout dashboard.
   - Mengarahkan tautan profil di menu navigasi navbar pengguna ke `/profil`.
5. **`frontend/src/context/AuthContext.jsx` & `frontend/src/lib/api.js`**:
   - Menyediakan fungsi `updateUser()` pada context untuk sinkronisasi state profil di antarmuka.
   - Menambahkan metode `auth.updateProfile()` dan `auth.changePassword()` di modul API.
6. **`frontend/src/locales/id.json` & `frontend/src/locales/en.json`**:
   - Menambahkan seluruh string terjemahan untuk metrik dashboard, ringkasan harga layanan, dan halaman profil & keamanan.

---

## 3. Kebutuhan Backend (Catatan)
- `PATCH /api/auth/me`: Dibutuhkan untuk menyimpan pembaruan profil pengguna (`name`, `whatsapp`, `institution`, `research_field`) ke database secara permanen. Frontend saat ini sudah siap memanggil endpoint ini dan tetap mengupdate state lokal sesi pengguna.
- `PATCH /api/auth/password`: Dibutuhkan untuk memperbarui kata sandi pengguna (`current_password`, `new_password`). Frontend saat ini sudah siap memanggil endpoint ini lengkap dengan validasi form dan feedback.

---

## 4. Penyempurnaan Tampilan (Visual Polish – per 29 November 2026)

Seluruh perubahan bersifat penyempurnaan tampilan pada folder `frontend/` tanpa mengubah `backend/`, rute, logika bisnis, maupun pemanggilan API.

### 4.1 Palet & Aksesibilitas Kontras
- Token Tailwind diperbarui di `frontend/tailwind.config.js`:
  - `navy` (`#0F2A4A`), `navy-mid` (`#1B4B7A`)
  - `teal` (`#12A79D`), `teal-light` (`#E3F5F3`), `teal-dark` (`#0B6E68` untuk teks ≥ 4.5:1 di latar terang)
  - `gold` (`#E0A92F`, **hanya** untuk tombol ajakan utama dengan teks `navy` rasio 6.82:1 dan maksimal satu per layar), `gold-hover` (`#EAB845`), `gold-light` (`#FBF3DC`)
  - `cream` (`#FAF8F1`)
- Warna status konsultasi dan pembayaran tetap semantik (hijau, kuning/amber, merah, biru, teal) dengan kontras teks minimal 4.5:1 di seluruh kombinasi.

### 4.2 Ringkasan Penyempurnaan
1. **Hero**: Latar gradien `navy` ke `navy-mid`, judul besar, dua tombol (emas terisi + putih berkontur), tiga lencana ringkas, serta gambar konsultasi (`public/hero-illustration.jpg`) pada bingkai kanan Hero.
2. **Efek Hover**: Tombol naik sedikit (`-translate-y-0.5`) dengan warna sedikit lebih terang; kartu layanan terangkat dengan garis tepi `teal` dan transisi 150–200 ms.
3. **Scroll Reveal**: Komponen `Reveal` berbasis `IntersectionObserver` tanpa pustaka tambahan untuk bagian-bagian beranda.
4. **Navbar Menempel**: Latar putih bersih (`bg-white`) berteks `navy` agar terpisah tegas dari Hero `navy → navy-mid`, menampilkan bayangan tipis setelah halaman digulir (`scrollY > 12`), menu aktif bergaris bawah `teal`, serta perbaikan tautan profil mobile ke `/profil`.
5. **Skeleton Loading**: Komponen skeleton khusus (`ServicesSkeleton`, `AdminServicesSkeleton`, `DashboardSummarySkeleton`, `ConsultationListSkeleton`, `ConsultationDetailSkeleton`, `MessagesSkeleton`, `SettingsFormSkeleton`) menggantikan spinner kosong pada layanan, daftar konsultasi, detail, pesan, dan pengaturan.
6. **Lencana Status Berikon**: `StatusBadge` dan `PaymentStatusBadge` kini menampilkan warna semantik disertai ikon kecil dari `lucide-react`.
7. **Kartu Ringkasan Dashboard**: Empat kartu metrik dengan strip warna aksen dan ikon `lucide-react`, dilengkapi animasi hitung naik (`CountUp`) berbasis data nyata API (tanpa klaim/angka fiktif).
8. **Formulir**: Garis fokus `teal` di semua input/select/textarea, pesan error inline berikon tepat di bawah kolom, dan keadaan memuat (`Spinner` + label + `aria-busy`) pada tombol kirim.
9. **Toast Notifikasi Ringan**: `ToastContext` kustom tanpa pustaka tambahan untuk umpan balik keberhasilan/kegagalan (konsultasi terkirim, naskah terunggah, bukti bayar, pesan, profil, verifikasi admin).
10. **Respect `prefers-reduced-motion`**: Aturan CSS global dan pengecekan JS pada `Reveal`, `CountUp`, dan navigasi gulir halus mematikan animasi bagi pengguna yang mengaktifkannya.
11. **Perbaikan Lint & UI**: `eslint.config.js` diperbarui (`npm run lint` 0 error, 0 warning), perbaikan kelas `Spinner` Tailwind 3.4, serta tombol *retry* (`onRetry`) multibahasa pada `ErrorBox`.

### 4.3 Dependency Baru & Verifikasi
- **Dependency baru**: `lucide-react@0.469.0` (ringan, tree-shakeable, kompatibel dengan Node 18.19 & React 18).
- **Build**: `npm run build` pada `frontend/` berhasil tanpa error.
- **Responsivitas (375px & 1280px)**: Tata letak mobile-first diaudit pada 375px dan 1280px (tanpa overflow horizontal, grid dan tombol bertumpuk rapi di 375px, proporsional di 1280px).

