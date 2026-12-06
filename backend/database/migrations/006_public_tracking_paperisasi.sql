-- Migrasi 006: Dukungan Cek ID Paper Publik, Catatan Publik, dan Ketersediaan Konsultan
-- Kompatibel untuk MySQL 8.0 & MariaDB 10+ (InnoDB, utf8mb4)
-- Catatan: Satu ALTER per kolom agar skrip setupDatabase.js tetap idempoten.

-- 1. Tambah kolom tracking & publikasi pada tabel consultations
ALTER TABLE consultations
  ADD COLUMN tracking_code VARCHAR(25) NULL AFTER code;

ALTER TABLE consultations
  MODIFY COLUMN target_index VARCHAR(50) NULL;

ALTER TABLE consultations
  ADD COLUMN target_journal VARCHAR(255) NULL AFTER target_index;

ALTER TABLE consultations
  ADD COLUMN mask_title_public TINYINT(1) NOT NULL DEFAULT 1 AFTER notes;

-- 2. Tambah kolom catatan publik & flag visibilitas pada consultation_status_logs
ALTER TABLE consultation_status_logs
  ADD COLUMN public_note TEXT NULL AFTER changed_by;

ALTER TABLE consultation_status_logs
  ADD COLUMN is_public TINYINT(1) NOT NULL DEFAULT 1 AFTER public_note;

-- 3. Tambah kolom ketersediaan pada tabel users (untuk konsultan/pembimbing)
ALTER TABLE users
  ADD COLUMN is_available TINYINT(1) NOT NULL DEFAULT 1 AFTER is_active;

-- 4. Backfill tracking_code (format SA-YY-XXXXX tanpa karakter ambigu O/0/I/1) untuk konsultasi lama
UPDATE consultations
   SET tracking_code = CONCAT(
         'SA-',
         DATE_FORMAT(COALESCE(created_at, NOW()), '%y'),
         '-',
         REPLACE(REPLACE(UPPER(LEFT(MD5(CONCAT('sa-trk-', id, '-', code)), 5)), '0', '7'), '1', '9')
       )
 WHERE tracking_code IS NULL OR tracking_code = '';

-- 5. Pasang UNIQUE INDEX pada tracking_code untuk pencarian cepat & jaminan keunikan
ALTER TABLE consultations
  ADD UNIQUE INDEX uq_consultations_tracking_code (tracking_code);

