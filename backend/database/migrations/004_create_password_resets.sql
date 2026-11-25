-- Migrasi 004: Buat tabel password_resets untuk fitur Lupa & Reset Password
-- Jalankan setelah 003_add_owner_role.sql

CREATE TABLE IF NOT EXISTS password_resets (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL,
  code VARCHAR(10) NOT NULL,
  used TINYINT(1) NOT NULL DEFAULT 0,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_password_resets_lookup (email, code, used, expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
