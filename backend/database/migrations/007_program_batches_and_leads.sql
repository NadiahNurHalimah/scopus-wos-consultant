-- Migrasi 007: Tabel Program Batch Berkuota, Pendaftaran Batch, dan Prospek/Diagnosa (Leads)
-- Kompatibel untuk MySQL 8.0 & MariaDB 10+ (InnoDB, utf8mb4)
-- Seluruh Foreign Key menggunakan INT UNSIGNED sesuai backend/database/schema.sql

-- 1. Jadwal Program & Batch Berkuota
CREATE TABLE IF NOT EXISTS program_batches (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  service_id INT UNSIGNED NULL,
  batch_name VARCHAR(200) NOT NULL,
  slug VARCHAR(180) NOT NULL UNIQUE,
  delivery_mode ENUM('online', 'offline', 'hybrid') NOT NULL DEFAULT 'online',
  location_or_platform VARCHAR(255) NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  price DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  quota_max INT UNSIGNED NOT NULL DEFAULT 20,
  quota_filled INT UNSIGNED NOT NULL DEFAULT 0,
  syllabus_json JSON NULL,
  status ENUM('upcoming', 'open', 'full', 'ongoing', 'completed', 'cancelled') NOT NULL DEFAULT 'open',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_program_batches_status_start (status, start_date),
  CONSTRAINT fk_program_batches_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Pendaftaran Peserta Batch & Verifikasi Pembayaran
CREATE TABLE IF NOT EXISTS batch_enrollments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  enrollment_code VARCHAR(30) NOT NULL UNIQUE,
  batch_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NULL,
  participant_name VARCHAR(120) NOT NULL,
  participant_email VARCHAR(190) NOT NULL,
  participant_phone VARCHAR(30) NOT NULL,
  affiliation VARCHAR(180) NULL,
  base_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  unique_code INT UNSIGNED NOT NULL DEFAULT 0,
  total_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  proof_path VARCHAR(255) NULL,
  payment_status ENUM('pending', 'waiting_verification', 'paid', 'rejected', 'cancelled') NOT NULL DEFAULT 'pending',
  reject_note TEXT NULL,
  verified_by INT UNSIGNED NULL,
  verified_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_batch_enrollments_batch_status (batch_id, payment_status),
  CONSTRAINT fk_batch_enrollments_batch FOREIGN KEY (batch_id) REFERENCES program_batches(id) ON DELETE RESTRICT,
  CONSTRAINT fk_batch_enrollments_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_batch_enrollments_verifier FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Prospek / Diagnosa Gratis / Permintaan MoU Institusi
CREATE TABLE IF NOT EXISTS consultation_leads (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  lead_code VARCHAR(30) NOT NULL UNIQUE,
  lead_type ENUM('individual_diagnosis', 'institution_mou', 'contact_message') NOT NULL DEFAULT 'individual_diagnosis',
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  whatsapp VARCHAR(30) NOT NULL,
  affiliation VARCHAR(180) NULL,
  subject_area VARCHAR(160) NULL,
  target_index VARCHAR(50) NULL,
  draft_condition VARCHAR(80) NULL,
  participant_estimate INT UNSIGNED NULL,
  notes TEXT NULL,
  status ENUM('new', 'contacted', 'negotiation', 'converted', 'archived') NOT NULL DEFAULT 'new',
  handled_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_consultation_leads_status_created (status, created_at),
  CONSTRAINT fk_consultation_leads_handler FOREIGN KEY (handled_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

