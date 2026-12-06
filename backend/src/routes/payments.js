const router = require('express').Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const {
  listPayments,
  getPaymentProof,
  getPaymentInvoice,
  updatePaymentStatus,
} = require('../controllers/paymentController');

// GET /api/payments – klien (milik sendiri), admin & owner (semua); konsultan ditolak 403
router.get('/', requireAuth, requireRole('client', 'admin', 'owner'), listPayments);

// GET /api/payments/:id/proof – hanya klien pemilik, admin, dan owner
router.get('/:id/proof', requireAuth, getPaymentProof);

// GET /api/payments/:id/invoice – Invoice/Kuitansi PDF (klien pemilik, admin, owner)
router.get('/:id/invoice', requireAuth, getPaymentInvoice);

// PATCH /api/payments/:id – khusus admin
router.patch('/:id', requireAuth, requireRole('admin'), updatePaymentStatus);

module.exports = router;

