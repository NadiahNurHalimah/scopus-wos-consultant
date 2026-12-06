const crypto = require('crypto');
const pool = require('../config/db');

const VALID_ENTRY_TYPES = ['paper_review', 'target_journal'];
const VALID_INDEX_TYPES = ['Scopus', 'Web of Science', 'Both'];
const VALID_QUARTILES = ['Q1', 'Q2', 'Q3', 'Q4', 'SCIE', 'SSCI', 'ESCI'];
const VALID_ACCESS_MODELS = ['Open Access', 'Hybrid', 'Subscription'];

function parseStructureJson(raw) {
  if (!raw) return { background: '', objective: '', methods: '', results: '' };
  let obj = raw;
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw);
    } catch {
      return { background: '', objective: '', methods: '', results: '' };
    }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return { background: '', objective: '', methods: '', results: '' };
  }
  return {
    background: String(obj.background || '').trim(),
    objective: String(obj.objective || '').trim(),
    methods: String(obj.methods || '').trim(),
    results: String(obj.results || '').trim(),
  };
}

function formatReferenceRow(row) {
  return {
    ...row,
    is_published: Boolean(Number(row.is_published)),
    structure_json: parseStructureJson(row.structure_json),
  };
}

// ─── PUBLIC ENDPOINTS ────────────────────────────────────────────────────────

/**
 * GET /api/public/references
 * Filter: ?q=&index_type=&quartile=&subject_area=&entry_type=&date_from=&date_to=&page=&limit=
 */
