const router = require('express').Router();
const { requireAuth } = require('../middleware/auth');
const {
  getPaymentSettings,
  getConsultationOptions,
} = require('../controllers/settingController');

// GET /api/settings/payment – harus login
router.get('/payment', requireAuth, getPaymentSettings);

// GET /api/settings/consultation-options – harus login (lokasi offline dinamis + daftar konsultan tersedia)
router.get('/consultation-options', requireAuth, getConsultationOptions);

module.exports = router;

