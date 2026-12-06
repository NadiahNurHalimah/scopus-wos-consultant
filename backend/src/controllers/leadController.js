const crypto = require('crypto');
const pool = require('../config/db');
const { notifyNewLead } = require('../services/emailService');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_LEAD_TYPES = ['individual_diagnosis', 'institution_mou', 'contact_message'];
const VALID_LEAD_STATUSES = ['new', 'contacted', 'negotiation', 'converted', 'archived'];
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

async function generateLeadCode() {
  const yy = String(new Date().getFullYear()).slice(-2);
  for (let attempt = 0; attempt < 20; attempt++) {
    let suffix = '';
    for (let i = 0; i < 5; i++) {
      suffix += CODE_ALPHABET[crypto.randomInt(0, CODE_ALPHABET.length)];
    }
    const candidate = `LD-${yy}-${suffix}`;
    const [existing] = await pool.query(
      'SELECT id FROM consultation_leads WHERE lead_code = ? LIMIT 1',
      [candidate]
    );
    if (existing.length === 0) return candidate;
  }
  return `LD-${yy}-${crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 5)}`;
}

function buildLeadWhatsappUrl(lead) {
  const adminWa = String(process.env.ADMIN_WHATSAPP || '6285791050694').replace(/\D/g, '');
  const typeLabels = {
    individual_diagnosis: 'Diagnosa Naskah Gratis',
    institution_mou: 'Kerjasama Institusi / MoU',
    contact_message: 'Pertanyaan Umum',
  };
  const lines = [
    `Halo Admin Scientia Advantage, saya telah mengisi formulir ${typeLabels[lead.lead_type] || 'Diagnosa Gratis'}.`,
    '',
    `Kode Diagnosa: ${lead.lead_code}`,
    `Nama: ${lead.full_name}`,
    lead.affiliation ? `Institusi: ${lead.affiliation}` : null,
    lead.subject_area ? `Bidang Ilmu: ${lead.subject_area}` : null,
    lead.target_index ? `Target Indeks: ${lead.target_index}` : null,
    lead.draft_condition ? `Kondisi Draf: ${lead.draft_condition}` : null,
    lead.participant_estimate ? `Estimasi Peserta: ${lead.participant_estimate}` : null,
    lead.notes ? `Catatan: ${lead.notes}` : null,
    '',
    'Mohon arahan dan rekomendasi langkah selanjutnya. Terima kasih.',
  ].filter((l) => l !== null);

  return `https://wa.me/${adminWa}?text=${encodeURIComponent(lines.join('\n'))}`;
}

/**
 * POST /api/public/leads
 * Formulir Diagnosa Gratis / Kerjasama Institusi / Pesan Kontak tanpa login.
 * Dilindungi rate-limiter + honeypot field tersembunyi.
 */
async function createPublicLead(req, res) {
  const body = req.body || {};

  // Validasi honeypot anti-bot: field tersembunyi harus selalu kosong
  if (body.website || body.company_url || body.hp_token) {
    return res.status(400).json({ message: 'Permintaan tidak dapat diproses' });
  }

  const leadType = VALID_LEAD_TYPES.includes(body.lead_type)
    ? body.lead_type
    : 'individual_diagnosis';
  const fullName = String(body.full_name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const whatsapp = String(body.whatsapp || '').trim();
  const affiliation = body.affiliation ? String(body.affiliation).trim().slice(0, 180) : null;
  const subjectArea = body.subject_area ? String(body.subject_area).trim().slice(0, 160) : null;
  const targetIndex = body.target_index ? String(body.target_index).trim().slice(0, 50) : null;
  const draftCondition = body.draft_condition ? String(body.draft_condition).trim().slice(0, 80) : null;
  const notes = body.notes ? String(body.notes).trim().slice(0, 2000) : null;

  let participantEstimate = null;
  if (body.participant_estimate !== undefined && body.participant_estimate !== null && body.participant_estimate !== '') {
    const parsed = parseInt(body.participant_estimate, 10);
    if (Number.isNaN(parsed) || parsed < 1 || parsed > 10000) {
      return res.status(400).json({ message: 'Estimasi jumlah peserta tidak valid' });
    }
    participantEstimate = parsed;
  }

  if (fullName.length < 2) {
    return res.status(400).json({ message: 'Nama lengkap wajib diisi (minimal 2 karakter)' });
  }
  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ message: 'Format email tidak valid' });
  }
  if (whatsapp.replace(/\D/g, '').length < 8) {
    return res.status(400).json({ message: 'Nomor WhatsApp wajib diisi dengan format yang benar' });
  }

  const leadCode = await generateLeadCode();

  const [result] = await pool.query(
    `INSERT INTO consultation_leads
       (lead_code, lead_type, full_name, email, whatsapp, affiliation,
        subject_area, target_index, draft_condition, participant_estimate, notes, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new')`,
    [
      leadCode,
      leadType,
      fullName.slice(0, 120),
      email.slice(0, 190),
      whatsapp.slice(0, 30),
      affiliation,
      subjectArea,
      targetIndex,
      draftCondition,
      participantEstimate,
      notes,
    ]
  );

  const [rows] = await pool.query('SELECT * FROM consultation_leads WHERE id = ?', [result.insertId]);
  const createdLead = rows[0];

  // Kirim email notifikasi ke admin secara non-blocking (gagal SMTP hanya dicatat di log)
  notifyNewLead(createdLead);

  const whatsappUrl = buildLeadWhatsappUrl(createdLead);

  return res.status(201).json({
    message: 'Formulir diagnosa berhasil dikirim',
    data: {
      id: createdLead.id,
      lead_code: createdLead.lead_code,
      lead_type: createdLead.lead_type,
      full_name: createdLead.full_name,
      affiliation: createdLead.affiliation,
      subject_area: createdLead.subject_area,
      target_index: createdLead.target_index,
      draft_condition: createdLead.draft_condition,
      status: createdLead.status,
      created_at: createdLead.created_at,
      whatsapp_url: whatsappUrl,
    },
  });
}

