const router = require('express').Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const {
  downloadAttachment,
  editMessage,
  deleteMessage,
} = require('../controllers/messageController');

// GET /api/messages/:id/attachment – download lampiran dengan verifikasi hak akses
router.get('/:id/attachment', requireAuth, downloadAttachment);

// PATCH /api/messages/:id – edit isi pesan milik pengirim sendiri (owner ditolak 403)
router.patch('/:id', requireAuth, requireRole('client', 'consultant', 'admin'), editMessage);

// DELETE /api/messages/:id – hapus pesan milik pengirim sendiri atau oleh admin (owner ditolak 403)
router.delete('/:id', requireAuth, requireRole('client', 'consultant', 'admin'), deleteMessage);

module.exports = router;

