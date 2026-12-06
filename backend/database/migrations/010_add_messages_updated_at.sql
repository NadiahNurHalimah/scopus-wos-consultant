-- Scientia Advantage: Migrasi 010 - Tambah kolom updated_at pada tabel messages
-- Tanpa ON UPDATE agar hanya terisi saat pesan diedit (bukan saat ditandai dibaca).

ALTER TABLE messages
  ADD COLUMN updated_at TIMESTAMP NULL DEFAULT NULL AFTER created_at;

