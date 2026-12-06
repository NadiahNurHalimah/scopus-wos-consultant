const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const pool = require('../config/db');

let updatedAtColumnSupported = null;
async function hasUpdatedAtColumn() {
  if (updatedAtColumnSupported !== null) return updatedAtColumnSupported;
  try {
    const [cols] = await pool.query("SHOW COLUMNS FROM messages LIKE 'updated_at'");
    updatedAtColumnSupported = cols.length > 0;
  } catch {
    updatedAtColumnSupported = false;
  }
  return updatedAtColumnSupported;
}

// Folder penyimpanan lampiran pesan
const UPLOAD_MESSAGES_DIR = path.join(__dirname, '..', '..', 'uploads', 'messages');
const MAX_ATTACHMENT_SIZE = 5 * 1024 * 1024; // 5 MB

if (!fs.existsSync(UPLOAD_MESSAGES_DIR)) {
  fs.mkdirSync(UPLOAD_MESSAGES_DIR, { recursive: true });
}

/**
 * Magic bytes untuk lampiran: PDF, DOCX, JPG, PNG
 */
const MAGIC = {
  pdf: Buffer.from([0x25, 0x50, 0x44, 0x46]),       // %PDF
  png: Buffer.from([0x89, 0x50, 0x4e, 0x47]),       // .PNG
  jpg: Buffer.from([0xff, 0xd8, 0xff]),             // JPEG
  docx: Buffer.from([0x50, 0x4b, 0x03, 0x04]),       // PK.. (ZIP / Office Open XML)
};

function detectAttachmentMime(buffer) {
  if (!buffer || buffer.length < 4) return null;
  if (buffer.slice(0, 4).equals(MAGIC.pdf)) return 'application/pdf';
  if (buffer.slice(0, 4).equals(MAGIC.png)) return 'image/png';
  if (buffer.slice(0, 3).equals(MAGIC.jpg)) return 'image/jpeg';
  if (buffer.slice(0, 4).equals(MAGIC.docx)) {
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  }
  return null;
}

// Multer memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_ATTACHMENT_SIZE },
  fileFilter(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!['.pdf', '.docx', '.jpg', '.jpeg', '.png'].includes(ext)) {
      return cb(
        Object.assign(
          new Error('Lampiran hanya boleh berformat PDF, DOCX, JPG, atau PNG'),
          { code: 'EXT_INVALID' }
        )
      );
    }
    cb(null, true);
  },
}).single('attachment');

function handleAttachmentUpload(req, res, next) {
  upload(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'Ukuran lampiran pesan maksimal 5 MB' });
    }
    if (err.code === 'EXT_INVALID') {
      return res.status(400).json({ message: err.message });
    }
    next(err);
  });
}

/**
 * Helper verifikasi hak akses konsultasi:
 * Klien pemilik, konsultan yang ditugaskan, atau admin.
 */
async function checkConsultationAccess(consultationId, user) {
  const [rows] = await pool.query('SELECT * FROM consultations WHERE id = ?', [consultationId]);
  if (rows.length === 0) {
    return { error: { status: 404, message: 'Konsultasi tidak ditemukan' } };
  }
  const consultation = rows[0];

  if (user.role === 'client' && consultation.client_id !== user.id) {
    return { error: { status: 403, message: 'Anda tidak memiliki akses ke konsultasi ini' } };
  }
  if (user.role === 'consultant' && consultation.consultant_id !== user.id) {
    return { error: { status: 403, message: 'Konsultasi ini tidak ditugaskan kepada Anda' } };
  }

  return { consultation };
}

/**
 * GET /api/consultations/:id/messages
 * Mendukung query ?after_id= (mengambil pesan dengan id > after_id).
 */
