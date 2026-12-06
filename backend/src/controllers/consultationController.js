const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const pool = require('../config/db');
const {
  notifyConsultationSubmitted,
  notifyConsultationStatusChanged,
  notifyConsultationSessionUpdated,
  getUserContact,
} = require('../services/emailService');
const {
  createPendingPaymentForConsultation,
  ensurePaymentForConsultation,
} = require('../services/paymentHelper');
// ─── Helpers ─────────────────────────────────────────────────────────────────

const VALID_INDICES = ['Scopus', 'WoS', 'Scopus & WoS', ''];
const VALID_QUARTILES = ['Q1', 'Q2', 'Q3', 'Q4', ''];
const VALID_MODES = ['async', 'zoom', 'offline'];
const VALID_SESSION_STATUSES = ['not_needed', 'requested', 'confirmed', 'rescheduled', 'completed'];
const TRACKING_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Tanpa O, 0, I, 1

function parseMysqlDateTime(raw) {
  if (raw === undefined || raw === null || raw === '') return null;
  const s = String(raw).trim();
  const localMatch = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})(?::(\d{2}))?$/.exec(s);
  if (localMatch) {
    const dt = new Date(`${localMatch[1]}T${localMatch[2]}:${localMatch[3] || '00'}`);
    if (Number.isNaN(dt.getTime())) return null;
    return `${localMatch[1]} ${localMatch[2]}:${localMatch[3] || '00'}`;
  }
  const dt = new Date(s);
  if (Number.isNaN(dt.getTime())) return null;
  const pad = (n) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())} ${pad(dt.getHours())}:${pad(dt.getMinutes())}:${pad(dt.getSeconds())}`;
}

function isSafeHttpUrl(raw) {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

const TRACKING_PROGRESS = {
  submitted: 15,
  in_review: 35,
  awaiting_payment: 50,
  in_progress: 75,
  revision: 80,
  completed: 100,
  cancelled: 0,
};

/**
 * Menghasilkan tracking_code acak non-sekuensial format SA-YY-XXXXX (tanpa O/0/I/1).
 */
async function generateTrackingCode(conn) {
  const yy = String(new Date().getFullYear()).slice(-2);
  for (let attempt = 0; attempt < 25; attempt++) {
    let suffix = '';
    for (let i = 0; i < 5; i++) {
      suffix += TRACKING_ALPHABET[crypto.randomInt(0, TRACKING_ALPHABET.length)];
    }
    const candidate = `SA-${yy}-${suffix}`;
    const [existing] = await conn.query(
      'SELECT id FROM consultations WHERE tracking_code = ? LIMIT 1',
      [candidate]
    );
    if (existing.length === 0) {
      return candidate;
    }
  }
  const fallback = crypto.randomBytes(3).toString('hex').toUpperCase().replace(/0/g, '7').replace(/1/g, '9').slice(0, 5);
  return `SA-${yy}-${fallback}`;
}

/**
 * Samarkan judul naskah untuk tampilan publik (3 kata pertama + "...").
 */
function maskManuscriptTitle(title) {
  const clean = String(title || '').trim();
  if (!clean) return '***';
  const words = clean.split(/\s+/);
  if (words.length <= 3) {
    const preview = words.slice(0, Math.max(1, words.length - 1)).join(' ');
    return `${preview}...`;
  }
  return `${words.slice(0, 3).join(' ')}...`;
}

/**
 * Membuat kode konsultasi unik SA-YYYY-NNNN.
 * Menggunakan transaksi agar tidak ada race condition.
 */
async function generateCode(conn) {
  const year = new Date().getFullYear();
  const prefix = `SA-${year}-`;

  const [rows] = await conn.query(
    `SELECT code FROM consultations WHERE code LIKE ? ORDER BY id DESC LIMIT 1 FOR UPDATE`,
    [`${prefix}%`]
  );

  let nextNum = 1;
  if (rows.length > 0) {
    const lastCode = rows[0].code; // mis: SA-2026-0042
    const parts = lastCode.split('-');
    nextNum = parseInt(parts[2], 10) + 1;
  }

  return `${prefix}${String(nextNum).padStart(4, '0')}`;
}

/**
 * Transisi status yang diizinkan.
 * Key = status saat ini, value = array status tujuan yang valid.
 */
const TRANSITIONS = {
  submitted: ['in_review', 'cancelled'],
  in_review: ['awaiting_payment', 'in_progress', 'cancelled'],
  awaiting_payment: ['in_progress', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

// ─── Klien ────────────────────────────────────────────────────────────────────

/**
 * POST /api/consultations
 * Klien mengajukan konsultasi baru.
 * Buat satu tagihan pending di payments: base_amount = harga layanan, unique_code = 1..999, amount = base_amount + unique_code.
 * Status konsultasi tetap 'submitted'.
 */
async function createConsultation(req, res) {
  const clientId = req.user.id;
  const {
    service_id,
    manuscript_title,
    field,
    target_index,
    target_quartile,
    target_journal,
    notes,
    mask_title_public,
    consultation_mode,
    preferred_consultant_id,
    requested_session_at,
  } = req.body || {};

  // Validasi input wajib
  if (!service_id || !manuscript_title) {
    return res.status(400).json({ message: 'service_id dan manuscript_title wajib diisi' });
  }
  if (String(manuscript_title).trim().length < 5) {
    return res.status(400).json({ message: 'Judul naskah minimal 5 karakter' });
  }
  if (target_index && !VALID_INDICES.includes(target_index)) {
    return res
      .status(400)
      .json({ message: `target_index tidak valid. Gunakan: ${VALID_INDICES.filter(Boolean).join(', ')}` });
  }
  if (target_quartile && !VALID_QUARTILES.includes(target_quartile)) {
    return res
      .status(400)
      .json({ message: `target_quartile tidak valid. Gunakan: ${VALID_QUARTILES.filter(Boolean).join(', ')}` });
  }

  const mode = consultation_mode ? String(consultation_mode).trim() : 'async';
  if (!VALID_MODES.includes(mode)) {
    return res.status(400).json({ message: `consultation_mode tidak valid. Gunakan: ${VALID_MODES.join(', ')}` });
  }

  let preferredConsultantId = null;
  if (preferred_consultant_id !== undefined && preferred_consultant_id !== null && preferred_consultant_id !== '') {
    const parsedPref = parseInt(preferred_consultant_id, 10);
    if (Number.isNaN(parsedPref) || parsedPref < 1) {
      return res.status(400).json({ message: 'ID preferensi pembimbing tidak valid' });
    }
    const [prefRows] = await pool.query(
      "SELECT id FROM users WHERE id = ? AND role = 'consultant' AND is_active = 1 LIMIT 1",
      [parsedPref]
    );
    if (prefRows.length === 0) {
      return res.status(400).json({ message: 'Pembimbing pilihan tidak ditemukan atau tidak aktif' });
    }
    preferredConsultantId = parsedPref;
  }

  let requestedAt = null;
  if (mode !== 'async') {
    if (!requested_session_at) {
      return res.status(400).json({
        message: 'Usulan tanggal dan jam sesi wajib diisi untuk konsultasi Zoom atau Tatap Muka',
      });
    }
    requestedAt = parseMysqlDateTime(requested_session_at);
    if (!requestedAt) {
      return res.status(400).json({ message: 'Format tanggal & jam sesi tidak valid' });
    }
  } else if (requested_session_at) {
    requestedAt = parseMysqlDateTime(requested_session_at);
  }

  let defaultOfflineLocation = null;
  if (mode === 'offline') {
    const [locRows] = await pool.query(
      "SELECT `value` FROM settings WHERE `key` = 'offline_office_location' LIMIT 1"
    );
    defaultOfflineLocation = locRows[0]?.value ? String(locRows[0].value).trim() || null : null;
  }
  const initialSessionStatus = mode === 'async' ? 'not_needed' : 'requested';

  // Pastikan layanan ada dan aktif
  const [svcRows] = await pool.query(
    'SELECT id, price FROM services WHERE id = ? AND is_active = 1',
    [service_id]
  );
  if (svcRows.length === 0) {
    return res.status(404).json({ message: 'Layanan tidak ditemukan atau tidak aktif' });
  }
  const service = svcRows[0];
  const baseAmount = Number(service.price) || 0;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const code = await generateCode(conn);
    const trackingCode = await generateTrackingCode(conn);
    const maskFlag = mask_title_public === false || mask_title_public === 0 || mask_title_public === '0' ? 0 : 1;

    const [result] = await conn.query(
      `INSERT INTO consultations
         (code, tracking_code, client_id, service_id, manuscript_title, field, target_index, target_journal, target_quartile, notes,
          consultation_mode, preferred_consultant_id, requested_session_at, session_status, meeting_location, mask_title_public, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted')`,
      [
        code,
        trackingCode,
        clientId,
        service_id,
        String(manuscript_title).trim(),
        field ? String(field).trim() : null,
        target_index || null,
        target_journal ? String(target_journal).trim().slice(0, 255) : null,
        target_quartile || null,
        notes ? String(notes).trim() : null,
        mode,
        preferredConsultantId,
        requestedAt,
        initialSessionStatus,
        defaultOfflineLocation,
        maskFlag,
      ]
    );

    const consultationId = result.insertId;

    // Catat log status awal (tampil di pelacakan publik)
    await conn.query(
      `INSERT INTO consultation_status_logs (consultation_id, old_status, new_status, changed_by, public_note, is_public)
       VALUES (?, NULL, 'submitted', ?, ?, 1)`,
      [consultationId, clientId, 'Pengajuan konsultasi diterima oleh sistem']
    );

    // Buat tagihan pending di payments
    await createPendingPaymentForConsultation(conn, consultationId, baseAmount);

    await conn.commit();

    const [rows] = await pool.query(
      `SELECT c.*, s.name_id AS service_name_id, s.name_en AS service_name_en
         FROM consultations c
         JOIN services s ON s.id = c.service_id
        WHERE c.id = ?`,
      [consultationId]
    );

    // Notifikasi email non-blocking ke klien & admin (tidak menggagalkan respons)
    const clientContact = await getUserContact(clientId);
    if (clientContact) {
      notifyConsultationSubmitted({
        consultation: rows[0],
        client: clientContact,
        serviceName: rows[0].service_name_id,
      });
    }

    return res.status(201).json({ message: 'Konsultasi berhasil diajukan', data: rows[0] });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// ─── GET list ─────────────────────────────────────────────────────────────────

