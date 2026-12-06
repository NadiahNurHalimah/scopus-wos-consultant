const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'scientia_advantage_secure_jwt_token_key_2026_x89a0f';
const UPLOAD_ENROLLMENTS_DIR = path.join(__dirname, '..', '..', 'uploads', 'enrollments');
const MAX_PROOF_SIZE = 5 * 1024 * 1024; // 5 MB

if (!fs.existsSync(UPLOAD_ENROLLMENTS_DIR)) {
  fs.mkdirSync(UPLOAD_ENROLLMENTS_DIR, { recursive: true });
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_MODES = ['online', 'offline', 'hybrid'];
const VALID_BATCH_STATUSES = ['upcoming', 'open', 'full', 'ongoing', 'completed', 'cancelled'];
const VALID_PAYMENT_STATUSES = ['pending', 'waiting_verification', 'paid', 'rejected', 'cancelled'];
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const MAGIC = {
  pdf: Buffer.from([0x25, 0x50, 0x44, 0x46]), // %PDF
  png: Buffer.from([0x89, 0x50, 0x4e, 0x47]), // .PNG
  jpg: Buffer.from([0xff, 0xd8, 0xff]),       // JPEG
};

function detectProofMime(buffer) {
  if (!buffer || buffer.length < 4) return null;
  if (buffer.slice(0, 4).equals(MAGIC.pdf)) return 'application/pdf';
  if (buffer.slice(0, 4).equals(MAGIC.png)) return 'image/png';
  if (buffer.slice(0, 3).equals(MAGIC.jpg)) return 'image/jpeg';
  return null;
}

const uploadProofMulter = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PROOF_SIZE },
  fileFilter(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!['.jpg', '.jpeg', '.png', '.pdf'].includes(ext)) {
      return cb(
        Object.assign(new Error('Hanya file JPG, PNG, atau PDF yang diizinkan'), {
          code: 'EXT_INVALID',
        })
      );
    }
    cb(null, true);
  },
}).single('file');

function handleEnrollmentProofUpload(req, res, next) {
  uploadProofMulter(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'Ukuran file bukti pembayaran maksimal 5 MB' });
    }
    if (err.code === 'EXT_INVALID') {
      return res.status(400).json({ message: err.message });
    }
    next(err);
  });
}

function parseSyllabus(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function formatBatchRow(row) {
  const quotaMax = Number(row.quota_max) || 0;
  const quotaFilled = Number(row.quota_filled) || 0;
  return {
    ...row,
    price: Number(row.price) || 0,
    quota_max: quotaMax,
    quota_filled: quotaFilled,
    quota_remaining: Math.max(0, quotaMax - quotaFilled),
    syllabus_json: parseSyllabus(row.syllabus_json),
  };
}

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 160);
}

function extractOptionalUserId(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET);
    return payload && payload.id ? Number(payload.id) : null;
  } catch {
    return null;
  }
}

async function generateEnrollmentCode(conn) {
  const yy = String(new Date().getFullYear()).slice(-2);
  for (let attempt = 0; attempt < 25; attempt++) {
    let suffix = '';
    for (let i = 0; i < 5; i++) {
      suffix += CODE_ALPHABET[crypto.randomInt(0, CODE_ALPHABET.length)];
    }
    const candidate = `ENR-${yy}-${suffix}`;
    const [existing] = await conn.query(
      'SELECT id FROM batch_enrollments WHERE enrollment_code = ? LIMIT 1',
      [candidate]
    );
    if (existing.length === 0) return candidate;
  }
  return `ENR-${yy}-${crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 5)}`;
}

async function generateEnrollmentUniqueCode(conn) {
  const [rows] = await conn.query(
    "SELECT unique_code FROM batch_enrollments WHERE payment_status IN ('pending', 'waiting_verification') AND unique_code > 0 FOR UPDATE"
  );
  const used = new Set(rows.map((r) => Number(r.unique_code)));
  for (let i = 0; i < 1500; i++) {
    const candidate = crypto.randomInt(1, 1000);
    if (!used.has(candidate)) return candidate;
  }
  for (let c = 1; c <= 999; c++) {
    if (!used.has(c)) return c;
  }
  return crypto.randomInt(1, 1000);
}

