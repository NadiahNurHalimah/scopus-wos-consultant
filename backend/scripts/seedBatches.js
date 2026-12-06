/**
 * Seed 3 contoh jadwal program batch Scientia Advantage untuk demo halaman /program.
 * Jalankan: npm run seed:batches  (dari folder backend/)
 *
 * Aman dijalankan berulang kali (idempoten berdasarkan kolom slug UNIQUE).
 */

require('dotenv').config({ quiet: true });
const pool = require('../src/config/db');

function addDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

async function main() {
  console.log('Memulai seeding 3 contoh program batch...');

  const [serviceRows] = await pool.query('SELECT id FROM services ORDER BY id ASC LIMIT 3');
  const svc1 = serviceRows[0]?.id || null;
  const svc2 = serviceRows[1]?.id || svc1;
  const svc3 = serviceRows[2]?.id || svc1;

  const sampleBatches = [
    {
      service_id: svc1,
      batch_name: 'Bootcamp Penulisan & Submit Jurnal Scopus Q1–Q2 (Batch 12)',
      slug: 'bootcamp-penulisan-scopus-q1-q2-batch-12',
      delivery_mode: 'online',
      location_or_platform: 'Zoom Meeting & Ruang Kerja Scientia Advantage',
      start_date: addDays(14),
      end_date: addDays(35),
      price: 2500000,
      quota_max: 20,
      quota_filled: 12,
      status: 'open',
      syllabus_json: [
        {
          session: 'Pekan 1',
          title: 'Pemetaan Kebaruan (Novelty) & Pemilihan Jurnal Sasaran',
          topics: [
            'Audit draf awal dan perumusan research gap berbasis Scopus/WoS',
            'Seleksi 3–5 jurnal target sesuai scope, kuartil, dan waktu review',
            'Penyelarasan struktur IMRaD dan Guide for Authors',
          ],
        },
        {
          session: 'Pekan 2',
          title: 'Penguatan Metodologi, Hasil, dan Diskusi Ilmiah',
          topics: [
            'Teknik penyajian data, tabel, dan visualisasi standar internasional',
            'Menulis argumen diskusi yang kritis dan komparatif',
            'Klinik 1-on-1 bersama konsultan bidang ilmu',
          ],
        },
        {
          session: 'Pekan 3',
          title: 'Penyuntingan Bahasa Akademik, Sitasi, & Kesiapan Submit',
          topics: [
            'Academic proofreading dan pengecekan kesamaan teks',
            'Penyusunan cover letter dan highlights untuk editor jurnal',
            'Simulasi submission sistem Editorial Manager / ScholarOne',
          ],
        },
      ],
    },
    {
      service_id: svc2,
      batch_name: 'Klinik Intensif Revisi & Tanggapan Reviewer (Batch 07)',
      slug: 'klinik-intensif-revisi-reviewer-batch-07',
      delivery_mode: 'hybrid',
      location_or_platform: 'Yogyakarta (Tatap Muka) & Zoom Live',
      start_date: addDays(24),
      end_date: addDays(38),
      price: 1850000,
      quota_max: 15,
      quota_filled: 11,
      status: 'open',
      syllabus_json: [
        {
          session: 'Hari 1–3',
          title: 'Bedah Komentar Editor & Reviewer',
          topics: [
            'Klasifikasi komentar major revision vs minor revision',
            'Strategi menjawab kritik metodologi dan keterbatasan data',
          ],
        },
        {
          session: 'Hari 4–10',
          title: 'Revisi Naskah & Penyusunan Response Letter',
          topics: [
            'Menulis point-by-point response letter yang sopan dan berbasis bukti',
            'Pelacakan perubahan (track changes) dan reviu silang konsultan',
          ],
        },
        {
          session: 'Hari 11–14',
          title: 'Final Check & Resubmission',
          topics: [
            'Verifikasi konsistensi antara response letter dan naskah revisi',
            'Pendampingan unggah ulang ke portal jurnal',
          ],
        },
      ],
    },
    {
      service_id: svc3,
      batch_name: 'Workshop Systematic Literature Review & Bibliometrik (Batch 05)',
      slug: 'workshop-slr-bibliometrik-batch-05',
      delivery_mode: 'offline',
      location_or_platform: 'Training Center Scientia Advantage, Yogyakarta',
      start_date: addDays(42),
      end_date: addDays(45),
      price: 2200000,
      quota_max: 25,
      quota_filled: 6,
      status: 'upcoming',
      syllabus_json: [
        {
          session: 'Hari 1',
          title: 'Protokol PRISMA 2020 & Pencarian Database Scopus/WoS',
          topics: [
            'Menyusun string pencarian boolean yang presisi',
            'Kriteria inklusi, eksklusi, dan manajemen dataset referensi',
          ],
        },
        {
          session: 'Hari 2',
          title: 'Analisis Bibliometrik dengan VOSviewer & Biblioshiny',
          topics: [
            'Visualisasi co-authorship, co-occurrence, dan klaster riset',
            'Interpretasi tren publikasi untuk bab hasil & diskusi',
          ],
        },
        {
          session: 'Hari 3–4',
          title: 'Finalisasi Draf Artikel Review Siap Kirim',
          topics: [
            'Menyusun sintesis konseptual dan agenda riset masa depan',
            'Umpan balik langsung terhadap draf peserta',
          ],
        },
      ],
    },
  ];

  for (const batch of sampleBatches) {
    await pool.query(
      `INSERT INTO program_batches
         (service_id, batch_name, slug, delivery_mode, location_or_platform,
          start_date, end_date, price, quota_max, quota_filled, syllabus_json, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         service_id = VALUES(service_id),
         batch_name = VALUES(batch_name),
         delivery_mode = VALUES(delivery_mode),
         location_or_platform = VALUES(location_or_platform),
         start_date = VALUES(start_date),
         end_date = VALUES(end_date),
         price = VALUES(price),
         quota_max = VALUES(quota_max),
         syllabus_json = VALUES(syllabus_json),
         status = VALUES(status)`,
      [
        batch.service_id,
        batch.batch_name,
        batch.slug,
        batch.delivery_mode,
        batch.location_or_platform,
        batch.start_date,
        batch.end_date,
        batch.price,
        batch.quota_max,
        batch.quota_filled,
        JSON.stringify(batch.syllabus_json),
        batch.status,
      ]
    );
    console.log(`  [UPSERT] ${batch.batch_name}`);
  }

  console.log('Selesai! 3 jadwal program batch siap digunakan.');
  await pool.end();
}

main().catch((err) => {
  console.error('Seed batch gagal:', err.message);
  process.exit(1);
});

