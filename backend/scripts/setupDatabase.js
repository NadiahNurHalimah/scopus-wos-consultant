require('dotenv').config({ quiet: true });
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const dbHost = process.env.DB_HOST || '127.0.0.1';
const dbPort = Number(process.env.DB_PORT) || 3306;
const dbUser = process.env.DB_USER || 'root';
const dbPassword = process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : '';
const dbName = process.env.DB_NAME || 'scientia';

async function executeSqlFile(connection, filePath) {
  if (!fs.existsSync(filePath)) {
    console.log(`[SKIP] File tidak ditemukan: ${path.basename(filePath)}`);
    return;
  }
  const content = fs.readFileSync(filePath, 'utf8');
  // Hapus komentar baris SQL dan pisahkan berdasarkan titik koma
  const rawStatements = content
    .split(/\r?\n/)
    .filter(line => !line.trim().startsWith('--'))
    .join('\n')
    .split(';');

  for (const raw of rawStatements) {
    const sql = raw.trim();
    if (sql.length > 0) {
      try {
        await connection.query(sql);
      } catch (err) {
        // Abaikan error duplicate column/index/table jika migrasi sudah pernah jalan
        if (
          err.code === 'ER_DUP_FIELDNAME' ||
          err.code === 'ER_TABLE_EXISTS_ERROR' ||
          err.code === 'ER_DUP_KEYNAME'
        ) {
          continue;
        }
        throw err;
      }
    }
  }
  console.log(`✓ Selesai impor: ${path.basename(filePath)}`);
}

