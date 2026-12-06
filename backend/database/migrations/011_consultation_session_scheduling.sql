-- Scientia Advantage: Migrasi 011 - Mode Konsultasi (Chat / Zoom / Offline), Preferensi Pembimbing & Jadwal Sesi
-- Satu ALTER per kolom agar skrip setupDatabase.js tetap idempoten di MySQL/MariaDB.

ALTER TABLE consultations
  ADD COLUMN consultation_mode ENUM('async', 'zoom', 'offline') NOT NULL DEFAULT 'async' AFTER notes;

ALTER TABLE consultations
  ADD COLUMN preferred_consultant_id INT UNSIGNED NULL AFTER consultation_mode;

ALTER TABLE consultations
  ADD COLUMN requested_session_at DATETIME NULL AFTER preferred_consultant_id;

ALTER TABLE consultations
  ADD COLUMN scheduled_at DATETIME NULL AFTER requested_session_at;

ALTER TABLE consultations
  ADD COLUMN session_status ENUM('not_needed', 'requested', 'confirmed', 'rescheduled', 'completed') NOT NULL DEFAULT 'not_needed' AFTER scheduled_at;

ALTER TABLE consultations
  ADD COLUMN meeting_link VARCHAR(500) NULL AFTER session_status;

ALTER TABLE consultations
  ADD COLUMN meeting_location VARCHAR(255) NULL AFTER meeting_link;

ALTER TABLE consultations
  ADD COLUMN meeting_notes TEXT NULL AFTER meeting_location;

-- Seed pengaturan default sesi konsultasi agar dapat diubah dinamis melalui tab Pengaturan Admin
INSERT IGNORE INTO settings (`key`, `value`) VALUES
  ('offline_office_location', ''),
  ('consultation_session_hours', 'Senin–Jumat 09:00–17:00 WIB, Sabtu 09:00–13:00 WIB'),
  ('consultation_session_duration', '60 menit');

