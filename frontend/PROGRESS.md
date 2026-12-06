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

---

## 5. Fase 2: Fitur Akuisisi & Transparansi Ala Rumah Scopus (per 4 Desember 2026)

Seluruh fitur baru mengikuti token desain Tailwind eksisting (`navy`, `navy-mid`, `teal`, `teal-light`, `teal-dark`, `gold` maksimal 1 CTA utama per layar, `cream`), multibahasa (`id.json` & `en.json` — 676 key sinkron), `lucide-react`, `Skeletons`, `ToastContext`, serta menjaga mode **strict read-only** untuk role `owner`.

### 5.1 Migrasi Database & Seeder (`backend/`)
- **`006_public_tracking_paperisasi.sql`**: Menambahkan `tracking_code` (`VARCHAR(25) UNIQUE`), `target_index` (`VARCHAR(50)`), `target_journal` (`VARCHAR(255)`), `mask_title_public` pada `consultations`; `public_note` & `is_public` pada `consultation_status_logs`; `is_available` pada `users`; backfill otomatis `tracking_code` (`SA-YY-XXXXX`, tanpa `O/0/I/1`) + unique index.
- **`007_program_batches_and_leads.sql`**: Membuat tabel `program_batches`, `batch_enrollments`, dan `consultation_leads` (seluruh PK/FK `INT UNSIGNED` konsisten dengan `schema.sql`).
- **`backend/scripts/seedBatches.js`**: Skrip seeder idempoten (`npm run seed:batches`) berisi 3 contoh jadwal batch lengkap dengan silabus.

### 5.2 Endpoint Backend Baru
- **Publik (`/api/public`)**:
  - `GET /api/public/tracking/:code` (rate-limit 20 req/15 menit, privasi ketat tanpa PII/harga/chat/file, penyamaran judul 3 kata + `...`).
  - `POST /api/public/leads` (rate-limit 10 req/15 menit + validasi honeypot, email notifikasi admin via `emailService.js`, balikan `lead_code` & `whatsapp_url`).
  - `GET /api/public/batches`, `GET /api/public/batches/:slug`, `POST /api/public/batches/:id/enroll`, `POST /api/public/enrollments/:code/proof` (validasi magic bytes JPG/PNG/PDF ≤ 5 MB).
- **Admin & Owner (`/api/admin`)**:
  - `GET/PATCH /api/admin/leads`, CRUD `/api/admin/batches`, `GET /api/admin/enrollments`, `GET /api/admin/enrollments/:id/proof`, dan `PATCH /api/admin/enrollments/:id` (transaksi atomik + `SELECT ... FOR UPDATE` pada `program_batches` untuk `+1 quota_filled` dan auto-set `status = 'full'`). Role `owner` hanya diizinkan `GET` dan ditolak `403` pada seluruh mutasi.
- **Pembaruan Konsultasi**: `POST /api/consultations` otomatis men-generate `tracking_code` non-sekuensial; `PATCH /api/consultations/:id/status` mendukung `public_note` dan `is_public`.

### 5.3 Halaman & Integrasi Frontend Baru
- **`PaperTrackingPage.jsx` (`/cek-paper`)** + Mini-Widget Cek ID Paper tepat di bawah Hero pada `HomePage.jsx`.
- **`DiagnosisLeadPage.jsx` (`/diagnosa`)**: Pre-screening tanpa login, honeypot anti-bot, ringkasan kode diagnosa, dan tombol langsung WhatsApp Admin.
- **`ProgramsPage.jsx` (`/program`)** & **`ProgramDetailPage.jsx` (`/program/:slug`)**: Filter mode, progress bar keterisian kuota, silabus terstruktur, pendaftaran + kode unik transfer, dan unggah bukti transfer + 3 batch terdekat di `HomePage.jsx`.
- **`Navbar.jsx` & `Footer.jsx`**: Menambahkan navigasi Program & Batch, Cek ID Paper, dan CTA Diagnosa Gratis.
- **`DashboardPage.jsx`**: Menambahkan Tab **Batch & Pendaftar** (`AdminBatchesTab.jsx`) dan Tab **Prospek (Leads)** (`AdminLeadsTab.jsx`) dengan proteksi read-only `owner`, serta `target_journal` & `mask_title_public` pada modal konsultasi baru.
- **`ConsultationDetailCard.jsx` & `ActionButtonsBar.jsx`**: Menampilkan `tracking_code` + tombol salin & tautan langsung `/cek-paper`, serta dukungan input `public_note` & `is_public` saat pembaruan status.

