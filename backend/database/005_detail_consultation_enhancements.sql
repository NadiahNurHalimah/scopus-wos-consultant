-- Scientia Advantage: Migrasi Skema Halaman Detail Konsultasi
-- Tanggal: 28 November 2026

SET NAMES utf8mb4;

-- 1. Tambah kolom notes di consultation_status_logs bila belum ada
ALTER TABLE consultation_status_logs 
  ADD COLUMN IF NOT EXISTS notes TEXT NULL AFTER changed_by;

-- 2. Tambah kolom status, change_summary, file_type di manuscripts bila belum ada
ALTER TABLE manuscripts 
  ADD COLUMN IF NOT EXISTS status ENUM('waiting_review', 'reviewed', 'revision_needed', 'approved') NOT NULL DEFAULT 'waiting_review' AFTER size_bytes,
  ADD COLUMN IF NOT EXISTS change_summary TEXT NULL AFTER status,
  ADD COLUMN IF NOT EXISTS file_type ENUM('manuscript', 'final_deliverable') NOT NULL DEFAULT 'manuscript' AFTER change_summary;

-- 3. Tabel reviews terstruktur naskah oleh konsultan/pembimbing
CREATE TABLE IF NOT EXISTS manuscript_reviews (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  consultation_id INT UNSIGNED NOT NULL,
  manuscript_id INT UNSIGNED NOT NULL,
  reviewer_id INT UNSIGNED NOT NULL,
  summary TEXT NOT NULL,
  improvement_points TEXT NULL,
  journal_recommendations TEXT NULL,
  attachment_path VARCHAR(255) NULL,
  attachment_name VARCHAR(255) NULL,
  verdict ENUM('reviewed', 'revision_needed', 'approved') NOT NULL DEFAULT 'reviewed',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (consultation_id) REFERENCES consultations(id) ON DELETE CASCADE,
  FOREIGN KEY (manuscript_id) REFERENCES manuscripts(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewer_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Tabel ulasan / rating konsultasi oleh klien (setelah status selesai)
CREATE TABLE IF NOT EXISTS consultation_ratings (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  consultation_id INT UNSIGNED NOT NULL UNIQUE,
  client_id INT UNSIGNED NOT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  comment TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (consultation_id) REFERENCES consultations(id) ON DELETE CASCADE,
  FOREIGN KEY (client_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