/**
 * GET /api/consultations
 * - Klien: hanya miliknya
 * - Konsultan: yang ditugaskan padanya
 * - Admin: semua
 * Mendukung ?status= dan ?q= (cari kode atau judul), serta memuat unread_count per konsultasi.
 */
async function listConsultations(req, res) {
  const { role, id: userId } = req.user;
  const { status, q } = req.query;

  // Status pembayaran & bukti transfer hanya dikirim ke klien, admin, atau owner (bukan konsultan)
  const paymentMetaCols =
    role === 'consultant'
      ? ''
      : `,
           (
             SELECT p.status
               FROM payments p
              WHERE p.consultation_id = c.id
              ORDER BY p.id DESC
              LIMIT 1
           ) AS latest_payment_status,
           EXISTS(
             SELECT 1
               FROM payments p
              WHERE p.consultation_id = c.id
                AND p.proof_path IS NOT NULL
           ) AS has_payment_proof`;

  let sql = `
    SELECT c.id, c.code, c.tracking_code, c.service_id, c.client_id, c.consultant_id,
           c.manuscript_title, c.field, c.target_index, c.target_journal, c.target_quartile,
           c.consultation_mode, c.preferred_consultant_id, c.requested_session_at,
           c.scheduled_at, c.session_status, c.meeting_link, c.meeting_location,
           c.mask_title_public, c.status, c.deadline, c.rejection_reason, c.created_at, c.updated_at,
           COALESCE(c.deadline, DATE_ADD(c.created_at, INTERVAL 7 DAY)) AS estimated_deadline,
           s.name_id AS service_name_id, s.name_en AS service_name_en,
           u_client.name AS client_name,
           u_consultant.name AS consultant_name,
           u_pref.name AS preferred_consultant_name,
           (
             SELECT COUNT(*)
               FROM messages m
              WHERE m.consultation_id = c.id
                AND m.sender_id != ?
                AND m.is_read = 0
           ) AS unread_count${paymentMetaCols}
      FROM consultations c
      JOIN services s ON s.id = c.service_id
      JOIN users u_client ON u_client.id = c.client_id
      LEFT JOIN users u_consultant ON u_consultant.id = c.consultant_id
      LEFT JOIN users u_pref ON u_pref.id = c.preferred_consultant_id
  `;
  const conditions = [];
  const params = [userId]; // untuk subquery unread_count

  if (role === 'client') {
    conditions.push('c.client_id = ?');
    params.push(userId);
  } else if (role === 'consultant') {
    // Konsultan hanya melihat konsultasi yang ditugaskan padanya ATAU pengajuan baru ('submitted') yang belum memiliki konsultan
    conditions.push("(c.consultant_id = ? OR (c.consultant_id IS NULL AND c.status = 'submitted'))");
    params.push(userId);
  }
  // admin & owner: tanpa filter peran

  if (status && typeof status === 'string' && status.trim()) {
    conditions.push('c.status = ?');
    params.push(status.trim());
  }

  if (q && typeof q === 'string' && q.trim()) {
    conditions.push('(c.code LIKE ? OR c.tracking_code LIKE ? OR c.manuscript_title LIKE ?)');
    const searchTerm = `%${q.trim()}%`;
    params.push(searchTerm, searchTerm, searchTerm);
  }

  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }

  sql += ' ORDER BY c.created_at DESC';

  const [rows] = await pool.query(sql, params);
  res.json({ data: rows });
}

