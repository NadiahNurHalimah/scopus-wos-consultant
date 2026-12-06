-- Migrasi 009: Seed offset capaian beranda (Live Counter) & nomor WA konsultan admin
-- Menggunakan kolom `key` dan `value` pada tabel `settings` (dari Migrasi 002)

INSERT IGNORE INTO settings (`key`, `value`) VALUES
  ('offset_published_papers', '120'),
  ('offset_clients_served', '240'),
  ('offset_partner_journals', '38'),
  ('wa_consultant_admin', '6285791050694');

