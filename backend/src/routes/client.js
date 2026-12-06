const router = require('express').Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const { listClientEnrollments } = require('../controllers/batchController');

// Semua endpoint /api/client/* khusus role client
router.use(requireAuth, requireRole('client'));

router.get('/enrollments', listClientEnrollments);

module.exports = router;