// ─── GET summary ──────────────────────────────────────────────────────────────

/**
 * GET /api/consultations/summary
 * Jumlah konsultasi per status sesuai peran pemanggil (untuk tab filter).
 */
async function getConsultationsSummary(req, res) {
  const { role, id: userId } = req.user;

  let sql = `
    SELECT status, COUNT(*) AS count
      FROM consultations
  `;
  const conditions = [];
  const params = [];

  if (role === 'client') {
    conditions.push('client_id = ?');
    params.push(userId);
  } else if (role === 'consultant') {
    conditions.push("(consultant_id = ? OR (consultant_id IS NULL AND status = 'submitted'))");
    params.push(userId);
  }

  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }

  sql += ' GROUP BY status';

  const [rows] = await pool.query(sql, params);

  const allStatuses = [
    'submitted',
    'awaiting_payment',
    'in_review',
    'in_progress',
    'revision',
    'completed',
    'cancelled',
  ];

  const summary = { total: 0 };
  allStatuses.forEach((s) => {
    summary[s] = 0;
  });

  rows.forEach((r) => {
    summary[r.status] = Number(r.count);
    summary.total += Number(r.count);
  });

  res.json({ data: summary });
}

// ─── GET detail ───────────────────────────────────────────────────────────────

/**
 * GET /api/consultations/:id
 * Cek bahwa peminta adalah pihak yang terkait.
 * Memuat:
 * - nama konsultan yang ditugaskan
 * - daftar naskah (id, versi, nama file asli, pengunggah dan perannya, tanggal)
 * - riwayat status dari consultation_status_logs (status lama, baru, pelaku, waktu)
 * - ringkasan pembayaran terbaru (status, total)
 * - jumlah pesan belum dibaca
 */