async function listMessages(req, res) {
  const consultationId = req.params.id;
  const access = await checkConsultationAccess(consultationId, req.user);
  if (access.error) {
    return res.status(access.error.status).json({ message: access.error.message });
  }

  const { after_id } = req.query;
  const withUpdatedAt = await hasUpdatedAtColumn();
  const updatedAtSelect = withUpdatedAt ? 'm.updated_at' : 'NULL AS updated_at';

  let sql = `
    SELECT m.id, m.consultation_id, m.sender_id, m.body,
           m.attachment_path, m.mime_type, m.size_bytes, m.is_read, m.created_at,
           ${updatedAtSelect},
           u.name AS sender_name, u.role AS sender_role
      FROM messages m
      JOIN users u ON u.id = m.sender_id
     WHERE m.consultation_id = ?
  `;
  const params = [consultationId];

  if (after_id && !isNaN(Number(after_id))) {
    sql += ' AND m.id > ?';
    params.push(Number(after_id));
  }

  sql += ' ORDER BY m.id ASC';

  const [rows] = await pool.query(sql, params);
  res.json({ data: rows });
}

/**
 * POST /api/consultations/:id/messages
 * Body teks (maksimal 2000 karakter), lampiran opsional (maks 5 MB).
 */
async function sendMessage(req, res) {
  const consultationId = req.params.id;
  const senderId = req.user.id;

  const access = await checkConsultationAccess(consultationId, req.user);
  if (access.error) {
    return res.status(access.error.status).json({ message: access.error.message });
  }

  // Bug 1: Saat status Dibatalkan atau Selesai, chat harus nonaktif
  if (['cancelled', 'completed'].includes(access.consultation.status)) {
    return res.status(422).json({
      message: `Konsultasi ini telah ${access.consultation.status === 'cancelled' ? 'dibatalkan' : 'selesai'}. Diskusi/chat telah dinonaktifkan.`
    });
  }

  if (req.user.role === 'owner') {
    return res.status(403).json({ message: 'Akun Owner hanya memiliki akses pemantauan dan tidak dapat mengirim pesan' });
  }

  const { body } = req.body || {};
  const hasText = body && typeof body === 'string' && body.trim().length > 0;
  const hasFile = Boolean(req.file);

  if (!hasText && !hasFile) {
    return res.status(400).json({ message: 'Pesan atau lampiran wajib diisi' });
  }

  const cleanBody = hasText ? body.trim() : '';
  if (cleanBody.length > 2000) {
    return res.status(400).json({ message: 'Isi pesan maksimal 2000 karakter' });
  }

  let storedPath = null;
  let mimeType = null;
  let sizeBytes = null;

  if (hasFile) {
    const detectedMime = detectAttachmentMime(req.file.buffer);
    if (!detectedMime) {
      return res.status(400).json({
        message: 'Lampiran tidak valid. Pastikan file berformat PDF, DOCX, JPG, atau PNG asli',
      });
    }

    const ext = path.extname(req.file.originalname).toLowerCase();
    const filename = `msg_${consultationId}_${crypto.randomBytes(8).toString('hex')}${ext}`;
    const filePath = path.join(UPLOAD_MESSAGES_DIR, filename);
    fs.writeFileSync(filePath, req.file.buffer);

    storedPath = path.join('uploads', 'messages', filename);
    mimeType = detectedMime;
    sizeBytes = req.file.size;
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO messages 
         (consultation_id, sender_id, body, attachment_path, mime_type, size_bytes, is_read)
       VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [consultationId, senderId, cleanBody, storedPath, mimeType, sizeBytes]
    );

    const [rows] = await pool.query(
      `SELECT m.*, u.name AS sender_name, u.role AS sender_role
         FROM messages m
         JOIN users u ON u.id = m.sender_id
        WHERE m.id = ?`,
      [result.insertId]
    );

    res.status(201).json({
      message: 'Pesan berhasil dikirim',
      data: rows[0],
    });
  } catch (err) {
    if (storedPath) {
      const full = path.join(__dirname, '..', '..', storedPath);
      if (fs.existsSync(full)) {
        try { fs.unlinkSync(full); } catch (e) {}
      }
    }
    throw err;
  }
}

