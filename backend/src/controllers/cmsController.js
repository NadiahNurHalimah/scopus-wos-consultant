const pool = require('../config/db');

// ─── PUBLIC FAQs, TESTIMONIALS & LIVE STATS ──────────────────────────────────

/**
 * GET /api/public/faqs
 */
async function listPublicFaqs(req, res) {
  const [rows] = await pool.query(
    'SELECT id, question_id, question_en, answer_id, answer_en, sort_order FROM faqs ORDER BY sort_order ASC, id ASC'
  );
  res.json({ data: rows });
}

/**
 * GET /api/public/testimonials
 */
async function listPublicTestimonials(req, res) {
  const [rows] = await pool.query(
    'SELECT id, name, institution, body_id, body_en, is_approved FROM testimonials WHERE is_approved = 1 ORDER BY id DESC'
  );
  res.json({
    data: rows.map((r) => ({ ...r, is_approved: Boolean(Number(r.is_approved)) })),
  });
}

/**
 * GET /api/public/stats
 * Menjumlahkan historical offset dari tabel `settings` dengan hitungan aktual database
 * (konsultasi selesai, klien terdaftar, referensi publik, serta rata-rata rating).
 */
async function getPublicStats(req, res) {
  const settingsMap = {};
  try {
    const [sRows] = await pool.query(
      `SELECT \`key\`, \`value\`
         FROM settings
        WHERE \`key\` IN (
          'offset_published_papers',
          'offset_clients_served',
          'offset_partner_journals',
          'wa_consultant_admin'
        )`
    );
    sRows.forEach((r) => {
      settingsMap[r.key] = r.value;
    });
  } catch {
    // Jika tabel settings belum ada, pakai default 0
  }

  const offsetPublishedPapers = Math.max(0, parseInt(settingsMap.offset_published_papers, 10) || 0);
  const offsetClientsServed = Math.max(0, parseInt(settingsMap.offset_clients_served, 10) || 0);
  const offsetPartnerJournals = Math.max(0, parseInt(settingsMap.offset_partner_journals, 10) || 0);

  let actualCompletedConsultations = 0;
  let actualClients = 0;
  let actualReferences = 0;
  let totalRatings = 0;
  let avgRating = null;

  try {
    const [cRows] = await pool.query(
      "SELECT COUNT(*) AS count FROM consultations WHERE status = 'completed'"
    );
    actualCompletedConsultations = Number(cRows[0]?.count || 0);
  } catch {
    actualCompletedConsultations = 0;
  }

  try {
    const [uRows] = await pool.query("SELECT COUNT(*) AS count FROM users WHERE role = 'client'");
    actualClients = Number(uRows[0]?.count || 0);
  } catch {
    actualClients = 0;
  }

  try {
    const [rRows] = await pool.query(
      'SELECT COUNT(DISTINCT journal_name) AS count FROM journal_references WHERE is_published = 1'
    );
    actualReferences = Number(rRows[0]?.count || 0);
  } catch {
    actualReferences = 0;
  }

  try {
    const [ratRows] = await pool.query(
      'SELECT COUNT(*) AS total_ratings, ROUND(AVG(rating), 2) AS avg_rating FROM consultation_ratings'
    );
    totalRatings = Number(ratRows[0]?.total_ratings || 0);
    avgRating = ratRows[0]?.avg_rating !== null && ratRows[0]?.avg_rating !== undefined
      ? Number(ratRows[0].avg_rating)
      : null;
  } catch {
    totalRatings = 0;
    avgRating = null;
  }

  res.json({
    data: {
      published_papers: offsetPublishedPapers + actualCompletedConsultations,
      clients_served: offsetClientsServed + actualClients,
      partner_journals: offsetPartnerJournals + actualReferences,
      avg_rating: avgRating,
      total_ratings: totalRatings,
      wa_consultant_admin: settingsMap.wa_consultant_admin || '6285791050694',
      breakdown: {
        offset_published_papers: offsetPublishedPapers,
        actual_completed_consultations: actualCompletedConsultations,
        offset_clients_served: offsetClientsServed,
        actual_clients: actualClients,
        offset_partner_journals: offsetPartnerJournals,
        actual_partner_journals: actualReferences,
      },
    },
  });
}

