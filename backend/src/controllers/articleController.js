const pool = require('../config/db');

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 200);
}

function formatArticleRow(row) {
  return {
    ...row,
    is_published: Boolean(Number(row.is_published)),
  };
}

// ─── PUBLIC ENDPOINTS ────────────────────────────────────────────────────────

/**
 * GET /api/public/articles
 * Filter: ?category=&q=&page=&limit=
 */
async function listPublicArticles(req, res) {
  const { category, q, page: rawPage, limit: rawLimit } = req.query;

  const page = Math.max(1, parseInt(rawPage, 10) || 1);
  const limit = Math.min(30, Math.max(1, parseInt(rawLimit, 10) || 9));
  const offset = (page - 1) * limit;

  const conditions = ['a.is_published = 1'];
  const params = [];

  if (category && typeof category === 'string' && category.trim()) {
    conditions.push('a.category = ?');
    params.push(category.trim());
  }

  if (q && typeof q === 'string' && q.trim()) {
    const term = `%${q.trim()}%`;
    conditions.push(
      '(a.title_id LIKE ? OR a.title_en LIKE ? OR a.excerpt_id LIKE ? OR a.excerpt_en LIKE ? OR a.category LIKE ?)'
    );
    params.push(term, term, term, term, term);
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM articles a ${whereClause}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const [rows] = await pool.query(
    `SELECT a.id, a.author_id, a.category, a.title_id, a.title_en, a.slug,
            a.thumbnail_path, a.excerpt_id, a.excerpt_en,
            a.is_published, a.published_at, a.created_at, a.updated_at,
            u.name AS author_name
       FROM articles a
       LEFT JOIN users u ON u.id = a.author_id
      ${whereClause}
      ORDER BY COALESCE(a.published_at, a.created_at) DESC, a.id DESC
      LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const [catRows] = await pool.query(
    `SELECT DISTINCT category
       FROM articles
      WHERE is_published = 1 AND category IS NOT NULL AND category != ''
      ORDER BY category ASC`
  );

  res.json({
    data: rows.map(formatArticleRow),
    pagination: {
      page,
      limit,
      total,
      total_pages: Math.max(1, Math.ceil(total / limit)),
    },
    categories: catRows.map((c) => c.category),
  });
}

/**
 * GET /api/public/articles/:slug
 */
async function getPublicArticleBySlug(req, res) {
  const slug = String(req.params.slug || '').trim().toLowerCase();
  if (!slug) {
    return res.status(400).json({ message: 'Slug artikel tidak valid' });
  }

  const [rows] = await pool.query(
    `SELECT a.*, u.name AS author_name
       FROM articles a
       LEFT JOIN users u ON u.id = a.author_id
      WHERE a.slug = ? AND a.is_published = 1
      LIMIT 1`,
    [slug]
  );

  if (rows.length === 0) {
    return res.status(404).json({ message: 'Artikel tidak ditemukan' });
  }

  res.json({ data: formatArticleRow(rows[0]) });
}

// ─── ADMIN & OWNER ENDPOINTS ─────────────────────────────────────────────────

/**
 * GET /api/admin/articles
 * Boleh: admin, owner (read-only)
 */
async function adminListArticles(req, res) {
  const { q, category } = req.query;
  const conditions = [];
  const params = [];

  if (category && typeof category === 'string' && category.trim()) {
    conditions.push('a.category = ?');
    params.push(category.trim());
  }
  if (q && typeof q === 'string' && q.trim()) {
    const term = `%${q.trim()}%`;
    conditions.push('(a.title_id LIKE ? OR a.title_en LIKE ? OR a.slug LIKE ?)');
    params.push(term, term, term);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT a.*, u.name AS author_name
       FROM articles a
       LEFT JOIN users u ON u.id = a.author_id
      ${whereClause}
      ORDER BY a.created_at DESC, a.id DESC`,
    params
  );

  res.json({ data: rows.map(formatArticleRow) });
}

/**
 * POST /api/admin/articles (Admin only)
 */
async function adminCreateArticle(req, res) {
  const body = req.body || {};
  const category = String(body.category || 'Tips Publikasi').trim().slice(0, 100);
  const titleId = String(body.title_id || '').trim();
  const titleEn = body.title_en ? String(body.title_en).trim().slice(0, 255) : null;
  const slug = slugify(body.slug || titleId);
  const thumbnailPath = body.thumbnail_path ? String(body.thumbnail_path).trim().slice(0, 255) : null;
  const excerptId = body.excerpt_id ? String(body.excerpt_id).trim() : null;
  const excerptEn = body.excerpt_en ? String(body.excerpt_en).trim() : null;
  const contentId = String(body.content_id || '').trim();
  const contentEn = body.content_en ? String(body.content_en).trim() : null;
  const isPublished =
    body.is_published === false || body.is_published === 0 || body.is_published === '0' ? 0 : 1;

  if (titleId.length < 3 || !slug) {
    return res.status(400).json({ message: 'Judul artikel (ID) wajib diisi minimal 3 karakter' });
  }
  if (contentId.length < 10) {
    return res.status(400).json({ message: 'Konten artikel (ID) wajib diisi minimal 10 karakter' });
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO articles
         (author_id, category, title_id, title_en, slug, thumbnail_path,
          excerpt_id, excerpt_en, content_id, content_en, is_published, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        category || 'Tips Publikasi',
        titleId.slice(0, 255),
        titleEn,
        slug,
        thumbnailPath,
        excerptId,
        excerptEn,
        contentId,
        contentEn,
        isPublished,
        isPublished ? new Date() : null,
      ]
    );

    const [rows] = await pool.query('SELECT * FROM articles WHERE id = ?', [result.insertId]);
    return res.status(201).json({
      message: 'Artikel berhasil diterbitkan',
      data: formatArticleRow(rows[0]),
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Slug artikel sudah digunakan, gunakan judul/slug lain' });
    }
    throw err;
  }
}

/**
 * PUT /api/admin/articles/:id (Admin only)
 */
async function adminUpdateArticle(req, res) {
  const articleId = parseInt(req.params.id, 10);
  if (Number.isNaN(articleId) || articleId < 1) {
    return res.status(400).json({ message: 'ID artikel tidak valid' });
  }

  const [existingRows] = await pool.query('SELECT * FROM articles WHERE id = ?', [articleId]);
  if (existingRows.length === 0) {
    return res.status(404).json({ message: 'Artikel tidak ditemukan' });
  }
  const existing = existingRows[0];
  const body = req.body || {};

  const category =
    body.category !== undefined ? String(body.category).trim().slice(0, 100) : existing.category;
  const titleId = body.title_id !== undefined ? String(body.title_id).trim() : existing.title_id;
  const titleEn =
    body.title_en !== undefined
      ? body.title_en
        ? String(body.title_en).trim().slice(0, 255)
        : null
      : existing.title_en;
  const slug = body.slug !== undefined ? slugify(body.slug) : existing.slug;
  const thumbnailPath =
    body.thumbnail_path !== undefined
      ? body.thumbnail_path
        ? String(body.thumbnail_path).trim().slice(0, 255)
        : null
      : existing.thumbnail_path;
  const excerptId =
    body.excerpt_id !== undefined
      ? body.excerpt_id
        ? String(body.excerpt_id).trim()
        : null
      : existing.excerpt_id;
  const excerptEn =
    body.excerpt_en !== undefined
      ? body.excerpt_en
        ? String(body.excerpt_en).trim()
        : null
      : existing.excerpt_en;
  const contentId =
    body.content_id !== undefined ? String(body.content_id).trim() : existing.content_id;
  const contentEn =
    body.content_en !== undefined
      ? body.content_en
        ? String(body.content_en).trim()
        : null
      : existing.content_en;
  const isPublished =
    body.is_published !== undefined
      ? body.is_published === false || body.is_published === 0 || body.is_published === '0'
        ? 0
        : 1
      : existing.is_published;
  const publishedAt = isPublished ? existing.published_at || new Date() : existing.published_at;

  if (titleId.length < 3 || !slug || contentId.length < 10) {
    return res.status(400).json({ message: 'Judul, slug, dan konten artikel (ID) wajib valid' });
  }

  try {
    await pool.query(
      `UPDATE articles
          SET category = ?, title_id = ?, title_en = ?, slug = ?, thumbnail_path = ?,
              excerpt_id = ?, excerpt_en = ?, content_id = ?, content_en = ?,
              is_published = ?, published_at = ?, updated_at = NOW()
        WHERE id = ?`,
      [
        category || 'Tips Publikasi',
        titleId.slice(0, 255),
        titleEn,
        slug,
        thumbnailPath,
        excerptId,
        excerptEn,
        contentId,
        contentEn,
        isPublished,
        publishedAt,
        articleId,
      ]
    );

    const [updated] = await pool.query('SELECT * FROM articles WHERE id = ?', [articleId]);
    return res.json({
      message: 'Artikel berhasil diperbarui',
      data: formatArticleRow(updated[0]),
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Slug artikel sudah digunakan' });
    }
    throw err;
  }
}

/**
 * DELETE /api/admin/articles/:id (Admin only)
 */
async function adminDeleteArticle(req, res) {
  const articleId = parseInt(req.params.id, 10);
  if (Number.isNaN(articleId) || articleId < 1) {
    return res.status(400).json({ message: 'ID artikel tidak valid' });
  }

  const [existing] = await pool.query('SELECT id FROM articles WHERE id = ?', [articleId]);
  if (existing.length === 0) {
    return res.status(404).json({ message: 'Artikel tidak ditemukan' });
  }

  await pool.query('DELETE FROM articles WHERE id = ?', [articleId]);
  return res.json({ message: 'Artikel berhasil dihapus' });
}

module.exports = {
  listPublicArticles,
  getPublicArticleBySlug,
  adminListArticles,
  adminCreateArticle,
  adminUpdateArticle,
  adminDeleteArticle,
};