/**
 * PATCH /api/consultations/:id/messages/read
 * Menandai pesan dari pihak lain (sender_id != req.user.id) sebagai sudah dibaca (is_read = 1).
 */
async function markMessagesAsRead(req, res) {
  const consultationId = req.params.id;
  const userId = req.user.id;

  const access = await checkConsultationAccess(consultationId, req.user);
  if (access.error) {
    return res.status(access.error.status).json({ message: access.error.message });
  }

  if (req.user.role === 'owner') {
    return res
      .status(403)
      .json({ message: 'Akun Owner hanya memiliki akses pemantauan dan tidak dapat menandai pesan' });
  }

  const [result] = await pool.query(
    'UPDATE messages SET is_read = 1 WHERE consultation_id = ? AND sender_id != ? AND is_read = 0',
    [consultationId, userId]
  );

  res.json({
    message: 'Pesan berhasil ditandai sebagai sudah dibaca',
    affected_rows: result.affectedRows,
  });
}

/**
 * GET /api/messages/:id/attachment
 * Download lampiran pesan dengan pemeriksaan hak akses (klien pemilik, konsultan terkait, admin).
 */
async function downloadAttachment(req, res) {
  const messageId = req.params.id;

  const [rows] = await pool.query(
    `SELECT m.*, c.client_id, c.consultant_id
       FROM messages m
       JOIN consultations c ON c.id = m.consultation_id
      WHERE m.id = ?`,
    [messageId]
  );

  if (rows.length === 0) {
    return res.status(404).json({ message: 'Pesan tidak ditemukan' });
  }

  const msg = rows[0];

  // Cek hak akses
  if (req.user.role === 'client' && msg.client_id !== req.user.id) {
    return res.status(403).json({ message: 'Anda tidak memiliki akses ke lampiran ini' });
  }
  if (req.user.role === 'consultant' && msg.consultant_id !== req.user.id) {
    return res.status(403).json({ message: 'Anda tidak memiliki akses ke lampiran ini' });
  }

  if (!msg.attachment_path) {
    return res.status(404).json({ message: 'Pesan ini tidak memiliki lampiran' });
  }

  const absolutePath = path.join(__dirname, '..', '..', msg.attachment_path);
  if (!fs.existsSync(absolutePath)) {
    return res.status(404).json({ message: 'File lampiran tidak ditemukan di server' });
  }

  res.setHeader('Content-Type', msg.mime_type || 'application/octet-stream');
  res.sendFile(absolutePath);
}

/**
 * Helper bersama untuk memeriksa akses edit/hapus pesan:
 * - Tolak owner (403)
 * - Pesan harus ada & pengguna berhak atas konsultasi terkait
 * - Konsultasi tidak boleh berstatus 'cancelled' atau 'completed' (422)
 */
async function loadMessageForMutation(messageId, user) {
  if (user.role === 'owner') {
    return {
      error: {
        status: 403,
        message: 'Akun Owner hanya memiliki akses pemantauan dan tidak dapat mengubah atau menghapus pesan',
      },
    };
  }

  const parsedId = parseInt(messageId, 10);
  if (Number.isNaN(parsedId) || parsedId < 1) {
    return { error: { status: 404, message: 'Pesan tidak ditemukan' } };
  }

  const [rows] = await pool.query(
    `SELECT m.*, c.client_id, c.consultant_id, c.status AS consultation_status
       FROM messages m
       JOIN consultations c ON c.id = m.consultation_id
      WHERE m.id = ?
      LIMIT 1`,
    [parsedId]
  );

  if (rows.length === 0) {
    return { error: { status: 404, message: 'Pesan tidak ditemukan' } };
  }

  const msg = rows[0];

  if (user.role === 'client' && msg.client_id !== user.id) {
    return { error: { status: 403, message: 'Anda tidak memiliki akses ke konsultasi ini' } };
  }
  if (user.role === 'consultant' && msg.consultant_id !== user.id) {
    return { error: { status: 403, message: 'Konsultasi ini tidak ditugaskan kepada Anda' } };
  }

  if (['cancelled', 'completed'].includes(msg.consultation_status)) {
    return {
      error: {
        status: 422,
        message: `Konsultasi ini telah ${msg.consultation_status === 'cancelled' ? 'dibatalkan' : 'selesai'}. Pesan diskusi tidak dapat diubah atau dihapus.`,
      },
    };
  }

  return { msg };
}