async function listPublicReferences(req, res) {
  const {
    q,
    index_type,
    quartile,
    subject_area,
    entry_type,
    date_from,
    date_to,
    page: rawPage,
    limit: rawLimit,
  } = req.query;

  const page = Math.max(1, parseInt(rawPage, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(rawLimit, 10) || 9));
  const offset = (page - 1) * limit;

  const conditions = ['r.is_published = 1'];
  const params = [];

  if (q && typeof q === 'string' && q.trim()) {
    const term = `%${q.trim()}%`;
    conditions.push(
      '(r.title LIKE ? OR r.journal_name LIKE ? OR r.subject_area LIKE ? OR r.publisher LIKE ? OR r.issn LIKE ?)'
    );
    params.push(term, term, term, term, term);
  }

  if (index_type && VALID_INDEX_TYPES.includes(index_type)) {
    if (index_type === 'Scopus') {
      conditions.push("r.index_type IN ('Scopus', 'Both')");
    } else if (index_type === 'Web of Science') {
      conditions.push("r.index_type IN ('Web of Science', 'Both')");
    } else {
      conditions.push('r.index_type = ?');
      params.push(index_type);
    }
  }

  if (quartile && VALID_QUARTILES.includes(quartile)) {
    conditions.push('r.quartile_edition = ?');
    params.push(quartile);
  }

  if (subject_area && typeof subject_area === 'string' && subject_area.trim()) {
    conditions.push('r.subject_area = ?');
    params.push(subject_area.trim());
  }

  if (entry_type && VALID_ENTRY_TYPES.includes(entry_type)) {
    conditions.push('r.entry_type = ?');
    params.push(entry_type);
  }

  if (date_from && /^\d{4}-\d{2}-\d{2}$/.test(String(date_from))) {
    conditions.push('r.published_date >= ?');
    params.push(String(date_from));
  }

  if (date_to && /^\d{4}-\d{2}-\d{2}$/.test(String(date_to))) {
    conditions.push('r.published_date <= ?');
    params.push(String(date_to));
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM journal_references r ${whereClause}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const [rows] = await pool.query(
    `SELECT r.id, r.uuid, r.entry_type, r.title, r.journal_name, r.publisher, r.issn,
            r.index_type, r.quartile_edition, r.subject_area, r.access_model,
            r.review_duration_est, r.doi_or_url, r.structure_json, r.published_date,
            r.is_published, r.created_at, r.updated_at
       FROM journal_references r
      ${whereClause}
      ORDER BY r.published_date DESC, r.id DESC
      LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const [subjectRows] = await pool.query(
    `SELECT DISTINCT subject_area
       FROM journal_references
      WHERE is_published = 1 AND subject_area IS NOT NULL AND subject_area != ''
      ORDER BY subject_area ASC`
  );

  res.json({
    data: rows.map(formatReferenceRow),
    pagination: {
      page,
      limit,
      total,
      total_pages: Math.max(1, Math.ceil(total / limit)),
    },
    filters: {
      subject_areas: subjectRows.map((s) => s.subject_area),
    },
  });
}

/**
 * GET /api/public/references/:uuid
 */
async function getPublicReferenceByUuid(req, res) {
  const uuid = String(req.params.uuid || '').trim();
  if (!uuid || uuid.length > 36) {
    return res.status(400).json({ message: 'UUID referensi tidak valid' });
  }

  const [rows] = await pool.query(
    `SELECT r.*, u.name AS author_name
       FROM journal_references r
       LEFT JOIN users u ON u.id = r.created_by
      WHERE r.uuid = ? AND r.is_published = 1
      LIMIT 1`,
    [uuid]
  );

  if (rows.length === 0) {
    return res.status(404).json({ message: 'Referensi paper/jurnal tidak ditemukan' });
  }

  res.json({ data: formatReferenceRow(rows[0]) });
}

// ─── ADMIN / OWNER / CONSULTANT ENDPOINTS ────────────────────────────────────

/**
 * GET /api/admin/references
 * Boleh: admin, owner (read-only), consultant
 */
async function adminListReferences(req, res) {
  const { q, index_type, quartile, entry_type } = req.query;
  const conditions = [];
  const params = [];

  if (q && typeof q === 'string' && q.trim()) {
    const term = `%${q.trim()}%`;
    conditions.push('(r.title LIKE ? OR r.journal_name LIKE ? OR r.subject_area LIKE ? OR r.issn LIKE ?)');
    params.push(term, term, term, term);
  }
  if (index_type && VALID_INDEX_TYPES.includes(index_type)) {
    conditions.push('r.index_type = ?');
    params.push(index_type);
  }
  if (quartile && VALID_QUARTILES.includes(quartile)) {
    conditions.push('r.quartile_edition = ?');
    params.push(quartile);
  }
  if (entry_type && VALID_ENTRY_TYPES.includes(entry_type)) {
    conditions.push('r.entry_type = ?');
    params.push(entry_type);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT r.*, u.name AS creator_name
       FROM journal_references r
       LEFT JOIN users u ON u.id = r.created_by
      ${whereClause}
      ORDER BY r.created_at DESC, r.id DESC`,
    params
  );

  res.json({ data: rows.map(formatReferenceRow) });
}

/**
 * POST /api/admin/references
 * Boleh: admin, consultant (owner ditolak 403)
 */
async function adminCreateReference(req, res) {
  const body = req.body || {};
  const entryType = VALID_ENTRY_TYPES.includes(body.entry_type) ? body.entry_type : 'paper_review';
  const title = String(body.title || '').trim();
  const journalName = String(body.journal_name || '').trim();
  const publisher = body.publisher ? String(body.publisher).trim().slice(0, 180) : null;
  const issn = body.issn ? String(body.issn).trim().slice(0, 40) : null;
  const indexType = VALID_INDEX_TYPES.includes(body.index_type) ? body.index_type : 'Scopus';
  const quartileEdition = body.quartile_edition;
  const subjectArea = String(body.subject_area || '').trim();
  const accessModel = VALID_ACCESS_MODELS.includes(body.access_model) ? body.access_model : 'Hybrid';
  const reviewDurationEst = body.review_duration_est
    ? String(body.review_duration_est).trim().slice(0, 80)
    : null;
  const doiOrUrl = body.doi_or_url ? String(body.doi_or_url).trim().slice(0, 500) : null;
  const publishedDate =
    body.published_date && /^\d{4}-\d{2}-\d{2}$/.test(String(body.published_date))
      ? String(body.published_date)
      : null;
  const isPublished =
    body.is_published === false || body.is_published === 0 || body.is_published === '0' ? 0 : 1;
  const structure = parseStructureJson(body.structure_json);

  if (title.length < 3) {
    return res.status(400).json({ message: 'Judul referensi wajib diisi (minimal 3 karakter)' });
  }
  if (journalName.length < 2) {
    return res.status(400).json({ message: 'Nama jurnal wajib diisi' });
  }
  if (!VALID_QUARTILES.includes(quartileEdition)) {
    return res.status(400).json({ message: 'Kuartil / edisi indeks tidak valid' });
  }
  if (subjectArea.length < 2) {
    return res.status(400).json({ message: 'Bidang ilmu wajib diisi' });
  }

  const uuid = crypto.randomUUID();

  const [result] = await pool.query(
    `INSERT INTO journal_references
       (uuid, entry_type, title, journal_name, publisher, issn, index_type,
        quartile_edition, subject_area, access_model, review_duration_est,
        doi_or_url, structure_json, published_date, is_published, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      uuid,
      entryType,
      title.slice(0, 300),
      journalName.slice(0, 255),
      publisher,
      issn,
      indexType,
      quartileEdition,
      subjectArea.slice(0, 140),
      accessModel,
      reviewDurationEst,
      doiOrUrl,
      JSON.stringify(structure),
      publishedDate,
      isPublished,
      req.user.id,
    ]
  );

  const [rows] = await pool.query('SELECT * FROM journal_references WHERE id = ?', [result.insertId]);
  return res.status(201).json({
    message: 'Referensi paper/jurnal berhasil ditambahkan',
    data: formatReferenceRow(rows[0]),
  });
}

/**
 * PUT /api/admin/references/:id
 * Boleh: admin, consultant (owner ditolak 403)
 */
async function adminUpdateReference(req, res) {
  const refId = parseInt(req.params.id, 10);
  if (Number.isNaN(refId) || refId < 1) {
    return res.status(400).json({ message: 'ID referensi tidak valid' });
  }

  const [existingRows] = await pool.query('SELECT * FROM journal_references WHERE id = ?', [refId]);
  if (existingRows.length === 0) {
    return res.status(404).json({ message: 'Referensi tidak ditemukan' });
  }
  const existing = existingRows[0];
  const body = req.body || {};

  const entryType =
    body.entry_type && VALID_ENTRY_TYPES.includes(body.entry_type)
      ? body.entry_type
      : existing.entry_type;
  const title = body.title !== undefined ? String(body.title).trim() : existing.title;
  const journalName =
    body.journal_name !== undefined ? String(body.journal_name).trim() : existing.journal_name;
  const publisher =
    body.publisher !== undefined
      ? body.publisher
        ? String(body.publisher).trim().slice(0, 180)
        : null
      : existing.publisher;
  const issn =
    body.issn !== undefined
      ? body.issn
        ? String(body.issn).trim().slice(0, 40)
        : null
      : existing.issn;
  const indexType =
    body.index_type && VALID_INDEX_TYPES.includes(body.index_type)
      ? body.index_type
      : existing.index_type;
  const quartileEdition =
    body.quartile_edition && VALID_QUARTILES.includes(body.quartile_edition)
      ? body.quartile_edition
      : existing.quartile_edition;
  const subjectArea =
    body.subject_area !== undefined ? String(body.subject_area).trim() : existing.subject_area;
  const accessModel =
    body.access_model && VALID_ACCESS_MODELS.includes(body.access_model)
      ? body.access_model
      : existing.access_model;
  const reviewDurationEst =
    body.review_duration_est !== undefined
      ? body.review_duration_est
        ? String(body.review_duration_est).trim().slice(0, 80)
        : null
      : existing.review_duration_est;
  const doiOrUrl =
    body.doi_or_url !== undefined
      ? body.doi_or_url
        ? String(body.doi_or_url).trim().slice(0, 500)
        : null
      : existing.doi_or_url;
  const publishedDate =
    body.published_date !== undefined
      ? body.published_date && /^\d{4}-\d{2}-\d{2}$/.test(String(body.published_date))
        ? String(body.published_date)
        : null
      : existing.published_date;
  const isPublished =
    body.is_published !== undefined
      ? body.is_published === false || body.is_published === 0 || body.is_published === '0'
        ? 0
        : 1
      : existing.is_published;
  const structure =
    body.structure_json !== undefined
      ? parseStructureJson(body.structure_json)
      : parseStructureJson(existing.structure_json);

  if (title.length < 3 || journalName.length < 2 || subjectArea.length < 2) {
    return res.status(400).json({ message: 'Judul, nama jurnal, dan bidang ilmu wajib diisi' });
  }

  await pool.query(
    `UPDATE journal_references
        SET entry_type = ?, title = ?, journal_name = ?, publisher = ?, issn = ?,
            index_type = ?, quartile_edition = ?, subject_area = ?, access_model = ?,
            review_duration_est = ?, doi_or_url = ?, structure_json = ?,
            published_date = ?, is_published = ?, updated_at = NOW()
      WHERE id = ?`,
    [
      entryType,
      title.slice(0, 300),
      journalName.slice(0, 255),
      publisher,
      issn,
      indexType,
      quartileEdition,
      subjectArea.slice(0, 140),
      accessModel,
      reviewDurationEst,
      doiOrUrl,
      JSON.stringify(structure),
      publishedDate,
      isPublished,
      refId,
    ]
  );

  const [updated] = await pool.query('SELECT * FROM journal_references WHERE id = ?', [refId]);
  return res.json({
    message: 'Referensi paper/jurnal berhasil diperbarui',
    data: formatReferenceRow(updated[0]),
  });
}

/**
 * DELETE /api/admin/references/:id
 * Boleh: admin, consultant (owner ditolak 403)
 */
async function adminDeleteReference(req, res) {
  const refId = parseInt(req.params.id, 10);
  if (Number.isNaN(refId) || refId < 1) {
    return res.status(400).json({ message: 'ID referensi tidak valid' });
  }

  const [existing] = await pool.query('SELECT id FROM journal_references WHERE id = ?', [refId]);
  if (existing.length === 0) {
    return res.status(404).json({ message: 'Referensi tidak ditemukan' });
  }

  await pool.query('DELETE FROM journal_references WHERE id = ?', [refId]);
  return res.json({ message: 'Referensi berhasil dihapus' });
}

module.exports = {
  listPublicReferences,
  getPublicReferenceByUuid,
  adminListReferences,
  adminCreateReference,
  adminUpdateReference,
  adminDeleteReference,
};