/**
 * GET /api/admin/leads
 * Admin & Owner (monitoring) melihat daftar prospek/diagnosa masuk.
 */
async function adminListLeads(req, res) {
  const { status, lead_type, q } = req.query;

  let sql = `
    SELECT l.*, u.name AS handler_name
      FROM consultation_leads l
      LEFT JOIN users u ON u.id = l.handled_by
  `;
  const conditions = [];
  const params = [];

  if (status && VALID_LEAD_STATUSES.includes(status)) {
    conditions.push('l.status = ?');
    params.push(status);
  }
  if (lead_type && VALID_LEAD_TYPES.includes(lead_type)) {
    conditions.push('l.lead_type = ?');
    params.push(lead_type);
  }
  if (q && typeof q === 'string' && q.trim()) {
    const term = `%${q.trim()}%`;
    conditions.push(
      '(l.lead_code LIKE ? OR l.full_name LIKE ? OR l.email LIKE ? OR l.affiliation LIKE ? OR l.subject_area LIKE ?)'
    );
    params.push(term, term, term, term, term);
  }

  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }
  sql += ' ORDER BY l.created_at DESC';

  const [rows] = await pool.query(sql, params);
  const [summaryRows] = await pool.query(
    'SELECT status, COUNT(*) AS count FROM consultation_leads GROUP BY status'
  );

  const summary = { total: 0, new: 0, contacted: 0, negotiation: 0, converted: 0, archived: 0 };
  summaryRows.forEach((r) => {
    summary[r.status] = Number(r.count);
    summary.total += Number(r.count);
  });

  res.json({ data: rows, summary });
}

/**
 * PATCH /api/admin/leads/:id
 * Khusus Admin (Owner ditolak 403 di middleware route).
 */
async function adminUpdateLead(req, res) {
  const { status, notes } = req.body || {};

  const [existing] = await pool.query('SELECT * FROM consultation_leads WHERE id = ?', [req.params.id]);
  if (existing.length === 0) {
    return res.status(404).json({ message: 'Data prospek tidak ditemukan' });
  }

  const fields = [];
  const params = [];

  if (status !== undefined) {
    if (!VALID_LEAD_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Status prospek tidak valid' });
    }
    fields.push('status = ?');
    params.push(status);
  }

  if (notes !== undefined) {
    fields.push('notes = ?');
    params.push(notes === null ? null : String(notes).trim().slice(0, 2000));
  }

  if (fields.length === 0) {
    return res.status(400).json({ message: 'Tidak ada perubahan yang dikirim' });
  }

  fields.push('handled_by = ?');
  params.push(req.user.id);
  params.push(req.params.id);

  await pool.query(
    `UPDATE consultation_leads SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`,
    params
  );

  const [updated] = await pool.query(
    `SELECT l.*, u.name AS handler_name
       FROM consultation_leads l
       LEFT JOIN users u ON u.id = l.handled_by
      WHERE l.id = ?`,
    [req.params.id]
  );

  res.json({ message: 'Data prospek berhasil diperbarui', data: updated[0] });
}

module.exports = {
  createPublicLead,
  adminListLeads,
  adminUpdateLead,
};