/**
 * PATCH /api/messages/:id
 * Hanya pengirim pesan asli yang dapat mengedit isi pesannya.
 */
async function editMessage(req, res) {
  const { error, msg } = await loadMessageForMutation(req.params.id, req.user);
  if (error) {
    return res.status(error.status).json({ message: error.message });
  }

  if (msg.sender_id !== req.user.id) {
    return res.status(403).json({ message: 'Anda hanya dapat mengedit pesan yang Anda kirim sendiri' });
  }

  const rawBody = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
  if (!rawBody && !msg.attachment_path) {
    return res.status(400).json({ message: 'Isi pesan tidak boleh kosong jika tidak ada lampiran' });
  }
  if (rawBody.length > 2000) {
    return res.status(400).json({ message: 'Isi pesan maksimal 2000 karakter' });
  }

  const withUpdatedAt = await hasUpdatedAtColumn();
  if (withUpdatedAt) {
    await pool.query('UPDATE messages SET body = ?, updated_at = NOW() WHERE id = ?', [rawBody, msg.id]);
  } else {
    await pool.query('UPDATE messages SET body = ? WHERE id = ?', [rawBody, msg.id]);
  }

  const updatedAtSelect = withUpdatedAt ? 'm.updated_at' : 'NOW() AS updated_at';
  const [rows] = await pool.query(
    `SELECT m.id, m.consultation_id, m.sender_id, m.body,
            m.attachment_path, m.mime_type, m.size_bytes, m.is_read, m.created_at,
            ${updatedAtSelect},
            u.name AS sender_name, u.role AS sender_role
       FROM messages m
       JOIN users u ON u.id = m.sender_id
      WHERE m.id = ?`,
    [msg.id]
  );

  return res.json({
    message: 'Pesan berhasil diperbarui',
    data: rows[0],
  });
}

/**
 * DELETE /api/messages/:id
 * Pengirim pesan asli (klien/konsultan/admin) atau admin dapat menghapus pesan.
 * Lampiran fisik (bila ada) ikut dibersihkan dari disk.
 */
async function deleteMessage(req, res) {
  const { error, msg } = await loadMessageForMutation(req.params.id, req.user);
  if (error) {
    return res.status(error.status).json({ message: error.message });
  }

  const isSender = msg.sender_id === req.user.id;
  const isAdmin = req.user.role === 'admin';
  if (!isSender && !isAdmin) {
    return res.status(403).json({ message: 'Anda hanya dapat menghapus pesan yang Anda kirim sendiri' });
  }

  await pool.query('DELETE FROM messages WHERE id = ?', [msg.id]);

  if (msg.attachment_path) {
    const absPath = path.resolve(__dirname, '..', '..', msg.attachment_path);
    const allowedRoot = path.resolve(UPLOAD_MESSAGES_DIR);
    if (absPath.startsWith(allowedRoot + path.sep) && fs.existsSync(absPath)) {
      try {
        fs.unlinkSync(absPath);
      } catch {
        // Abaikan bila file sudah terhapus sebelumnya
      }
    }
  }

  return res.json({
    message: 'Pesan berhasil dihapus',
    deleted_id: msg.id,
  });
}

module.exports = {
  handleAttachmentUpload,
  listMessages,
  sendMessage,
  markMessagesAsRead,
  downloadAttachment,
  editMessage,
  deleteMessage,
};

