const router = require('express').Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const {
  getConsultantInbox,
  getConsultantSchedule,
  getConsultantEarnings,
} = require('../controllers/consultantController');

// Semua endpoint /api/consultant/* khusus role consultant
router.use(requireAuth, requireRole('consultant'));

router.get('/inbox', getConsultantInbox);
router.get('/schedule', getConsultantSchedule);
router.get('/earnings', getConsultantEarnings);

module.exports = router;