async function getConsultation(req, res) {
  const { role, id: userId } = req.user;
  const consultationId = req.params.id;

  const [rows] = await pool.query(
    `SELECT c.*,
            COALESCE(c.deadline, DATE_ADD(c.created_at, INTERVAL 7 DAY)) AS estimated_deadline,
            s.name_id AS service_name_id, s.name_en AS service_name_en, s.price AS service_price,
            u_client.name AS client_name, u_client.email AS client_email,
            u_client.whatsapp AS client_whatsapp,
            u_consultant.name AS consultant_name, u_consultant.email AS consultant_email,
            u_pref.name AS preferred_consultant_name
       FROM consultations c
       JOIN services s ON s.id = c.service_id
       JOIN users u_client ON u_client.id = c.client_id
       LEFT JOIN users u_consultant ON u_consultant.id = c.consultant_id
       LEFT JOIN users u_pref ON u_pref.id = c.preferred_consultant_id
      WHERE c.id = ?`,
    [consultationId]
  );
  if (rows.length === 0) {
    return res.status(404).json({ message: 'Konsultasi tidak ditemukan' });
  }

  const c = rows[0];

  // Periksa hak akses berdasarkan peran
  if (role === 'client' && c.client_id !== userId) {
    return res.status(403).json({ message: 'Anda tidak memiliki akses ke konsultasi ini' });
  }
  if (role === 'consultant') {
    const isAssigned = c.consultant_id === userId;
    const isUnassignedSubmitted = c.consultant_id === null && c.status === 'submitted';
    if (!isAssigned && !isUnassignedSubmitted) {
      return res.status(403).json({ message: 'Anda tidak memiliki akses ke konsultasi ini' });
    }
  }

  // 1. Daftar naskah (id, versi, nama file asli, status review naskah, catatan revisi, pengunggah)
  const [manuscripts] = await pool.query(
    `SELECT m.id, m.version, m.original_name, m.size_bytes, m.mime_type, m.status, m.change_summary, m.file_type, m.created_at,
            u.id AS uploader_id, u.name AS uploader_name, u.role AS uploader_role
       FROM manuscripts m
       JOIN users u ON u.id = m.uploaded_by
      WHERE m.consultation_id = ?
      ORDER BY m.version ASC`,
    [consultationId]
  );

  // 2. Riwayat status dari consultation_status_logs (status lama, baru, catatan alasan, catatan publik, pelaku, waktu)
  const [statusLogs] = await pool.query(
    `SELECT l.id, l.old_status, l.new_status, l.notes, l.public_note, l.is_public, l.created_at,
            u.id AS changer_id, u.name AS changer_name, u.role AS changer_role
       FROM consultation_status_logs l
       LEFT JOIN users u ON u.id = l.changed_by
      WHERE l.consultation_id = ?
      ORDER BY l.created_at ASC, l.id ASC`,
    [consultationId]
  );

  // 3. Ringkasan pembayaran terbaru (otomatis pulihkan bila konsultasi lama belum punya baris payments)
  const [paymentRows] = await pool.query(
    `SELECT id, amount, base_amount, unique_code, method, status, proof_path, reject_note, created_at, updated_at
       FROM payments
      WHERE consultation_id = ?
      ORDER BY id DESC LIMIT 1`,
    [consultationId]
  );
  let latestPayment = paymentRows.length > 0 ? paymentRows[0] : null;
  if (!latestPayment && c.status !== 'cancelled' && role !== 'owner') {
    latestPayment = await ensurePaymentForConsultation(consultationId, c.service_price);
  }

  // 4. Jumlah pesan belum dibaca
  const [unreadRows] = await pool.query(
    `SELECT COUNT(*) AS count
       FROM messages
      WHERE consultation_id = ?
        AND sender_id != ?
        AND is_read = 0`,
    [consultationId, userId]
  );
  const unreadCount = Number(unreadRows[0]?.count || 0);

  // 5. Review terstruktur dari pembimbing
  const [reviews] = await pool.query(
    `SELECT r.*, u.name AS reviewer_name, u.role AS reviewer_role,
            m.version AS manuscript_version, m.original_name AS manuscript_name
       FROM manuscript_reviews r
       JOIN users u ON u.id = r.reviewer_id
       LEFT JOIN manuscripts m ON m.id = r.manuscript_id
      WHERE r.consultation_id = ?
      ORDER BY r.created_at ASC`,
    [consultationId]
  );

  // 6. Ulasan / rating klien (jika ada)
  const [ratingRows] = await pool.query(
    `SELECT r.*, u.name AS client_name
       FROM consultation_ratings r
       JOIN users u ON u.id = r.client_id
      WHERE r.consultation_id = ?
      LIMIT 1`,
    [consultationId]
  );
  const rating = ratingRows.length > 0 ? ratingRows[0] : null;

  // Privacy filtering: Pembimbing hanya melihat status pembayaran (Lunas/Belum), tanpa nominal rupiah klien
  let filteredPaymentSummary = null;
  let filteredLatestPayment = null;
  if (latestPayment) {
    if (role === 'consultant') {
      filteredPaymentSummary = {
        status: latestPayment.status,
        is_paid: latestPayment.status === 'paid',
      };
      filteredLatestPayment = {
        status: latestPayment.status,
        is_paid: latestPayment.status === 'paid',
      };
    } else {
      filteredPaymentSummary = {
        status: latestPayment.status,
        total: latestPayment.amount,
        base_amount: latestPayment.base_amount,
        unique_code: latestPayment.unique_code,
      };
      filteredLatestPayment = latestPayment;
    }
  }

  const responseData = {
    ...c,
    manuscripts,
    status_logs: statusLogs,
    reviews,
    rating,
    latest_payment: filteredLatestPayment,
    payment_summary: filteredPaymentSummary,
    unread_count: unreadCount,
  };

  res.json({ data: responseData });
}

// ─── Assign konsultan ─────────────────────────────────────────────────────────

/**
 * PATCH /api/consultations/:id/assign
 * Admin menugaskan konsultan ke konsultasi.
 */