// ─── ADMIN FAQs CRUD ─────────────────────────────────────────────────────────

/**
 * GET /api/admin/faqs (Admin & Owner)
 */
async function adminListFaqs(req, res) {
  const [rows] = await pool.query(
    'SELECT id, question_id, question_en, answer_id, answer_en, sort_order FROM faqs ORDER BY sort_order ASC, id ASC'
  );
  res.json({ data: rows });
}

/**
 * POST /api/admin/faqs (Admin only)
 */
async function adminCreateFaq(req, res) {
  const body = req.body || {};
  const questionId = String(body.question_id || '').trim();
  const questionEn = String(body.question_en || questionId).trim();
  const answerId = String(body.answer_id || '').trim();
  const answerEn = String(body.answer_en || answerId).trim();
  const sortOrder = parseInt(body.sort_order, 10) || 0;

  if (!questionId || !answerId) {
    return res.status(400).json({ message: 'Pertanyaan dan jawaban (ID) wajib diisi' });
  }

  const [result] = await pool.query(
    `INSERT INTO faqs (question_id, question_en, answer_id, answer_en, sort_order)
     VALUES (?, ?, ?, ?, ?)`,
    [questionId, questionEn, answerId, answerEn, sortOrder]
  );

  const [rows] = await pool.query('SELECT * FROM faqs WHERE id = ?', [result.insertId]);
  return res.status(201).json({ message: 'FAQ berhasil ditambahkan', data: rows[0] });
}

/**
 * PUT /api/admin/faqs/:id (Admin only)
 */
async function adminUpdateFaq(req, res) {
  const faqId = parseInt(req.params.id, 10);
  const [existingRows] = await pool.query('SELECT * FROM faqs WHERE id = ?', [faqId]);
  if (existingRows.length === 0) {
    return res.status(404).json({ message: 'FAQ tidak ditemukan' });
  }
  const existing = existingRows[0];
  const body = req.body || {};

  const questionId = body.question_id !== undefined ? String(body.question_id).trim() : existing.question_id;
  const questionEn = body.question_en !== undefined ? String(body.question_en).trim() : existing.question_en;
  const answerId = body.answer_id !== undefined ? String(body.answer_id).trim() : existing.answer_id;
  const answerEn = body.answer_en !== undefined ? String(body.answer_en).trim() : existing.answer_en;
  const sortOrder =
    body.sort_order !== undefined ? parseInt(body.sort_order, 10) || 0 : existing.sort_order;

  if (!questionId || !answerId) {
    return res.status(400).json({ message: 'Pertanyaan dan jawaban (ID) wajib diisi' });
  }

  await pool.query(
    `UPDATE faqs
        SET question_id = ?, question_en = ?, answer_id = ?, answer_en = ?, sort_order = ?
      WHERE id = ?`,
    [questionId, questionEn || questionId, answerId, answerEn || answerId, sortOrder, faqId]
  );

  const [updated] = await pool.query('SELECT * FROM faqs WHERE id = ?', [faqId]);
  return res.json({ message: 'FAQ berhasil diperbarui', data: updated[0] });
}

/**
 * DELETE /api/admin/faqs/:id (Admin only)
 */
async function adminDeleteFaq(req, res) {
  const faqId = parseInt(req.params.id, 10);
  const [existing] = await pool.query('SELECT id FROM faqs WHERE id = ?', [faqId]);
  if (existing.length === 0) {
    return res.status(404).json({ message: 'FAQ tidak ditemukan' });
  }
  await pool.query('DELETE FROM faqs WHERE id = ?', [faqId]);
  return res.json({ message: 'FAQ berhasil dihapus' });
}

// ─── ADMIN TESTIMONIALS CRUD ─────────────────────────────────────────────────

/**
 * GET /api/admin/testimonials (Admin & Owner)
 */
