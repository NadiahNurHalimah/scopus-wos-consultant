const router = require('express').Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const {
  adminListServices,
  createService,
  getService,
  updateService,
  deleteService,
} = require('../controllers/serviceController');
const {
  adminGetSettings,
  adminUpdateSettings,
} = require('../controllers/settingController');
const {
  adminListLeads,
  adminUpdateLead,
} = require('../controllers/leadController');
const {
  adminListBatches,
  adminCreateBatch,
  adminUpdateBatch,
  adminDeleteBatch,
  adminListEnrollments,
  adminDownloadEnrollmentProof,
  adminUpdateEnrollment,
} = require('../controllers/batchController');
const {
  adminListReferences,
  adminCreateReference,
  adminUpdateReference,
  adminDeleteReference,
} = require('../controllers/referenceController');
const {
  adminListArticles,
  adminCreateArticle,
  adminUpdateArticle,
  adminDeleteArticle,
} = require('../controllers/articleController');
const {
  adminListFaqs,
  adminCreateFaq,
  adminUpdateFaq,
  adminDeleteFaq,
  adminListTestimonials,
  adminCreateTestimonial,
  adminUpdateTestimonial,
  adminDeleteTestimonial,
} = require('../controllers/cmsController');
const { exportCsvReport } = require('../controllers/reportController');
const { adminListConsultants } = require('../controllers/consultantController');

// Semua route di bawah ini memerlukan login
router.use(requireAuth);

// Layanan: GET boleh untuk admin dan owner (monitoring), mutasi hanya admin
router.get('/services', requireRole('admin', 'owner'), adminListServices);
router.post('/services', requireRole('admin'), createService);
router.get('/services/:id', requireRole('admin', 'owner'), getService);
router.put('/services/:id', requireRole('admin'), updateService);
router.delete('/services/:id', requireRole('admin'), deleteService);

// Pengaturan: GET boleh untuk admin dan owner (monitoring), PUT hanya admin
router.get('/settings', requireRole('admin', 'owner'), adminGetSettings);
router.put('/settings', requireRole('admin'), adminUpdateSettings);

// Prospek / Leads: GET admin & owner, PATCH hanya admin
router.get('/leads', requireRole('admin', 'owner'), adminListLeads);
router.patch('/leads/:id', requireRole('admin'), adminUpdateLead);

// Program Batch: GET admin & owner, mutasi hanya admin
router.get('/batches', requireRole('admin', 'owner'), adminListBatches);
router.post('/batches', requireRole('admin'), adminCreateBatch);
router.put('/batches/:id', requireRole('admin'), adminUpdateBatch);
router.delete('/batches/:id', requireRole('admin'), adminDeleteBatch);

// Pendaftaran Batch (Enrollments): GET admin & owner, PATCH hanya admin (transaksi atomik)
router.get('/enrollments', requireRole('admin', 'owner'), adminListEnrollments);
router.get('/enrollments/:id/proof', requireRole('admin', 'owner'), adminDownloadEnrollmentProof);
router.patch('/enrollments/:id', requireRole('admin'), adminUpdateEnrollment);

// Direktori Referensi Paper & Jurnal (Fase 3): GET admin/owner/consultant, mutasi admin/consultant (owner 403)
router.get('/references', requireRole('admin', 'owner', 'consultant'), adminListReferences);
router.post('/references', requireRole('admin', 'consultant'), adminCreateReference);
router.put('/references/:id', requireRole('admin', 'consultant'), adminUpdateReference);
router.delete('/references/:id', requireRole('admin', 'consultant'), adminDeleteReference);

// Blog Edukasi / Artikel (Fase 3): GET admin & owner, mutasi hanya admin
router.get('/articles', requireRole('admin', 'owner'), adminListArticles);
router.post('/articles', requireRole('admin'), adminCreateArticle);
router.put('/articles/:id', requireRole('admin'), adminUpdateArticle);
router.delete('/articles/:id', requireRole('admin'), adminDeleteArticle);

// CMS FAQ (Fase 3): GET admin & owner, mutasi hanya admin
router.get('/faqs', requireRole('admin', 'owner'), adminListFaqs);
router.post('/faqs', requireRole('admin'), adminCreateFaq);
router.put('/faqs/:id', requireRole('admin'), adminUpdateFaq);
router.delete('/faqs/:id', requireRole('admin'), adminDeleteFaq);

// CMS Testimoni (Fase 3): GET admin & owner, mutasi hanya admin
router.get('/testimonials', requireRole('admin', 'owner'), adminListTestimonials);
router.post('/testimonials', requireRole('admin'), adminCreateTestimonial);
router.put('/testimonials/:id', requireRole('admin'), adminUpdateTestimonial);
router.delete('/testimonials/:id', requireRole('admin'), adminDeleteTestimonial);

// Daftar Pembimbing Aktif untuk dropdown penugasan Admin (Owner monitoring)
router.get('/consultants', requireRole('admin', 'owner'), adminListConsultants);

// Ekspor Laporan CSV (Fase 4 — FR-DSB-05): GET admin & owner (monitoring read-only)
router.get('/reports/export', requireRole('admin', 'owner'), exportCsvReport);

module.exports = router;