async function assignConsultant(req, res) {
  const { consultant_id } = req.body || {};
  if (!consultant_id) {
    return res.status(400).json({ message: 'consultant_id wajib diisi' });
  }

  // Pastikan user tersebut memang konsultan
  const [consRows] = await pool.query(
    "SELECT id FROM users WHERE id = ? AND role = 'consultant' AND is_active = 1",
    [consultant_id]
  );
  if (consRows.length === 0) {
    return res.status(404).json({ message: 'Konsultan tidak ditemukan atau tidak aktif' });
  }

  const [cRows] = await pool.query('SELECT id FROM consultations WHERE id = ?', [req.params.id]);
  if (cRows.length === 0) {
    return res.status(404).json({ message: 'Konsultasi tidak ditemukan' });
  }

  await pool.query('UPDATE consultations SET consultant_id = ? WHERE id = ?', [
    consultant_id,
    req.params.id,
  ]);

  const [rows] = await pool.query(
    `SELECT c.id, c.code, c.status, c.consultant_id,
            u.name AS consultant_name
       FROM consultations c
       LEFT JOIN users u ON u.id = c.consultant_id
      WHERE c.id = ?`,
    [req.params.id]
  );
  res.json({ message: 'Konsultan berhasil ditugaskan', data: rows[0] });
}

// ─── Update status ────────────────────────────────────────────────────────────

/**
 * PATCH /api/consultations/:id/status
 * Konsultan atau admin mengubah status konsultasi dengan validasi transisi.
 * Klien boleh membatalkan selama belum in_progress.
 */
async function updateStatus(req, res) {
  const { role, id: userId } = req.user;
  const { status: newStatus, notes, public_note, is_public } = req.body || {};

  if (!newStatus) {
    return res.status(400).json({ message: 'status wajib diisi' });
  }

  const [cRows] = await pool.query('SELECT * FROM consultations WHERE id = ?', [req.params.id]);
  if (cRows.length === 0) {
    return res.status(404).json({ message: 'Konsultasi tidak ditemukan' });
  }
  const consultation = cRows[0];

  // Periksa hak akses
  if (role === 'client') {
    // Klien hanya boleh membatalkan, dan hanya sebelum in_progress
    if (newStatus !== 'cancelled') {
      return res.status(403).json({ message: 'Klien hanya dapat membatalkan konsultasi' });
    }
    if (consultation.client_id !== userId) {
      return res.status(403).json({ message: 'Anda tidak memiliki akses ke konsultasi ini' });
    }
    const noCancel = ['in_progress', 'completed', 'cancelled'];
    if (noCancel.includes(consultation.status)) {
      return res
        .status(422)
        .json({ message: 'Konsultasi tidak dapat dibatalkan pada status ini' });
    }
    if (!notes || String(notes).trim().length < 3) {
      return res.status(400).json({ message: 'Alasan pembatalan wajib diisi (minimal 3 karakter)' });
    }
  } else if (role === 'consultant') {
    const isAssigned = consultation.consultant_id === userId;
    const isUnassignedSubmitted = consultation.consultant_id === null && consultation.status === 'submitted';
    if (!isAssigned && !isUnassignedSubmitted) {
      return res.status(403).json({ message: 'Konsultasi ini tidak ditugaskan kepada Anda' });
    }
    if (newStatus === 'cancelled' && (!notes || String(notes).trim().length < 3)) {
      return res.status(400).json({ message: 'Alasan penolakan / pembatalan wajib diisi' });
    }
  }
  // Admin: akses penuh

  // Validasi transisi
  const allowed = TRANSITIONS[consultation.status] || [];
  if (!allowed.includes(newStatus)) {
    return res.status(422).json({
      message: `Tidak dapat berpindah dari '${consultation.status}' ke '${newStatus}'`,
    });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const updateFields = ['status = ?', 'updated_at = NOW()'];
    const updateParams = [newStatus];

    // Jika konsultan menerima konsultasi yang belum di-assign (consultant_id IS NULL):
    if (role === 'consultant' && !consultation.consultant_id && (newStatus === 'in_review' || newStatus === 'in_progress')) {
      updateFields.push('consultant_id = ?');
      updateParams.push(userId);
    }

    if (newStatus === 'cancelled') {
      updateFields.push('rejection_reason = ?');
      updateParams.push(String(notes || '').trim());
    }
    updateParams.push(req.params.id);

    await conn.query(
      `UPDATE consultations SET ${updateFields.join(', ')} WHERE id = ?`,
      updateParams
    );

    const isPublicFlag =
      is_public === false || is_public === 0 || is_public === '0' ? 0 : 1;
    const cleanPublicNote =
      public_note !== undefined && public_note !== null && String(public_note).trim()
        ? String(public_note).trim().slice(0, 1000)
        : null;

    await conn.query(
      `INSERT INTO consultation_status_logs (consultation_id, old_status, new_status, notes, changed_by, public_note, is_public)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        req.params.id,
        consultation.status,
        newStatus,
        notes ? String(notes).trim() : null,
        userId,
        cleanPublicNote,
        isPublicFlag,
      ]
    );

    await conn.commit();

    const [rows] = await pool.query(
      'SELECT id, code, tracking_code, status, updated_at FROM consultations WHERE id = ?',
      [req.params.id]
    );

    // Notifikasi email non-blocking ke klien: status baru + catatan publik + tautan /cek-paper
    const statusClient = await getUserContact(consultation.client_id);
    if (statusClient) {
      notifyConsultationStatusChanged({
        consultation: { ...consultation, ...rows[0] },
        client: statusClient,
        newStatus,
        publicNote: isPublicFlag ? cleanPublicNote : null,
      });
    }

    return res.json({ message: 'Status berhasil diperbarui', data: rows[0] });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * POST /api/consultations/:id/reviews
 * Konsultan mengirimkan form review terstruktur per versi naskah.
 */
async function submitManuscriptReview(req, res) {
  const { role, id: userId } = req.user;
  const consultationId = req.params.id;
  const { manuscript_id, summary, improvement_points, journal_recommendations, verdict } = req.body || {};

  if (!manuscript_id || !summary || String(summary).trim().length < 5) {
    return res.status(400).json({ message: 'Pilih naskah dan isi ringkasan review (minimal 5 karakter)' });
  }

  const validVerdicts = ['reviewed', 'revision_needed', 'approved'];
  const finalVerdict = validVerdicts.includes(verdict) ? verdict : 'reviewed';

  const [cRows] = await pool.query('SELECT * FROM consultations WHERE id = ?', [consultationId]);
  if (cRows.length === 0) return res.status(404).json({ message: 'Konsultasi tidak ditemukan' });
  const consultation = cRows[0];

  if (role === 'consultant' && consultation.consultant_id !== userId) {
    return res.status(403).json({ message: 'Konsultasi ini tidak ditugaskan kepada Anda' });
  }

  if (['cancelled', 'completed'].includes(consultation.status)) {
    return res.status(422).json({
      message: `Konsultasi telah ${consultation.status === 'cancelled' ? 'dibatalkan' : 'selesai'}. Tidak dapat mengirim review.`
    });
  }

  let attachmentPath = null;
  let attachmentName = null;
  if (req.file) {
    const buf = req.file.buffer;
    const isPdf = buf && buf.length >= 4 && buf.slice(0, 4).equals(Buffer.from([0x25, 0x50, 0x44, 0x46]));
    const isDocx = buf && buf.length >= 4 && buf.slice(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]));
    if (!isPdf && !isDocx) {
      return res.status(400).json({
        message: 'Tipe file lampiran tidak valid. Hanya file PDF dan DOCX asli yang diizinkan',
      });
    }
    attachmentName = path.basename(req.file.originalname).replace(/[^a-zA-Z0-9._\-\s()]/g, '_');
    const ext = path.extname(req.file.originalname).toLowerCase();
    const finalName = `review_${consultationId}_m${manuscript_id}_${crypto.randomBytes(6).toString('hex')}${ext}`;
    const destDir = path.join(__dirname, '..', '..', 'uploads', 'reviews');
    if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });
    const finalPath = path.join(destDir, finalName);
    fs.writeFileSync(finalPath, req.file.buffer);
    attachmentPath = path.join('uploads', 'reviews', finalName);
  }

  const [result] = await pool.query(
    `INSERT INTO manuscript_reviews
       (consultation_id, manuscript_id, reviewer_id, summary, improvement_points, journal_recommendations, attachment_path, attachment_name, verdict)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      consultationId,
      manuscript_id,
      userId,
      String(summary).trim(),
      improvement_points ? String(improvement_points).trim() : null,
      journal_recommendations ? String(journal_recommendations).trim() : null,
      attachmentPath,
      attachmentName,
      finalVerdict,
    ]
  );

  // Perbarui status naskah terkait
  await pool.query('UPDATE manuscripts SET status = ? WHERE id = ?', [finalVerdict, manuscript_id]);

  const [createdRows] = await pool.query(
    `SELECT r.*, u.name AS reviewer_name, u.role AS reviewer_role
       FROM manuscript_reviews r
       JOIN users u ON u.id = r.reviewer_id
      WHERE r.id = ?`,
    [result.insertId]
  );

  return res.status(201).json({ message: 'Review naskah berhasil dikirim', data: createdRows[0] });
}

