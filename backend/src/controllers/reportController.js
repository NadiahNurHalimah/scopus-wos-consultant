const pool = require('../config/db');

const VALID_TYPES = ['consultations', 'payments', 'leads'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Lindungi sel CSV dari formula injection Excel (=, +, -, @) dan escape tanda kutip.
 */
function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  let str = String(value);
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    str = value.toISOString().slice(0, 19).replace('T', ' ');
  }
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsv(headers, rows) {
  const lines = [
    headers.map((h) => escapeCsvCell(h.label)).join(','),
    ...rows.map((row) => headers.map((h) => escapeCsvCell(row[h.key])).join(',')),
  ];
  // UTF-8 BOM (\uFEFF) agar terbuka rapi di Microsoft Excel
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

/**
 * GET /api/admin/reports/export?type=consultations|payments|leads&from=&to=
 * Hak akses: admin dan owner (read-only monitoring).
 */
async function exportCsvReport(req, res) {
  const { type, from, to } = req.query;

  if (!type || !VALID_TYPES.includes(type)) {
    return res.status(400).json({
      message: "Parameter 'type' wajib diisi: consultations, payments, atau leads",
    });
  }

  if (from && !DATE_RE.test(String(from))) {
    return res.status(400).json({ message: 'Format tanggal "from" harus YYYY-MM-DD' });
  }
  if (to && !DATE_RE.test(String(to))) {
    return res.status(400).json({ message: 'Format tanggal "to" harus YYYY-MM-DD' });
  }
  if (from && to && String(from) > String(to)) {
    return res.status(400).json({ message: 'Tanggal mulai tidak boleh melebihi tanggal akhir' });
  }

  const conditions = [];
  const params = [];

  if (type === 'consultations') {
    if (from) {
      conditions.push('DATE(c.created_at) >= ?');
      params.push(String(from));
    }
    if (to) {
      conditions.push('DATE(c.created_at) <= ?');
      params.push(String(to));
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT c.code, c.tracking_code, c.manuscript_title, c.field,
              c.target_index, c.target_quartile, c.target_journal, c.status,
              s.name_id AS service_name, s.price AS service_price,
              u_client.name AS client_name, u_client.email AS client_email, u_client.institution AS client_institution,
              u_cons.name AS consultant_name,
              c.created_at, c.updated_at
         FROM consultations c
         JOIN services s ON s.id = c.service_id
         JOIN users u_client ON u_client.id = c.client_id
         LEFT JOIN users u_cons ON u_cons.id = c.consultant_id
        ${where}
        ORDER BY c.created_at DESC`,
      params
    );

    const headers = [
      { key: 'code', label: 'Kode Konsultasi' },
      { key: 'tracking_code', label: 'ID Paper Publik' },
      { key: 'status', label: 'Status' },
      { key: 'manuscript_title', label: 'Judul Naskah' },
      { key: 'field', label: 'Bidang Ilmu' },
      { key: 'target_index', label: 'Target Indeks' },
      { key: 'target_quartile', label: 'Target Kuartil' },
      { key: 'target_journal', label: 'Target Jurnal' },
      { key: 'service_name', label: 'Layanan' },
      { key: 'service_price', label: 'Biaya Layanan (IDR)' },
      { key: 'client_name', label: 'Nama Klien' },
      { key: 'client_email', label: 'Email Klien' },
      { key: 'client_institution', label: 'Institusi Klien' },
      { key: 'consultant_name', label: 'Pembimbing' },
      { key: 'created_at', label: 'Tanggal Pengajuan' },
      { key: 'updated_at', label: 'Terakhir Diperbarui' },
    ];

    const csv = buildCsv(headers, rows);
    const filename = `laporan_konsultasi_${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(csv);
  }

  if (type === 'payments') {
    if (from) {
      conditions.push('DATE(p.created_at) >= ?');
      params.push(String(from));
    }
    if (to) {
      conditions.push('DATE(p.created_at) <= ?');
      params.push(String(to));
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT p.id, c.code AS consultation_code, c.tracking_code,
              u_client.name AS client_name, u_client.email AS client_email,
              s.name_id AS service_name,
              p.base_amount, p.unique_code, p.amount AS total_amount,
              p.method, p.status, p.reject_note,
              u_admin.name AS verified_by_name,
              p.created_at, p.updated_at
         FROM payments p
         JOIN consultations c ON c.id = p.consultation_id
         JOIN services s ON s.id = c.service_id
         JOIN users u_client ON u_client.id = c.client_id
         LEFT JOIN users u_admin ON u_admin.id = p.verified_by
        ${where}
        ORDER BY p.created_at DESC`,
      params
    );

    const headers = [
      { key: 'id', label: 'ID Pembayaran' },
      { key: 'consultation_code', label: 'Kode Konsultasi' },
      { key: 'tracking_code', label: 'ID Paper' },
      { key: 'client_name', label: 'Nama Klien' },
      { key: 'client_email', label: 'Email Klien' },
      { key: 'service_name', label: 'Layanan' },
      { key: 'base_amount', label: 'Biaya Layanan (IDR)' },
      { key: 'unique_code', label: 'Kode Unik' },
      { key: 'total_amount', label: 'Total Transfer (IDR)' },
      { key: 'method', label: 'Metode' },
      { key: 'status', label: 'Status Pembayaran' },
      { key: 'verified_by_name', label: 'Diverifikasi Oleh' },
      { key: 'reject_note', label: 'Catatan Penolakan' },
      { key: 'created_at', label: 'Tanggal Tagihan' },
      { key: 'updated_at', label: 'Tanggal Verifikasi / Update' },
    ];

    const csv = buildCsv(headers, rows);
    const filename = `laporan_pembayaran_${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(csv);
  }

  // type === 'leads'
  if (from) {
    conditions.push('DATE(l.created_at) >= ?');
    params.push(String(from));
  }
  if (to) {
    conditions.push('DATE(l.created_at) <= ?');
    params.push(String(to));
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT l.lead_code, l.lead_type, l.full_name, l.email, l.whatsapp,
            l.affiliation, l.subject_area, l.target_index, l.draft_condition,
            l.participant_estimate, l.status, l.notes,
            u.name AS handler_name, l.created_at, l.updated_at
       FROM consultation_leads l
       LEFT JOIN users u ON u.id = l.handled_by
      ${where}
      ORDER BY l.created_at DESC`,
    params
  );

  const headers = [
    { key: 'lead_code', label: 'Kode Prospek' },
    { key: 'lead_type', label: 'Jenis' },
    { key: 'status', label: 'Status' },
    { key: 'full_name', label: 'Nama Lengkap' },
    { key: 'email', label: 'Email' },
    { key: 'whatsapp', label: 'WhatsApp' },
    { key: 'affiliation', label: 'Institusi' },
    { key: 'subject_area', label: 'Bidang Ilmu' },
    { key: 'target_index', label: 'Target Indeks' },
    { key: 'draft_condition', label: 'Kondisi Draf' },
    { key: 'participant_estimate', label: 'Estimasi Peserta' },
    { key: 'handler_name', label: 'Ditangani Oleh' },
    { key: 'notes', label: 'Catatan' },
    { key: 'created_at', label: 'Tanggal Masuk' },
    { key: 'updated_at', label: 'Terakhir Diperbarui' },
  ];

  const csv = buildCsv(headers, rows);
  const filename = `laporan_prospek_${new Date().toISOString().slice(0, 10)}.csv`;
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  return res.send(csv);
}

module.exports = { exportCsvReport };