async function main() {
  console.log('=== MEMULAI SETUP DATABASE SCIENTIA ADVANTAGE ===');
  console.log(`Menghubungkan ke MySQL di ${dbHost}:${dbPort} sebagai ${dbUser}...`);

  let rootConn;
  try {
    rootConn = await mysql.createConnection({
      host: dbHost,
      port: dbPort,
      user: dbUser,
      password: dbPassword,
    });
  } catch (err) {
    console.error('\n[GAGAL KONEKSI KE MYSQL]');
    console.error('Pastikan service MySQL / XAMPP sudah berjalan!');
    console.error(`Detail error: ${err.message}\n`);
    process.exit(1);
  }

  // 1. Buat database
  await rootConn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
  console.log(`✓ Database '${dbName}' siap.`);
  await rootConn.changeUser({ database: dbName });

  // 2. Jalankan skema awal
  const dbDir = path.join(__dirname, '..', 'database');
  await executeSqlFile(rootConn, path.join(dbDir, 'schema.sql'));

  // 3. Jalankan migrasi
  const migrationsDir = path.join(dbDir, 'migrations');
  if (fs.existsSync(migrationsDir)) {
    const migrationFiles = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
    for (const f of migrationFiles) {
      await executeSqlFile(rootConn, path.join(migrationsDir, f));
    }
  }

  // 4. Seed Akun Admin
  const adminName = process.env.ADMIN_NAME || 'Admin Scientia';
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@contoh.com').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'adminscientia123';
  const adminHash = await bcrypt.hash(adminPassword, 10);
  await rootConn.query(
    `INSERT INTO users (name, email, password_hash, role, email_verified)
     VALUES (?, ?, ?, 'admin', 1)
     ON DUPLICATE KEY UPDATE role = 'admin', password_hash = VALUES(password_hash)`,
    [adminName, adminEmail, adminHash]
  );
  console.log(`✓ Akun Admin siap: ${adminEmail} (password: ${adminPassword})`);

  // 5. Seed Akun Owner
  const ownerName = process.env.OWNER_NAME || 'Owner Scientia';
  const ownerEmail = (process.env.OWNER_EMAIL || 'owner@contoh.com').toLowerCase();
  const ownerPassword = process.env.OWNER_PASSWORD || 'ownerscientia123';
  const ownerHash = await bcrypt.hash(ownerPassword, 10);
  await rootConn.query(
    `INSERT INTO users (name, email, password_hash, role, email_verified)
     VALUES (?, ?, ?, 'owner', 1)
     ON DUPLICATE KEY UPDATE role = 'owner', password_hash = VALUES(password_hash)`,
    [ownerName, ownerEmail, ownerHash]
  );
  console.log(`✓ Akun Owner siap: ${ownerEmail} (password: ${ownerPassword})`);

  // 6. Jalankan seed services jika tabel services masih kosong
  const [serviceCount] = await rootConn.query('SELECT COUNT(*) as count FROM services');
  if (serviceCount[0].count === 0) {
    console.log('Menjalankan seed 6 layanan awal...');
    // Impor data layanan dari seedServices.js
    const initialServices = [
      {
        name_id: 'Review Substantif & Metodologi',
        name_en: 'Substantive & Methodological Review',
        description_id: 'Evaluasi mendalam atas kebaruan (novelty), metodologi, dan kontribusi ilmiah oleh reviewer berpengalaman di bidangnya.',
        description_en: 'In-depth evaluation of novelty, methodology, and scholarly contribution by experienced peer reviewers in the field.',
        price: 2500000.0,
      },
      {
        name_id: 'Pengecekan Kebaruan & Gap Penelitian',
        name_en: 'Novelty & Research Gap Assessment',
        description_id: 'Pemetaan literatur dan analisis state-of-the-art untuk memastikan kebaruan dan urgensi penelitian Anda terartikulasi kuat.',
        description_en: 'Literature mapping and state-of-the-art analysis to ensure novelty and research urgency are strongly articulated.',
        price: 1800000.0,
      },
      {
        name_id: 'Proofreading Akademik & Penyuntingan Bahasa',
        name_en: 'Academic Proofreading & Language Editing',
        description_id: 'Penyuntingan bahasa Inggris akademik oleh native/bilingual editor dengan fokus pada kejelasan, tone formal, dan konsistensi terminologi.',
        description_en: 'Academic English editing by experienced editors focusing on clarity, formal tone, and terminological consistency.',
        price: 1500000.0,
      },
      {
        name_id: 'Rekomendasi & Penyesuaian Format Jurnal Sasaran',
        name_en: 'Target Journal Selection & Formatting',
        description_id: 'Identifikasi 3–5 jurnal Scopus/WoS yang relevan serta penyesuaian naskah dengan pedoman penulisan (Guide for Authors) jurnal terpilih.',
        description_en: 'Identification of 3–5 suitable Scopus/WoS journals and manuscript reformatting according to target Guide for Authors.',
        price: 1200000.0,
      },
      {
        name_id: 'Pendampingan Revisi & Tanggapan Reviewer',
        name_en: 'Revision & Response to Reviewers Mentoring',
        description_id: 'Bimbingan terstruktur dalam menyusun tanggapan poin-demi-poin (point-by-point response letter) dan merevisi naskah sesuai masukan reviewer.',
        description_en: 'Structured guidance in drafting point-by-point response letters and addressing reviewer comments thoroughly.',
        price: 2000000.0,
      },
      {
        name_id: 'Paket Komprehensif Publikasi Scopus/WoS',
        name_en: 'Comprehensive Scopus/WoS Publication Package',
        description_id: 'Pendampingan menyeluruh dari telaah awal, penyuntingan bahasa, pemilihan jurnal, hingga asistensi proses pengajuan dan revisi.',
        description_en: 'End-to-end assistance from initial review, editing, journal selection, to submission and revision support.',
        price: 7500000.0,
      },
    ];

    for (const s of initialServices) {
      await rootConn.query(
        'INSERT INTO services (name_id, name_en, description_id, description_en, price, is_active) VALUES (?, ?, ?, ?, ?, 1)',
        [s.name_id, s.name_en, s.description_id, s.description_en, s.price]
      );
    }
    console.log('✓ 6 Layanan awal berhasil di-seed.');
  }

  await rootConn.end();
  console.log('\n=== SETUP DATABASE SELESAI DENGAN SUKSES! ===\n');
}

main().catch(err => {
  console.error('[SETUP ERROR]:', err);
  process.exit(1);
});