/**
 * POST /api/consultations/:id/ratings
 * Klien memberikan ulasan & rating bintang (1-5) saat konsultasi telah berstatus Selesai.
 */
async function submitConsultationRating(req, res) {
  const { role, id: userId } = req.user;
  const consultationId = req.params.id;
  const { rating, comment } = req.body || {};

  const numRating = Number(rating);
  if (!numRating || numRating < 1 || numRating > 5) {
    return res.status(400).json({ message: 'Rating harus antara 1 sampai 5 bintang' });
  }

  const [cRows] = await pool.query('SELECT * FROM consultations WHERE id = ?', [consultationId]);
  if (cRows.length === 0) return res.status(404).json({ message: 'Konsultasi tidak ditemukan' });
  const consultation = cRows[0];

  if (role !== 'client' || consultation.client_id !== userId) {
    return res.status(403).json({ message: 'Hanya klien pemilik yang dapat memberikan ulasan' });
  }

  if (consultation.status !== 'completed') {
    return res.status(422).json({ message: 'Ulasan hanya dapat diberikan setelah konsultasi berstatus Selesai' });
  }

  // Cek apakah sudah pernah mengulas
  const [existing] = await pool.query('SELECT id FROM consultation_ratings WHERE consultation_id = ?', [consultationId]);
  if (existing.length > 0) {
    return res.status(422).json({ message: 'Anda sudah pernah memberikan ulasan untuk konsultasi ini' });
  }

  await pool.query(
    `INSERT INTO consultation_ratings (consultation_id, client_id, rating, comment)
     VALUES (?, ?, ?, ?)`,
    [consultationId, userId, numRating, comment ? String(comment).trim() : null]
  );

  const [rows] = await pool.query('SELECT * FROM consultation_ratings WHERE consultation_id = ?', [consultationId]);
  return res.status(201).json({ message: 'Terima kasih atas ulasan dan penilaian Anda!', data: rows[0] });
}

/**
 * GET /api/consultations/reviews/:reviewId/attachment
 * Unduh file lampiran review (anotasi/catatan).
 */