async function getBankTransferInfo(connOrPool) {
  const [rows] = await connOrPool.query(
    "SELECT `key`, `value` FROM settings WHERE `key` IN ('payment_bank', 'payment_account_number', 'payment_account_name')"
  );
  const map = {};
  rows.forEach((r) => {
    map[r.key] = r.value;
  });
  return {
    bank: map.payment_bank || '',
    account_number: map.payment_account_number || '',
    account_name: map.payment_account_name || '',
  };
}

// ─── PUBLIC ENDPOINTS ────────────────────────────────────────────────────────

/**
 * GET /api/public/batches
 * Daftar program batch aktif untuk publik (mendukung ?limit=, ?mode=, ?status=).
 */
async function listPublicBatches(req, res) {
  const { limit, mode, status } = req.query;

  let sql = `
    SELECT b.*,
           s.name_id AS service_name_id, s.name_en AS service_name_en
      FROM program_batches b
      LEFT JOIN services s ON s.id = b.service_id
     WHERE b.status IN ('open', 'upcoming', 'ongoing', 'full')
  `;
  const params = [];

  if (mode && VALID_MODES.includes(mode)) {
    sql += ' AND b.delivery_mode = ?';
    params.push(mode);
  }
  if (status && ['open', 'upcoming', 'ongoing', 'full'].includes(status)) {
    sql += ' AND b.status = ?';
    params.push(status);
  }

  sql += " ORDER BY FIELD(b.status, 'open', 'upcoming', 'ongoing', 'full'), b.start_date ASC";

  if (limit) {
    const n = parseInt(limit, 10);
    if (!Number.isNaN(n) && n > 0 && n <= 50) {
      sql += ' LIMIT ?';
      params.push(n);
    }
  }

  const [rows] = await pool.query(sql, params);
  res.json({ data: rows.map(formatBatchRow) });
}

/**
 * GET /api/public/batches/:slug
 * Detail satu batch berdasarkan slug + info rekening transfer.
 */
async function getPublicBatchBySlug(req, res) {
  const slug = String(req.params.slug || '').trim().toLowerCase();
  if (!slug) {
    return res.status(400).json({ message: 'Slug batch tidak valid' });
  }

  const [rows] = await pool.query(
    `SELECT b.*,
            s.name_id AS service_name_id, s.name_en AS service_name_en,
            s.description_id AS service_description_id, s.description_en AS service_description_en
       FROM program_batches b
       LEFT JOIN services s ON s.id = b.service_id
      WHERE b.slug = ? AND b.status != 'cancelled'
      LIMIT 1`,
    [slug]
  );

  if (rows.length === 0) {
    return res.status(404).json({ message: 'Program batch tidak ditemukan' });
  }

  const bankInfo = await getBankTransferInfo(pool);

  res.json({
    data: formatBatchRow(rows[0]),
    payment_info: bankInfo,
  });
}

/**
 * POST /api/public/batches/:id/enroll
 * Daftar peserta ke suatu batch (bisa tamu maupun user login) + buat kode unik nominal transfer.
 */