### 5.4 Verifikasi
- Seluruh file backend lulus `node --check` dan `backend/app.js` termuat bersih dengan 49 route terdaftar.
- Frontend lulus `npm run lint` (0 error, 0 warning) dan `npm run build` (berhasil + PWA generated).

---

## 6. Fase 3: Direktori Referensi Scopus & WoS, Blog Edukasi, Kerja Sama Kampus, CMS Dinamis & Live Counter (per 5 Desember 2026)

### 6.1 Migrasi Database & Seeder (`backend/`)
- **`008_journal_references_and_articles.sql`**: Membuat tabel `journal_references` (UUID, `entry_type`, `index_type`, `quartile_edition`, `subject_area`, `access_model`, `structure_json`, `FULLTEXT` index) dan tabel `articles` (multibahasa `title_id`/`title_en`, `slug`, `excerpt`, `content`, status terbit).
- **`009_settings_offsets_seed.sql`**: Menambahkan pengaturan awal offset capaian beranda (`offset_published_papers`, `offset_clients_served`, `offset_partner_journals`, `wa_consultant_admin`) secara idempoten.
- **`backend/scripts/seedReferencesAndContent.js`**: Skrip seeder idempoten (`npm run seed:references`) berisi referensi paper/jurnal Scopus & WoS, artikel edukasi bilingual, FAQ, dan testimoni.

### 6.2 Endpoint Backend & Halaman Frontend Baru
- **Direktori Referensi**: `GET /api/public/references` (pencarian, filter indeks/kuartil/bidang/tanggal, paginasi), `GET /api/public/references/:uuid`, CRUD `/api/admin/references`; halaman `ReferencesDirectoryPage.jsx` (`/referensi-paper`) & `ReferenceDetailPage.jsx` (`/referensi-paper/:uuid`).
- **Blog Edukasi**: `GET /api/public/articles`, `GET /api/public/articles/:slug`, CRUD `/api/admin/articles`; halaman `ArticlesPage.jsx` (`/artikel`) & `ArticleDetailPage.jsx` (`/artikel/:slug`).
- **Kerja Sama Kampus**: Halaman `CampusPartnershipPage.jsx` (`/kerja-sama-kampus`) dengan formulir pengajuan MoU/pelatihan terhubung ke `/api/public/leads` (`lead_type: institution_mou`).
- **CMS Dinamis & Live Counter**: `GET /api/public/faqs`, `GET /api/public/testimonials`, `GET /api/public/stats`, serta CRUD admin untuk FAQs & testimoni (`AdminReferencesTab.jsx`, `AdminArticlesTab.jsx`, `AdminContentTab.jsx`) dengan proteksi ketat read-only `owner`.

---

## 7. Fase 4: Modul Pembimbing, Dokumen PDF/CSV, Notifikasi Email & Penyelarasan UI (per 5 Desember 2026)

### 7.1 Aktivasi 3 Halaman Pembimbing (Pengganti `PlaceholderDashboardPage.jsx`)
- **Backend (`/api/consultant/*`, khusus role `consultant`)**:
  - `GET /api/consultant/inbox` — daftar konsultasi pembimbing dengan pesan terakhir dan `unread_count` terurut aktivitas terbaru.
  - `GET /api/consultant/schedule` — daftar konsultasi aktif terurut tenggat terdekat + status `is_available`.
  - `GET /api/consultant/earnings` — ringkasan bimbingan selesai, rata-rata rating (`consultation_ratings`), rincian bulanan, dan total nilai layanan terkait.
  - `PATCH /api/auth/me` & `PATCH /api/auth/password` — pembaruan profil (termasuk toggle `is_available`) dan kata sandi permanen di database.
- **Frontend**:
  - `GlobalMessagesPage.jsx` (`/dashboard/pesan`), `ConsultantSchedulePage.jsx` (`/dashboard/jadwal`), `ConsultantEarningsPage.jsx` (`/dashboard/pendapatan`) dengan token warna standar, `lucide-react`, `Skeletons`, `CountUp`, `useToast`, dan terjemahan ID/EN (894 key sinkron). Ketergantungan terhadap `PlaceholderDashboardPage.jsx` dihapus sepenuhnya dari `App.jsx`.

