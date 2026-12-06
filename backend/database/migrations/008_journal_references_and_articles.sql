-- Migrasi 008: Direktori Referensi Paper & Jurnal (Scopus / WoS) + Blog Edukasi (Articles)
-- Kompatibel MySQL 8 & MariaDB (InnoDB, utf8mb4, PK/FK INT UNSIGNED sesuai schema.sql)

-- 1. Tabel journal_references: direktori bedah paper & jurnal target Scopus / Web of Science
CREATE TABLE IF NOT EXISTS journal_references (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uuid CHAR(36) NOT NULL,
  entry_type ENUM('paper_review', 'target_journal') NOT NULL DEFAULT 'paper_review',
  title VARCHAR(300) NOT NULL,
  journal_name VARCHAR(255) NOT NULL,
  publisher VARCHAR(180) NULL,
  issn VARCHAR(40) NULL,
  index_type ENUM('Scopus', 'Web of Science', 'Both') NOT NULL DEFAULT 'Scopus',
  quartile_edition ENUM('Q1', 'Q2', 'Q3', 'Q4', 'SCIE', 'SSCI', 'ESCI') NOT NULL,
  subject_area VARCHAR(140) NOT NULL,
  access_model ENUM('Open Access', 'Hybrid', 'Subscription') NOT NULL DEFAULT 'Hybrid',
  review_duration_est VARCHAR(80) NULL,
  doi_or_url VARCHAR(500) NULL,
  structure_json JSON NULL,
  published_date DATE NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_journal_references_uuid (uuid),
  INDEX idx_jref_filter (is_published, entry_type, index_type, quartile_edition),
  INDEX idx_jref_subject_date (subject_area, published_date),
  FULLTEXT INDEX ft_jref_search (title, journal_name, subject_area),
  CONSTRAINT fk_jref_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Tabel articles: blog edukasi publikasi ilmiah dwibahasa (ID / EN)
CREATE TABLE IF NOT EXISTS articles (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  author_id INT UNSIGNED NULL,
  category VARCHAR(100) NOT NULL DEFAULT 'Tips Publikasi',
  title_id VARCHAR(255) NOT NULL,
  title_en VARCHAR(255) NULL,
  slug VARCHAR(220) NOT NULL,
  thumbnail_path VARCHAR(255) NULL,
  excerpt_id TEXT NULL,
  excerpt_en TEXT NULL,
  content_id LONGTEXT NOT NULL,
  content_en LONGTEXT NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  published_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_articles_slug (slug),
  INDEX idx_articles_pub_cat (is_published, category, published_at),
  CONSTRAINT fk_articles_author FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