async function downloadReviewAttachment(req, res) {
  const { role, id: userId } = req.user;
  const { reviewId } = req.params;

  const [rRows] = await pool.query(
    `SELECT r.*, c.client_id, c.consultant_id
       FROM manuscript_reviews r
       JOIN consultations c ON c.id = r.consultation_id
      WHERE r.id = ?`,
    [reviewId]
  );
  if (rRows.length === 0) {
    return res.status(404).json({ message: 'Review tidak ditemukan' });
  }
  const review = rRows[0];
  if (!review.attachment_path) {
    return res.status(404).json({ message: 'Lampiran tidak ditemukan' });
  }

  if (role === 'client' && review.client_id !== userId) {
    return res.status(403).json({ message: 'Anda tidak memiliki akses ke lampiran ini' });
  }
  if (role === 'consultant' && review.consultant_id !== userId) {
    return res.status(403).json({ message: 'Konsultasi ini tidak ditugaskan kepada Anda' });
  }

  const absolutePath = path.join(__dirname, '..', '..', review.attachment_path);
  if (!fs.existsSync(absolutePath)) {
    return res.status(404).json({ message: 'File tidak ditemukan di server' });
  }

  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${encodeURIComponent(review.attachment_name || 'lampiran_review')}"`
  );
  res.sendFile(absolutePath);
}

/**
 * GET /api/public/tracking/:code
 * Pelacakan progres naskah secara publik tanpa login menggunakan tracking_code.
 * PRIVASI KETAT: TIDAK pernah mengembalikan nama klien, email, nomor HP, harga, chat, atau file.
 */
async function getPublicTracking(req, res) {
  const rawCode = String(req.params.code || '').trim().toUpperCase();
  if (!rawCode || rawCode.length < 5 || rawCode.length > 25) {
    return res.status(400).json({ message: 'Format kode pelacakan tidak valid' });
  }

  const [rows] = await pool.query(
    `SELECT c.id, c.tracking_code, c.manuscript_title, c.mask_title_public,
            c.status, c.target_index, c.target_quartile, c.target_journal,
            c.created_at, c.updated_at,
            s.name_id AS service_name_id, s.name_en AS service_name_en
       FROM consultations c
       JOIN services s ON s.id = c.service_id
      WHERE UPPER(c.tracking_code) = ?
      LIMIT 1`,
    [rawCode]
  );

  if (rows.length === 0) {
    return res.status(404).json({ message: 'Kode pelacakan naskah tidak ditemukan' });
  }

  const row = rows[0];
  const isMasked = row.mask_title_public === null || row.mask_title_public === undefined
    ? true
    : Boolean(Number(row.mask_title_public));

  const [logs] = await pool.query(
    `SELECT id, old_status, new_status, public_note, created_at
       FROM consultation_status_logs
      WHERE consultation_id = ? AND is_public = 1
      ORDER BY created_at ASC, id ASC`,
    [row.id]
  );

  const progressPercent = Object.prototype.hasOwnProperty.call(TRACKING_PROGRESS, row.status)
    ? TRACKING_PROGRESS[row.status]
    : 0;

  return res.json({
    data: {
      tracking_code: row.tracking_code,
      status: row.status,
      progress_percent: progressPercent,
      title_display: isMasked ? maskManuscriptTitle(row.manuscript_title) : row.manuscript_title,
      is_title_masked: isMasked,
      service_name_id: row.service_name_id,
      service_name_en: row.service_name_en,
      target_index: row.target_index,
      target_quartile: row.target_quartile,
      target_journal: row.target_journal,
      created_at: row.created_at,
      updated_at: row.updated_at,
      timeline: logs.map((l) => ({
        id: l.id,
        old_status: l.old_status,
        new_status: l.new_status,
        public_note: l.public_note || null,
        created_at: l.created_at,
      })),
    },
  });
}

// ─── PATCH session schedule ───────────────────────────────────────────────────

/**
 * PATCH /api/consultations/:id/session
 * Hanya Admin atau Konsultan yang ditugaskan (Client & Owner ditolak 403).
 * Mengatur/mengonfirmasi mode sesi (async/zoom/offline), jadwal resmi, link Zoom atau lokasi offline,
 * serta mengecek bentrok jadwal pembimbing dalam rentang < 60 menit.
 */