### 7.2 Invoice PDF (FR-PAY-04) & Ekspor Laporan CSV (FR-DSB-05)
- `GET /api/payments/:id/invoice` (`client` pemilik transaksi, `admin`, `owner`; `consultant` ditolak `403`): generate PDF on-the-fly melalui `invoiceService.js` (`pdfkit` + fallback generator PDF 1.4 valid tanpa dependensi eksternal saat offline). Tombol **Unduh Invoice PDF** hadir di `PaymentCard.jsx` & tab Pembayaran Admin/Owner.
- `GET /api/admin/reports/export?type=consultations|payments|leads&from=&to=` (`admin`, `owner`): ekspor CSV dengan UTF-8 BOM (`\uFEFF`) dan proteksi CSV formula injection; komponen `ExportCsvButton.jsx` terpasang di tab Konsultasi, Pembayaran, dan Prospek.

### 7.3 Notifikasi Email Non-Blocking (`emailService.js` — FR-NTF-01)
- Pengiriman email otomatis non-blocking (tidak menggagalkan API bila SMTP belum dikonfigurasi/gagal, tetap mencatat log simulasi) untuk 4 peristiwa utama: (1) Konsultasi baru (klien & admin + `tracking_code`), (2) Unggah bukti transfer (admin) & verifikasi `paid`/`rejected` (klien), (3) Perubahan status konsultasi (klien + `public_note` & tautan `/cek-paper`), (4) Lead diagnosa / MoU kampus baru (admin).

### 7.4 Penyelarasan UI, Produksi cPanel & Pengujian Keamanan
- Audit penuh seluruh komponen `frontend/src/components/consultation/` dan `frontend/src/components/dashboard/`: seluruh emoji mentah, kelas low-contrast (`text-gold` untuk teks isi, `bg-gold/*`, `text-gray-*`), `alert()`, dan `window.confirm()` diganti dengan token kontras tinggi, `lucide-react`, modal konfirmasi, dan `useToast()`. Memperbaiki bug unduhan naskah di `ManuscriptPanel.jsx` (`manuscripts.download`) dan pembacaan nama bank di `PaymentCard.jsx`.
- `backend/app.js` melayani build statis `frontend/dist` saat `NODE_ENV=production` lengkap dengan Express 5 regex SPA fallback (`/^(?!\/api(?:\/|$)).*/` → `index.html`) agar refresh rute publik maupun dashboard di cPanel tidak 404.
- `backend/scripts/SecurityTest.js` diperluas (Bagian 14) untuk memverifikasi `owner` HTTP `403` pada semua endpoint mutasi baru, isolasi PII `/api/public/tracking/:code`, akses Invoice PDF & CSV, RBAC `/api/consultant/*`, serta rate-limit `429` pelacakan publik.

---

## 8. Peningkatan Dashboard Klien Pasca-Login (Portal + Workspace) (per 5 Desember 2026)

### 8.1 Endpoint & Klien API Baru
- **Backend (`GET /api/client/enrollments`)**: Didaftarkan pada `backend/src/routes/client.js` (dilindungi `requireAuth` + `requireRole('client')`) via `listClientEnrollments` di `batchController.js`. Mengambil riwayat pendaftaran kelas/bootcamp milik user login (`e.user_id = ?` atau kecocokan email user login pada pendaftaran tamu sebelumnya) beserta informasi rekening transfer.
- **Frontend (`frontend/src/lib/api.js`)**: Menambahkan `clientApi.enrollments()`.

### 8.2 Portal + Workspace di `DashboardPage.jsx` & `ClientPortalSections.jsx`
- **Tab Navigasi Portal Klien**: Khusus role `client`, tersedia 3 tab utama: **Konsultasi Saya**, **Jelajah Kelas & Program** (batch aktif dengan bilah sisa kuota + modal **Daftar Cepat** otomatis terisi profil login), dan **Kelas Saya** (riwayat pendaftaran, detail transfer, unggah / unggah ulang bukti pembayaran).
- **Widget Artikel & Edukasi Terbaru**: Menampilkan 4 artikel terbaru dari `GET /api/public/articles?limit=4` (thumbnail/fallback editorial, kategori, tanggal, kutipan, tautan ke `/artikel/:slug`).
- **Tampilan Ramah Klien Baru**: Ketika klien belum memiliki konsultasi, ruang kosong menampilkan `ClientEmptyConsultationShowcase` berisi CTA ajukan konsultasi pertama plus pratinjau batch terbuka dan jalan pintas menuju program.
- **Keamanan & Pengujian**: `SecurityTest.js` Bagian `14g` ditambahkan untuk menguji pembatasan akses `/api/client/enrollments` (`401` anonim, `403` admin/konsultan/owner, `200` klien).