async function enrollPublicBatch(req, res) {
  const batchId = parseInt(req.params.id, 10);
  if (Number.isNaN(batchId) || batchId < 1) {
    return res.status(400).json({ message: 'ID batch tidak valid' });
  }

  const body = req.body || {};
  const participantName = String(body.participant_name || '').trim();
  const participantEmail = String(body.participant_email || '').trim().toLowerCase();
  const participantPhone = String(body.participant_phone || '').trim();
  const affiliation = body.affiliation ? String(body.affiliation).trim().slice(0, 180) : null;

  if (participantName.length < 2) {
    return res.status(400).json({ message: 'Nama peserta wajib diisi (minimal 2 karakter)' });
  }
  if (!EMAIL_RE.test(participantEmail)) {
    return res.status(400).json({ message: 'Format email tidak valid' });
  }
  if (participantPhone.replace(/\D/g, '').length < 8) {
    return res.status(400).json({ message: 'Nomor WhatsApp/HP wajib diisi dengan benar' });
  }

  const userId = extractOptionalUserId(req);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [bRows] = await conn.query(
      'SELECT * FROM program_batches WHERE id = ? FOR UPDATE',
      [batchId]
    );
    if (bRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Program batch tidak ditemukan' });
    }
    const batch = bRows[0];

    if (!['open', 'upcoming'].includes(batch.status)) {
      await conn.rollback();
      return res.status(409).json({ message: 'Pendaftaran untuk batch ini tidak tersedia' });
    }
    if (Number(batch.quota_filled) >= Number(batch.quota_max)) {
      await conn.rollback();
      return res.status(409).json({ message: 'Kuota peserta untuk batch ini sudah penuh' });
    }

    const enrollmentCode = await generateEnrollmentCode(conn);
    const baseAmount = Number(batch.price) || 0;
    const uniqueCode = baseAmount > 0 ? await generateEnrollmentUniqueCode(conn) : 0;
    const totalAmount = baseAmount + uniqueCode;

    const [insertRes] = await conn.query(
      `INSERT INTO batch_enrollments
         (enrollment_code, batch_id, user_id, participant_name, participant_email,
          participant_phone, affiliation, base_amount, unique_code, total_amount, payment_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        enrollmentCode,
        batchId,
        userId,
        participantName.slice(0, 120),
        participantEmail.slice(0, 190),
        participantPhone.slice(0, 30),
        affiliation,
        baseAmount,
        uniqueCode,
        totalAmount,
      ]
    );

    const bankInfo = await getBankTransferInfo(conn);
    await conn.commit();

    const [eRows] = await pool.query('SELECT * FROM batch_enrollments WHERE id = ?', [insertRes.insertId]);

    return res.status(201).json({
      message: 'Pendaftaran batch berhasil dibuat',
      data: eRows[0],
      payment_info: bankInfo,
    });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * POST /api/public/enrollments/:code/proof
 * Unggah bukti transfer pendaftaran batch (JPG/PNG/PDF <= 5MB + cek magic bytes).
 */
async function uploadEnrollmentProof(req, res) {
  const rawCode = String(req.params.code || '').trim().toUpperCase();
  if (!rawCode) {
    return res.status(400).json({ message: 'Kode pendaftaran tidak valid' });
  }
  if (!req.file) {
    return res.status(400).json({ message: 'File bukti transfer wajib diunggah (field: file)' });
  }

  const [eRows] = await pool.query(
    'SELECT * FROM batch_enrollments WHERE UPPER(enrollment_code) = ? LIMIT 1',
    [rawCode]
  );
  if (eRows.length === 0) {
    return res.status(404).json({ message: 'Kode pendaftaran batch tidak ditemukan' });
  }
  const enrollment = eRows[0];

  if (enrollment.payment_status === 'paid') {
    return res.status(400).json({ message: 'Pembayaran pendaftaran ini sudah lunas' });
  }
  if (enrollment.payment_status === 'cancelled') {
    return res.status(400).json({ message: 'Pendaftaran ini telah dibatalkan' });
  }

  const mime = detectProofMime(req.file.buffer);
  if (!mime) {
    return res.status(400).json({
      message: 'Format file tidak valid. Pastikan file berformat JPG, PNG, atau PDF asli',
    });
  }

  const ext = path.extname(req.file.originalname).toLowerCase();
  const filename = `enroll_${enrollment.id}_${crypto.randomBytes(8).toString('hex')}${ext}`;
  const fullPath = path.join(UPLOAD_ENROLLMENTS_DIR, filename);
  fs.writeFileSync(fullPath, req.file.buffer);

  const storedRelative = path.join('uploads', 'enrollments', filename);

  await pool.query(
    `UPDATE batch_enrollments
        SET proof_path = ?, payment_status = 'waiting_verification', reject_note = NULL, updated_at = NOW()
      WHERE id = ?`,
    [storedRelative, enrollment.id]
  );

  const [updated] = await pool.query('SELECT * FROM batch_enrollments WHERE id = ?', [enrollment.id]);

  return res.json({
    message: 'Bukti transfer berhasil diunggah dan menunggu verifikasi admin',
    data: {
      enrollment_code: updated[0].enrollment_code,
      payment_status: updated[0].payment_status,
      total_amount: updated[0].total_amount,
      updated_at: updated[0].updated_at,
    },
  });
}

// ─── CLIENT ENDPOINTS ────────────────────────────────────────────────────────

/**
 * GET /api/client/enrollments
 * Khusus role `client`.
 * Mengembalikan riwayat pendaftaran batch milik user login (berdasarkan user_id atau email akun saat daftar tamu)
 * lengkap dengan detail jadwal batch dan rekening transfer resmi.
 */
async function listClientEnrollments(req, res) {
  const userId = req.user.id;
  let userEmail = '';
  try {
    const [uRows] = await pool.query('SELECT email FROM users WHERE id = ? LIMIT 1', [userId]);
    userEmail = uRows[0]?.email ? String(uRows[0].email).trim().toLowerCase() : '';
  } catch {
    userEmail = '';
  }

  let whereClause = 'e.user_id = ?';
  const params = [userId];
  if (userEmail) {
    whereClause = '(e.user_id = ? OR (e.user_id IS NULL AND LOWER(e.participant_email) = ?))';
    params.push(userEmail);
  }

  const [rows] = await pool.query(
    `SELECT e.id, e.enrollment_code, e.batch_id, e.user_id,
            e.participant_name, e.participant_email, e.participant_phone, e.affiliation,
            e.base_amount, e.unique_code, e.total_amount,
            e.proof_path, e.payment_status, e.reject_note,
            e.verified_at, e.created_at, e.updated_at,
            b.batch_name, b.slug AS batch_slug, b.delivery_mode,
            b.location_or_platform, b.start_date, b.end_date,
            b.status AS batch_status, b.quota_max, b.quota_filled,
            s.name_id AS service_name_id, s.name_en AS service_name_en
       FROM batch_enrollments e
       JOIN program_batches b ON b.id = e.batch_id
       LEFT JOIN services s ON s.id = b.service_id
      WHERE ${whereClause}
      ORDER BY e.created_at DESC, e.id DESC`,
    params
  );

  const bankInfo = await getBankTransferInfo(pool);

  res.json({
    data: rows.map((r) => ({
      id: r.id,
      enrollment_code: r.enrollment_code,
      batch_id: r.batch_id,
      user_id: r.user_id,
      participant_name: r.participant_name,
      participant_email: r.participant_email,
      participant_phone: r.participant_phone,
      affiliation: r.affiliation,
      base_amount: Number(r.base_amount) || 0,
      unique_code: Number(r.unique_code) || 0,
      total_amount: Number(r.total_amount) || 0,
      has_proof: Boolean(r.proof_path),
      payment_status: r.payment_status,
      reject_note: r.reject_note || null,
      verified_at: r.verified_at,
      created_at: r.created_at,
      updated_at: r.updated_at,
      batch_name: r.batch_name,
      batch_slug: r.batch_slug,
      delivery_mode: r.delivery_mode,
      location_or_platform: r.location_or_platform,
      start_date: r.start_date,
      end_date: r.end_date,
      batch_status: r.batch_status,
      quota_max: Number(r.quota_max) || 0,
      quota_filled: Number(r.quota_filled) || 0,
      service_name_id: r.service_name_id,
      service_name_en: r.service_name_en,
    })),
    payment_info: bankInfo,
  });
}

// ─── ADMIN & OWNER ENDPOINTS ─────────────────────────────────────────────────

/**
 * GET /api/admin/batches
 * Admin & Owner (monitoring).
 */
async function adminListBatches(req, res) {
  const [rows] = await pool.query(
    `SELECT b.*,
            s.name_id AS service_name_id, s.name_en AS service_name_en,
            (SELECT COUNT(*) FROM batch_enrollments e WHERE e.batch_id = b.id) AS total_enrollments,
            (SELECT COUNT(*) FROM batch_enrollments e WHERE e.batch_id = b.id AND e.payment_status = 'waiting_verification') AS waiting_verification_count,
            (SELECT COUNT(*) FROM batch_enrollments e WHERE e.batch_id = b.id AND e.payment_status = 'paid') AS paid_count
       FROM program_batches b
       LEFT JOIN services s ON s.id = b.service_id
      ORDER BY b.start_date DESC, b.id DESC`
  );
  res.json({ data: rows.map(formatBatchRow) });
}

/**
 * POST /api/admin/batches (Admin only)
 */
async function adminCreateBatch(req, res) {
  const body = req.body || {};
  const batchName = String(body.batch_name || '').trim();
  const slug = slugify(body.slug || batchName);
  const serviceId = body.service_id ? parseInt(body.service_id, 10) : null;
  const deliveryMode = VALID_MODES.includes(body.delivery_mode) ? body.delivery_mode : 'online';
  const locationOrPlatform = body.location_or_platform ? String(body.location_or_platform).trim().slice(0, 255) : null;
  const startDate = String(body.start_date || '').trim();
  const endDate = String(body.end_date || '').trim();
  const price = parseFloat(body.price) || 0;
  const quotaMax = parseInt(body.quota_max, 10);
  const status = VALID_BATCH_STATUSES.includes(body.status) ? body.status : 'open';
  const syllabus = parseSyllabus(body.syllabus_json);

  if (!batchName || !slug) {
    return res.status(400).json({ message: 'Nama batch wajib diisi' });
  }
  if (!startDate || !endDate || startDate > endDate) {
    return res.status(400).json({ message: 'Tanggal mulai dan selesai wajib valid' });
  }
  if (price < 0) {
    return res.status(400).json({ message: 'Harga tidak boleh negatif' });
  }
  if (Number.isNaN(quotaMax) || quotaMax < 1) {
    return res.status(400).json({ message: 'Kuota maksimal minimal 1 peserta' });
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO program_batches
         (service_id, batch_name, slug, delivery_mode, location_or_platform,
          start_date, end_date, price, quota_max, quota_filled, syllabus_json, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      [
        serviceId || null,
        batchName.slice(0, 200),
        slug,
        deliveryMode,
        locationOrPlatform,
        startDate,
        endDate,
        price,
        quotaMax,
        JSON.stringify(syllabus),
        status,
      ]
    );
    const [rows] = await pool.query('SELECT * FROM program_batches WHERE id = ?', [result.insertId]);
    return res.status(201).json({ message: 'Batch berhasil dibuat', data: formatBatchRow(rows[0]) });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Slug batch sudah digunakan, gunakan nama/slug lain' });
    }
    throw err;
  }
}

/**
 * PUT /api/admin/batches/:id (Admin only)
 */
async function adminUpdateBatch(req, res) {
  const batchId = parseInt(req.params.id, 10);
  const [existingRows] = await pool.query('SELECT * FROM program_batches WHERE id = ?', [batchId]);
  if (existingRows.length === 0) {
    return res.status(404).json({ message: 'Batch tidak ditemukan' });
  }
  const existing = existingRows[0];
  const body = req.body || {};

  const batchName = body.batch_name !== undefined ? String(body.batch_name).trim() : existing.batch_name;
  const slug = body.slug !== undefined ? slugify(body.slug) : existing.slug;
  const serviceId = body.service_id !== undefined ? (body.service_id ? parseInt(body.service_id, 10) : null) : existing.service_id;
  const deliveryMode = body.delivery_mode && VALID_MODES.includes(body.delivery_mode) ? body.delivery_mode : existing.delivery_mode;
  const locationOrPlatform = body.location_or_platform !== undefined
    ? (body.location_or_platform ? String(body.location_or_platform).trim().slice(0, 255) : null)
    : existing.location_or_platform;
  const startDate = body.start_date || existing.start_date;
  const endDate = body.end_date || existing.end_date;
  const price = body.price !== undefined ? parseFloat(body.price) : Number(existing.price);
  const quotaMax = body.quota_max !== undefined ? parseInt(body.quota_max, 10) : Number(existing.quota_max);
  const syllabus = body.syllabus_json !== undefined ? parseSyllabus(body.syllabus_json) : parseSyllabus(existing.syllabus_json);
  let status = body.status && VALID_BATCH_STATUSES.includes(body.status) ? body.status : existing.status;

  if (!batchName || !slug) {
    return res.status(400).json({ message: 'Nama dan slug batch wajib diisi' });
  }
  if (Number.isNaN(price) || price < 0) {
    return res.status(400).json({ message: 'Harga tidak boleh negatif' });
  }
  if (Number.isNaN(quotaMax) || quotaMax < Number(existing.quota_filled)) {
    return res.status(400).json({
      message: `Kuota maksimal tidak boleh lebih kecil dari peserta lunas (${existing.quota_filled})`,
    });
  }

  if (status === 'open' && Number(existing.quota_filled) >= quotaMax) {
    status = 'full';
  }

  try {
    await pool.query(
      `UPDATE program_batches
          SET service_id = ?, batch_name = ?, slug = ?, delivery_mode = ?,
              location_or_platform = ?, start_date = ?, end_date = ?,
              price = ?, quota_max = ?, syllabus_json = ?, status = ?, updated_at = NOW()
        WHERE id = ?`,
      [
        serviceId || null,
        batchName.slice(0, 200),
        slug,
        deliveryMode,
        locationOrPlatform,
        startDate,
        endDate,
        price,
        quotaMax,
        JSON.stringify(syllabus),
        status,
        batchId,
      ]
    );

    const [updated] = await pool.query('SELECT * FROM program_batches WHERE id = ?', [batchId]);
    return res.json({ message: 'Batch berhasil diperbarui', data: formatBatchRow(updated[0]) });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Slug batch sudah digunakan' });
    }
    throw err;
  }
}

/**
 * DELETE /api/admin/batches/:id (Admin only)
 * Jika sudah ada pendaftar, ubah status ke 'cancelled' agar integritas data terjaga.
 */
async function adminDeleteBatch(req, res) {
  const batchId = parseInt(req.params.id, 10);
  const [existing] = await pool.query('SELECT id FROM program_batches WHERE id = ?', [batchId]);
  if (existing.length === 0) {
    return res.status(404).json({ message: 'Batch tidak ditemukan' });
  }

  const [enrCount] = await pool.query(
    'SELECT COUNT(*) AS count FROM batch_enrollments WHERE batch_id = ?',
    [batchId]
  );

  if (Number(enrCount[0]?.count || 0) > 0) {
    await pool.query("UPDATE program_batches SET status = 'cancelled', updated_at = NOW() WHERE id = ?", [batchId]);
    return res.json({ message: 'Batch memiliki pendaftar dan berhasil dibatalkan' });
  }

  await pool.query('DELETE FROM program_batches WHERE id = ?', [batchId]);
  return res.json({ message: 'Batch berhasil dihapus' });
}

/**
 * GET /api/admin/enrollments
 * Admin & Owner (monitoring). Filter ?batch_id=, ?payment_status=, ?q=
 */
async function adminListEnrollments(req, res) {
  const { batch_id, payment_status, q } = req.query;

  let sql = `
    SELECT e.*,
           b.batch_name, b.slug AS batch_slug, b.quota_max, b.quota_filled, b.status AS batch_status,
           u.name AS verifier_name
      FROM batch_enrollments e
      JOIN program_batches b ON b.id = e.batch_id
      LEFT JOIN users u ON u.id = e.verified_by
  `;
  const conditions = [];
  const params = [];

  if (batch_id) {
    conditions.push('e.batch_id = ?');
    params.push(parseInt(batch_id, 10));
  }
  if (payment_status && VALID_PAYMENT_STATUSES.includes(payment_status)) {
    conditions.push('e.payment_status = ?');
    params.push(payment_status);
  }
  if (q && typeof q === 'string' && q.trim()) {
    const term = `%${q.trim()}%`;
    conditions.push(
      '(e.enrollment_code LIKE ? OR e.participant_name LIKE ? OR e.participant_email LIKE ? OR b.batch_name LIKE ?)'
    );
    params.push(term, term, term, term);
  }

  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }
  sql += ' ORDER BY e.created_at DESC';

  const [rows] = await pool.query(sql, params);
  res.json({ data: rows });
}

/**
 * GET /api/admin/enrollments/:id/proof
 * Admin & Owner mengunduh bukti transfer pendaftar batch.
 */
async function adminDownloadEnrollmentProof(req, res) {
  const [rows] = await pool.query('SELECT * FROM batch_enrollments WHERE id = ?', [req.params.id]);
  if (rows.length === 0) {
    return res.status(404).json({ message: 'Data pendaftaran tidak ditemukan' });
  }
  const enrollment = rows[0];
  if (!enrollment.proof_path) {
    return res.status(404).json({ message: 'Bukti transfer belum diunggah' });
  }

  const baseDir = path.resolve(__dirname, '..', '..', 'uploads', 'enrollments');
  const resolved = path.resolve(__dirname, '..', '..', enrollment.proof_path);
  if (!resolved.startsWith(baseDir) || !fs.existsSync(resolved)) {
    return res.status(404).json({ message: 'File bukti transfer tidak ditemukan di server' });
  }

  const ext = path.extname(resolved).toLowerCase();
  const mimeMap = {
    '.pdf': 'application/pdf',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
  };
  res.setHeader('Content-Type', mimeMap[ext] || 'application/octet-stream');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${encodeURIComponent(`bukti_${enrollment.enrollment_code}${ext}`)}"`
  );
  res.sendFile(resolved);
}