async function adminListTestimonials(req, res) {
  const [rows] = await pool.query(
    'SELECT id, name, institution, body_id, body_en, is_approved FROM testimonials ORDER BY id DESC'
  );
  res.json({
    data: rows.map((r) => ({ ...r, is_approved: Boolean(Number(r.is_approved)) })),
  });
}

/**
 * POST /api/admin/testimonials (Admin only)
 */
async function adminCreateTestimonial(req, res) {
  const body = req.body || {};
  const name = String(body.name || '').trim();
  const institution = body.institution ? String(body.institution).trim().slice(0, 160) : null;
  const bodyId = String(body.body_id || '').trim();
  const bodyEn = String(body.body_en || bodyId).trim();
  const isApproved =
    body.is_approved === false || body.is_approved === 0 || body.is_approved === '0' ? 0 : 1;

  if (name.length < 2 || !bodyId) {
    return res.status(400).json({ message: 'Nama dan isi testimoni (ID) wajib diisi' });
  }

  const [result] = await pool.query(
    `INSERT INTO testimonials (name, institution, body_id, body_en, is_approved)
     VALUES (?, ?, ?, ?, ?)`,
    [name.slice(0, 120), institution, bodyId, bodyEn, isApproved]
  );

  const [rows] = await pool.query('SELECT * FROM testimonials WHERE id = ?', [result.insertId]);
  return res.status(201).json({
    message: 'Testimoni berhasil ditambahkan',
    data: { ...rows[0], is_approved: Boolean(Number(rows[0].is_approved)) },
  });
}

/**
 * PUT /api/admin/testimonials/:id (Admin only)
 */
async function adminUpdateTestimonial(req, res) {
  const id = parseInt(req.params.id, 10);
  const [existingRows] = await pool.query('SELECT * FROM testimonials WHERE id = ?', [id]);
  if (existingRows.length === 0) {
    return res.status(404).json({ message: 'Testimoni tidak ditemukan' });
  }
  const existing = existingRows[0];
  const body = req.body || {};

  const name = body.name !== undefined ? String(body.name).trim() : existing.name;
  const institution =
    body.institution !== undefined
      ? body.institution
        ? String(body.institution).trim().slice(0, 160)
        : null
      : existing.institution;
  const bodyId = body.body_id !== undefined ? String(body.body_id).trim() : existing.body_id;
  const bodyEn = body.body_en !== undefined ? String(body.body_en).trim() : existing.body_en;
  const isApproved =
    body.is_approved !== undefined
      ? body.is_approved === false || body.is_approved === 0 || body.is_approved === '0'
        ? 0
        : 1
      : existing.is_approved;

  if (name.length < 2 || !bodyId) {
    return res.status(400).json({ message: 'Nama dan isi testimoni (ID) wajib diisi' });
  }

  await pool.query(
    `UPDATE testimonials
        SET name = ?, institution = ?, body_id = ?, body_en = ?, is_approved = ?
      WHERE id = ?`,
    [name.slice(0, 120), institution, bodyId, bodyEn || bodyId, isApproved, id]
  );

  const [updated] = await pool.query('SELECT * FROM testimonials WHERE id = ?', [id]);
  return res.json({
    message: 'Testimoni berhasil diperbarui',
    data: { ...updated[0], is_approved: Boolean(Number(updated[0].is_approved)) },
  });
}

/**
 * DELETE /api/admin/testimonials/:id (Admin only)
 */
async function adminDeleteTestimonial(req, res) {
  const id = parseInt(req.params.id, 10);
  const [existing] = await pool.query('SELECT id FROM testimonials WHERE id = ?', [id]);
  if (existing.length === 0) {
    return res.status(404).json({ message: 'Testimoni tidak ditemukan' });
  }
  await pool.query('DELETE FROM testimonials WHERE id = ?', [id]);
  return res.json({ message: 'Testimoni berhasil dihapus' });
}

module.exports = {
  listPublicFaqs,
  listPublicTestimonials,
  getPublicStats,
  adminListFaqs,
  adminCreateFaq,
  adminUpdateFaq,
  adminDeleteFaq,
  adminListTestimonials,
  adminCreateTestimonial,
  adminUpdateTestimonial,
  adminDeleteTestimonial,
};