async function updateConsultationSession(req, res) {
  const { role, id: userId } = req.user;
  const consultationId = parseInt(req.params.id, 10);

  if (Number.isNaN(consultationId) || consultationId < 1) {
    return res.status(404).json({ message: 'Konsultasi tidak ditemukan' });
  }
  if (!['admin', 'consultant'].includes(role)) {
    return res.status(403).json({ message: 'Anda tidak memiliki akses mengubah jadwal sesi' });
  }

  const [cRows] = await pool.query('SELECT * FROM consultations WHERE id = ? LIMIT 1', [consultationId]);
  if (cRows.length === 0) {
    return res.status(404).json({ message: 'Konsultasi tidak ditemukan' });
  }
  const c = cRows[0];

  if (role === 'consultant' && c.consultant_id !== userId) {
    return res.status(403).json({ message: 'Konsultasi ini tidak ditugaskan kepada Anda' });
  }
  if (['completed', 'cancelled'].includes(c.status)) {
    return res.status(422).json({ message: 'Jadwal sesi tidak dapat diubah karena konsultasi telah selesai atau dibatalkan' });
  }

  const body = req.body || {};
  const nextMode = body.consultation_mode !== undefined ? String(body.consultation_mode).trim() : c.consultation_mode;
  if (!VALID_MODES.includes(nextMode)) {
    return res.status(400).json({ message: `Mode konsultasi tidak valid. Gunakan: ${VALID_MODES.join(', ')}` });
  }

  const defaultStatus = nextMode === 'async' ? 'not_needed' : c.session_status === 'not_needed' ? 'requested' : c.session_status;
  const nextSessionStatus =
    body.session_status !== undefined ? String(body.session_status).trim() : defaultStatus;
  if (!VALID_SESSION_STATUSES.includes(nextSessionStatus)) {
    return res.status(400).json({ message: 'Status sesi konsultasi tidak valid' });
  }

  let nextScheduledAt = c.scheduled_at ? parseMysqlDateTime(c.scheduled_at) : null;
  if (body.scheduled_at !== undefined) {
    if (body.scheduled_at === null || body.scheduled_at === '') {
      nextScheduledAt = null;
    } else {
      nextScheduledAt = parseMysqlDateTime(body.scheduled_at);
      if (!nextScheduledAt) {
        return res.status(400).json({ message: 'Format tanggal & jam sesi tidak valid' });
      }
    }
  }

  if (nextMode !== 'async' && ['confirmed', 'rescheduled'].includes(nextSessionStatus) && !nextScheduledAt) {
    return res.status(400).json({ message: 'Tanggal dan jam sesi resmi wajib diisi saat mengonfirmasi jadwal' });
  }

  let nextLink = body.meeting_link !== undefined ? String(body.meeting_link || '').trim() || null : c.meeting_link;
  let nextLocation = body.meeting_location !== undefined ? String(body.meeting_location || '').trim() || null : c.meeting_location;
  const nextNotes = body.meeting_notes !== undefined ? String(body.meeting_notes || '').trim().slice(0, 1000) || null : c.meeting_notes;

  if (nextMode === 'zoom') {
    if (nextLink && !isSafeHttpUrl(nextLink)) {
      return res.status(400).json({ message: 'Link Zoom / Meeting harus berupa URL http:// atau https:// yang valid' });
    }
    if (nextSessionStatus === 'confirmed' && !nextLink) {
      return res.status(400).json({ message: 'Link Zoom / Meeting wajib diisi saat mengonfirmasi sesi online' });
    }
    if (body.meeting_location === undefined) {
      nextLocation = null;
    }
  } else if (nextMode === 'offline') {
    if (!nextLocation) {
      const [locRows] = await pool.query(
        "SELECT `value` FROM settings WHERE `key` = 'offline_office_location' LIMIT 1"
      );
      nextLocation = locRows[0]?.value ? String(locRows[0].value).trim() || null : null;
    }
    if (nextSessionStatus === 'confirmed' && !nextLocation) {
      return res.status(400).json({
        message: 'Lokasi pertemuan offline wajib diisi (atau atur alamat kantor default di Pengaturan Admin)',
      });
    }
    if (body.meeting_link === undefined) {
      nextLink = null;
    }
  }

  // Cegah bentrok jadwal pembimbing yang sama dalam rentang < 60 menit
  if (
    nextMode !== 'async' &&
    ['confirmed', 'rescheduled'].includes(nextSessionStatus) &&
    nextScheduledAt &&
    c.consultant_id
  ) {
    const [conflicts] = await pool.query(
      `SELECT id, code, scheduled_at
         FROM consultations
        WHERE consultant_id = ?
          AND id != ?
          AND status NOT IN ('completed', 'cancelled')
          AND session_status IN ('confirmed', 'rescheduled')
          AND scheduled_at IS NOT NULL
          AND ABS(TIMESTAMPDIFF(MINUTE, scheduled_at, ?)) < 60
        LIMIT 1`,
      [c.consultant_id, consultationId, nextScheduledAt]
    );
    if (conflicts.length > 0) {
      return res.status(409).json({
        message: `Jadwal bentrok dengan sesi konsultasi ${conflicts[0].code} milik pembimbing ini (jeda minimal 60 menit antar sesi)`,
      });
    }
  }

  await pool.query(
    `UPDATE consultations
        SET consultation_mode = ?,
            scheduled_at = ?,
            session_status = ?,
            meeting_link = ?,
            meeting_location = ?,
            meeting_notes = ?,
            updated_at = NOW()
      WHERE id = ?`,
    [
      nextMode,
      nextScheduledAt,
      nextMode === 'async' ? 'not_needed' : nextSessionStatus,
      nextLink ? nextLink.slice(0, 500) : null,
      nextLocation ? nextLocation.slice(0, 255) : null,
      nextNotes,
      consultationId,
    ]
  );

  const [updatedRows] = await pool.query(
    `SELECT c.*, u_pref.name AS preferred_consultant_name
       FROM consultations c
       LEFT JOIN users u_pref ON u_pref.id = c.preferred_consultant_id
      WHERE c.id = ? LIMIT 1`,
    [consultationId]
  );

  if (['confirmed', 'rescheduled', 'completed'].includes(nextSessionStatus)) {
    const clientContact = await getUserContact(c.client_id);
    if (clientContact) {
      notifyConsultationSessionUpdated({
        consultation: updatedRows[0],
        client: clientContact,
      });
    }
  }

  return res.json({
    message: 'Jadwal sesi konsultasi berhasil diperbarui',
    data: updatedRows[0],
  });
}

module.exports = {
  createConsultation,
  listConsultations,
  getConsultationsSummary,
  getConsultation,
  assignConsultant,
  updateStatus,
  submitManuscriptReview,
  submitConsultationRating,
  downloadReviewAttachment,
  getPublicTracking,
  updateConsultationSession,
};
