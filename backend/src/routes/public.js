const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { getPublicTracking } = require('../controllers/consultationController');
const { createPublicLead } = require('../controllers/leadController');
const {
  listPublicBatches,
  getPublicBatchBySlug,
  enrollPublicBatch,
  handleEnrollmentProofUpload,
  uploadEnrollmentProof,
} = require('../controllers/batchController');
const {
  listPublicReferences,
  getPublicReferenceByUuid,
} = require('../controllers/referenceController');
const {
  listPublicArticles,
  getPublicArticleBySlug,
} = require('../controllers/articleController');
const {
  listPublicFaqs,
  listPublicTestimonials,
  getPublicStats,
} = require('../controllers/cmsController');

// Rate limiter pelacakan kode paper publik: 20 req / 15 menit
const trackingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Terlalu banyak permintaan pelacakan. Silakan coba lagi beberapa menit lagi.' },
});

// Rate limiter formulir diagnosa/lead publik: 10 req / 15 menit
const leadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Terlalu banyak pengiriman formulir. Silakan coba lagi beberapa menit lagi.' },
});

// Rate limiter pendaftaran & unggah bukti batch publik: 15 req / 15 menit
const enrollmentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Terlalu banyak percobaan pendaftaran. Silakan tunggu beberapa menit.' },
});

// Cek ID Paper Publik
router.get('/tracking/:code', trackingLimiter, getPublicTracking);

// Form Diagnosa Gratis & Prospek Publik
router.post('/leads', leadLimiter, createPublicLead);

// Program & Batch Berkuota Publik
router.get('/batches', listPublicBatches);
router.get('/batches/:slug', getPublicBatchBySlug);
router.post('/batches/:id/enroll', enrollmentLimiter, enrollPublicBatch);
router.post(
  '/enrollments/:code/proof',
  enrollmentLimiter,
  handleEnrollmentProofUpload,
  uploadEnrollmentProof
);

// Direktori Referensi Paper & Jurnal Scopus/WoS (Fase 3)
router.get('/references', listPublicReferences);
router.get('/references/:uuid', getPublicReferenceByUuid);

// Blog Edukasi Publik (Fase 3)
router.get('/articles', listPublicArticles);
router.get('/articles/:slug', getPublicArticleBySlug);

// FAQ, Testimoni & Live Stats Beranda (Fase 3)
router.get('/faqs', listPublicFaqs);
router.get('/testimonials', listPublicTestimonials);
router.get('/stats', getPublicStats);

module.exports = router;