/**
 * PATCH /api/admin/enrollments/:id
 * Khusus Admin (Owner ditolak 403).
 * ATURAN ATOMIK: saat status diubah ke 'paid', gunakan MySQL Transaction + SELECT ... FOR UPDATE
 * pada program_batches untuk menambah quota_filled (+1) dan otomatis set status = 'full' jika penuh.
 */
async function adminUpdateEnrollment(req, res) {
  const enrollmentId = parseInt(req.params.id, 10);
  const { payment_status: nextStatus, reject_note } = req.body || {};

  if (!nextStatus || !VALID_PAYMENT_STATUSES.includes(nextStatus)) {
    return res.status(400).json({ message: 'Status pembayaran pendaftaran tidak valid' });
  }
  if (nextStatus === 'rejected' && (!reject_note || String(reject_note).trim().length < 3)) {
    return res.status(400).json({ message: 'Alasan penolakan wajib diisi (minimal 3 karakter)' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Kunci baris enrollment
    const [eRows] = await conn.query(
      'SELECT * FROM batch_enrollments WHERE id = ? FOR UPDATE',
      [enrollmentId]
    );
    if (eRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Data pendaftaran tidak ditemukan' });
    }
    const enrollment = eRows[0];

    // 2. Kunci baris batch terkait (SELECT ... FOR UPDATE)
    const [bRows] = await conn.query(
      'SELECT * FROM program_batches WHERE id = ? FOR UPDATE',
      [enrollment.batch_id]
    );
    if (bRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Batch terkait tidak ditemukan' });
    }
    const batch = bRows[0];

    const wasPaid = enrollment.payment_status === 'paid';
    const becomingPaid = nextStatus === 'paid' && !wasPaid;
    const leavingPaid = wasPaid && nextStatus !== 'paid';

    let newQuotaFilled = Number(batch.quota_filled) || 0;
    const quotaMax = Number(batch.quota_max) || 0;
    let newBatchStatus = batch.status;

    if (becomingPaid) {
      if (newQuotaFilled >= quotaMax) {
        await conn.rollback();
        return res.status(409).json({
          message: 'Kuota batch sudah penuh, tidak dapat menyetujui pembayaran ini',
        });
      }
      newQuotaFilled += 1;
      if (newQuotaFilled >= quotaMax) {
        newBatchStatus = 'full';
      }
      await conn.query(
        'UPDATE program_batches SET quota_filled = ?, status = ?, updated_at = NOW() WHERE id = ?',
        [newQuotaFilled, newBatchStatus, batch.id]
      );
    } else if (leavingPaid) {
      newQuotaFilled = Math.max(0, newQuotaFilled - 1);
      if (newBatchStatus === 'full' && newQuotaFilled < quotaMax) {
        newBatchStatus = 'open';
      }
      await conn.query(
        'UPDATE program_batches SET quota_filled = ?, status = ?, updated_at = NOW() WHERE id = ?',
        [newQuotaFilled, newBatchStatus, batch.id]
      );
    }

    const cleanRejectNote = nextStatus === 'rejected' ? String(reject_note).trim().slice(0, 1000) : null;
    const verifiedNow = ['paid', 'rejected'].includes(nextStatus);

    await conn.query(
      `UPDATE batch_enrollments
          SET payment_status = ?,
              reject_note = ?,
              verified_by = ?,
              verified_at = ${verifiedNow ? 'NOW()' : 'verified_at'},
              updated_at = NOW()
        WHERE id = ?`,
      [nextStatus, cleanRejectNote, verifiedNow ? req.user.id : enrollment.verified_by, enrollmentId]
    );

    await conn.commit();

    const [updatedRows] = await pool.query(
      `SELECT e.*, b.batch_name, b.quota_max, b.quota_filled, b.status AS batch_status
         FROM batch_enrollments e
         JOIN program_batches b ON b.id = e.batch_id
        WHERE e.id = ?`,
      [enrollmentId]
    );

    return res.json({
      message:
        nextStatus === 'paid'
          ? 'Pembayaran pendaftar disetujui dan kuota batch diperbarui'
          : 'Status pendaftaran berhasil diperbarui',
      data: updatedRows[0],
    });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = {
  handleEnrollmentProofUpload,
  listPublicBatches,
  getPublicBatchBySlug,
  enrollPublicBatch,
  uploadEnrollmentProof,
  listClientEnrollments,
  adminListBatches,
  adminCreateBatch,
  adminUpdateBatch,
  adminDeleteBatch,
  adminListEnrollments,
  adminDownloadEnrollmentProof,
  adminUpdateEnrollment,
};

