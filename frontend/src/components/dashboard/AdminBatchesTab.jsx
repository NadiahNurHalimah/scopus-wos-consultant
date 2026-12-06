import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Calendar,
  CalendarDays,
  Check,
  Download,
  Eye,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { admin as adminApi, ApiError } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import {
  Button,
  EmptyState,
  ErrorBox,
  Input,
  Modal,
  Select,
  Spinner,
  Textarea,
} from '../ui';
import { AdminTableSkeleton } from '../Skeletons';
import {
  BatchStatusBadge,
  DeliveryModeBadge,
} from '../BatchCard';
import { formatBatchDateRange, formatIdr } from '../../lib/formatters';

function toDateInput(val) {
  if (!val) return '';
  return String(val).slice(0, 10);
}

function syllabusToText(syllabus) {
  if (!Array.isArray(syllabus)) return '';
  return syllabus
    .map((item) => {
      if (item && typeof item === 'object') {
        const t = item.title || item.topic || '';
        const d = item.description || item.summary || '';
        return d ? `${t} | ${d}` : t;
      }
      return String(item || '');
    })
    .filter(Boolean)
    .join('\n');
}

function textToSyllabus(text) {
  return String(text || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, idx) => {
      const [rawTitle, ...rest] = line.split('|');
      return {
        session: `Sesi ${idx + 1}`,
        title: (rawTitle || '').trim(),
        description: rest.join('|').trim(),
      };
    });
}

function EnrollmentStatusBadge({ status }) {
  const { t } = useTranslation();
  const styles = {
    pending:              'bg-slate-100 text-slate-700 border-slate-200',
    waiting_verification: 'bg-amber-50 text-amber-800 border-amber-200',
    paid:                 'bg-emerald-50 text-emerald-800 border-emerald-200',
    rejected:             'bg-red-50 text-red-700 border-red-200',
    cancelled:            'bg-slate-100 text-slate-600 border-slate-200',
  };
  return (
    <span
      className={`inline-flex items-center text-xs font-bold px-2.5 py-1 rounded-full border ${
        styles[status] || styles.pending
      }`}
    >
      {t(`admin_batches.payment_${status}`, { defaultValue: status })}
    </span>
  );
}

const EMPTY_BATCH_FORM = {
  service_id: '',
  batch_name: '',
  slug: '',
  delivery_mode: 'online',
  location_or_platform: '',
  start_date: '',
  end_date: '',
  price: '',
  quota_max: '20',
  status: 'open',
  syllabus_text: '',
};

export default function AdminBatchesTab({ isOwner = false }) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const lang = i18n.language?.slice(0, 2) || 'id';

  const [subTab, setSubTab] = useState('batches'); // 'batches' | 'enrollments'

  // Batches state
  const [batches, setBatches] = useState([]);
  const [services, setServices] = useState([]);
  const [batchesLoading, setBatchesLoading] = useState(true);
  const [batchesErr, setBatchesErr] = useState('');

  // Batch CRUD Modal state
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState(null);
  const [batchForm, setBatchForm] = useState(EMPTY_BATCH_FORM);
  const [batchSaving, setBatchSaving] = useState(false);
  const [batchFormErr, setBatchFormErr] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Enrollments state
  const [enrollments, setEnrollments] = useState([]);
  const [enrLoading, setEnrLoading] = useState(false);
  const [enrErr, setEnrErr] = useState('');
  const [enrBatchFilter, setEnrBatchFilter] = useState('');
  const [enrStatusFilter, setEnrStatusFilter] = useState('');
  const [enrSearch, setEnrSearch] = useState('');

  // Enrollment action modals
  const [approveTarget, setApproveTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectNote, setRejectNote] = useState('');
  const [enrActionLoading, setEnrActionLoading] = useState(false);
  const [enrActionErr, setEnrActionErr] = useState('');
  const [downloadingId, setDownloadingId] = useState(null);

  const loadBatches = useCallback(() => {
    setBatchesLoading(true);
    Promise.all([
      adminApi.batches.list(),
      adminApi.services.list().catch(() => ({ data: [] })),
    ])
      .then(([bRes, sRes]) => {
        setBatches(bRes.data || []);
        setServices(sRes.data || []);
        setBatchesErr('');
      })
      .catch((e) => setBatchesErr(e instanceof ApiError ? e.message : t('common.error')))
      .finally(() => setBatchesLoading(false));
  }, [t]);

  const loadEnrollments = useCallback(() => {
    setEnrLoading(true);
    adminApi.enrollments
      .list({
        batch_id: enrBatchFilter,
        payment_status: enrStatusFilter,
        q: enrSearch,
      })
      .then((res) => {
        setEnrollments(res.data || []);
        setEnrErr('');
      })
      .catch((e) => setEnrErr(e instanceof ApiError ? e.message : t('common.error')))
      .finally(() => setEnrLoading(false));
  }, [enrBatchFilter, enrStatusFilter, enrSearch, t]);

  useEffect(() => {
    loadBatches();
  }, [loadBatches]);

  useEffect(() => {
    if (subTab === 'enrollments') {
      loadEnrollments();
    }
  }, [subTab, loadEnrollments]);

  function openCreateBatch() {
    setEditingBatch(null);
    setBatchForm(EMPTY_BATCH_FORM);
    setBatchFormErr('');
    setBatchModalOpen(true);
  }

  function openEditBatch(b) {
    setEditingBatch(b);
    setBatchForm({
      service_id: b.service_id ? String(b.service_id) : '',
      batch_name: b.batch_name || '',
      slug: b.slug || '',
      delivery_mode: b.delivery_mode || 'online',
      location_or_platform: b.location_or_platform || '',
      start_date: toDateInput(b.start_date),
      end_date: toDateInput(b.end_date),
      price: String(b.price ?? 0),
      quota_max: String(b.quota_max ?? 20),
      status: b.status || 'open',
      syllabus_text: syllabusToText(b.syllabus_json),
    });
    setBatchFormErr('');
    setBatchModalOpen(true);
  }

  async function handleSaveBatch(e) {
    e.preventDefault();
    setBatchSaving(true);
    setBatchFormErr('');
    try {
      const payload = {
        service_id: batchForm.service_id ? Number(batchForm.service_id) : null,
        batch_name: batchForm.batch_name.trim(),
        slug: batchForm.slug.trim() || undefined,
        delivery_mode: batchForm.delivery_mode,
        location_or_platform: batchForm.location_or_platform.trim() || null,
        start_date: batchForm.start_date,
        end_date: batchForm.end_date,
        price: Number(batchForm.price) || 0,
        quota_max: Number(batchForm.quota_max) || 1,
        status: batchForm.status,
        syllabus_json: textToSyllabus(batchForm.syllabus_text),
      };
      if (editingBatch) {
        await adminApi.batches.update(editingBatch.id, payload);
      } else {
        await adminApi.batches.create(payload);
      }
      toast.success(t('admin_batches.saved_success'));
      setBatchModalOpen(false);
      loadBatches();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common.error');
      setBatchFormErr(msg);
      toast.error(msg);
    } finally {
      setBatchSaving(false);
    }
  }

  async function handleDeleteBatch() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.batches.delete(deleteTarget.id);
      toast.success(t('admin_batches.deleted_success'));
      setDeleteTarget(null);
      loadBatches();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setDeleting(false);
    }
  }

  async function handleDownloadProof(enr) {
    setDownloadingId(enr.id);
    try {
      const blob = await adminApi.enrollments.downloadProof(enr.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bukti_${enr.enrollment_code}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setDownloadingId(null);
    }
  }

  async function handleApproveEnrollment() {
    if (!approveTarget) return;
    setEnrActionLoading(true);
    setEnrActionErr('');
    try {
      await adminApi.enrollments.update(approveTarget.id, { payment_status: 'paid' });
      toast.success(t('admin_batches.approve_success'));
      setApproveTarget(null);
      loadEnrollments();
      loadBatches();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common.error');
      setEnrActionErr(msg);
      toast.error(msg);
    } finally {
      setEnrActionLoading(false);
    }
  }

  async function handleRejectEnrollment(e) {
    e.preventDefault();
    if (!rejectTarget || rejectNote.trim().length < 3) return;
    setEnrActionLoading(true);
    setEnrActionErr('');
    try {
      await adminApi.enrollments.update(rejectTarget.id, {
        payment_status: 'rejected',
        reject_note: rejectNote.trim(),
      });
      toast.success(t('admin_batches.reject_success'));
      setRejectTarget(null);
      setRejectNote('');
      loadEnrollments();
      loadBatches();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common.error');
      setEnrActionErr(msg);
      toast.error(msg);
    } finally {
      setEnrActionLoading(false);
    }
  }

  const totalWaitingVerification = batches.reduce(
    (sum, b) => sum + Number(b.waiting_verification_count || 0),
    0
  );

  return (
    <div className="space-y-5">
      {/* Header + Sub-Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm">
        <div>
          <h2 className="font-heading font-bold text-navy text-base sm:text-lg">
            {t('admin_batches.title')}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">{t('admin_batches.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setSubTab('batches')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                subTab === 'batches' ? 'bg-navy text-white shadow-sm' : 'text-slate-700 hover:text-navy'
              }`}
            >
              {t('admin_batches.subtab_batches')} ({batches.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('enrollments')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                subTab === 'enrollments'
                  ? 'bg-navy text-white shadow-sm'
                  : 'text-slate-700 hover:text-navy'
              }`}
            >
              <span>{t('admin_batches.subtab_enrollments')}</span>
              {totalWaitingVerification > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-gold text-navy font-bold">
                  {totalWaitingVerification}
                </span>
              )}
            </button>
          </div>

          {!isOwner && subTab === 'batches' && (
            <Button variant="primary" className="!py-2 !px-3.5 !text-xs" onClick={openCreateBatch}>
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('admin_batches.add_batch')}</span>
            </Button>
          )}
        </div>
      </div>

      {/* SUB-TAB 1: DAFTAR BATCH */}
      {subTab === 'batches' && (
        <>
          {batchesErr && <ErrorBox message={batchesErr} onRetry={loadBatches} />}
          {batchesLoading ? (
            <AdminTableSkeleton count={3} />
          ) : batches.length === 0 ? (
            <EmptyState
              icon={<CalendarDays className="w-7 h-7" aria-hidden="true" />}
              title={t('admin_batches.no_batches')}
            />
          ) : (
            <div className="space-y-3">
              {batches.map((b) => {
                const pct =
                  b.quota_max > 0 ? Math.min(100, Math.round((b.quota_filled / b.quota_max) * 100)) : 0;
                return (
                  <div key={b.id} className="card space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <DeliveryModeBadge mode={b.delivery_mode} />
                          <BatchStatusBadge status={b.status} />
                          {Number(b.waiting_verification_count) > 0 && (
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-gold-light text-navy border border-gold/50">
                              {t('admin_batches.waiting_count', { count: b.waiting_verification_count })}
                            </span>
                          )}
                        </div>
                        <h3 className="font-heading font-bold text-navy text-base">{b.batch_name}</h3>
                        <p className="text-xs text-slate-500 font-mono">/program/{b.slug}</p>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="font-heading font-extrabold text-teal-dark text-base">
                          {t('common.idr')} {formatIdr(b.price)}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {t('admin_batches.total_enrollments', { count: b.total_enrollments || 0 })}
                        </p>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-3 text-xs text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
                        <span>{formatBatchDateRange(b.start_date, b.end_date, lang)}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
                        <span className="truncate">{b.location_or_platform || '-'}</span>
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between font-semibold text-navy">
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-teal-dark" aria-hidden="true" />
                            <span>
                              {b.quota_filled} / {b.quota_max}
                            </span>
                          </span>
                          <span>{pct}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${pct >= 100 ? 'bg-red-600' : 'bg-teal'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => {
                          setEnrBatchFilter(String(b.id));
                          setSubTab('enrollments');
                        }}
                        className="text-xs font-semibold text-teal-dark hover:underline"
                      >
                        {t('admin_batches.subtab_enrollments')} ({b.total_enrollments || 0})
                      </button>

                      <div className="flex items-center gap-2">
                        {isOwner ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-amber-900 bg-amber-50 border border-amber-300 px-2.5 py-1 rounded-full font-semibold">
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('owner.badge')}</span>
                          </span>
                        ) : (
                          <>
                            <Button
                              variant="secondary"
                              className="!py-1.5 !px-3 !text-xs !min-h-[36px]"
                              onClick={() => openEditBatch(b)}
                            >
                              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t('admin_batches.edit_batch')}</span>
                            </Button>
                            <Button
                              variant="danger"
                              className="!py-1.5 !px-3 !text-xs !min-h-[36px]"
                              onClick={() => setDeleteTarget(b)}
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t('admin_batches.cancel_batch')}</span>
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* SUB-TAB 2: PENDAFTAR & VERIFIKASI PEMBAYARAN ATOMIK */}
      {subTab === 'enrollments' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm">
            <select
              aria-label={t('admin_batches.filter_all_batches')}
              value={enrBatchFilter}
              onChange={(e) => setEnrBatchFilter(e.target.value)}
              className="input !w-auto !py-2 !text-xs min-w-[180px]"
            >
              <option value="">{t('admin_batches.filter_all_batches')}</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.batch_name}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap gap-1.5">
              {['', 'waiting_verification', 'pending', 'paid', 'rejected'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setEnrStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    enrStatusFilter === st
                      ? 'bg-navy text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-teal-light hover:text-teal-dark'
                  }`}
                >
                  {st === '' ? t('dashboard.filter_all') : t(`admin_batches.payment_${st}`)}
                </button>
              ))}
            </div>

            <div className="w-full sm:w-64 sm:ml-auto">
              <Input
                id="enr_search"
                type="text"
                placeholder={t('admin_batches.search_enrollments')}
                value={enrSearch}
                onChange={(e) => setEnrSearch(e.target.value)}
                className="!py-2 text-xs"
                rightElement={<Search className="w-4 h-4 text-slate-500 pointer-events-none" aria-hidden="true" />}
              />
            </div>
          </div>

          {enrErr && <ErrorBox message={enrErr} onRetry={loadEnrollments} />}

          {enrLoading ? (
            <AdminTableSkeleton count={4} />
          ) : enrollments.length === 0 ? (
            <EmptyState
              icon={<Users className="w-7 h-7" aria-hidden="true" />}
              title={t('admin_batches.no_enrollments')}
            />
          ) : (
            <div className="space-y-3">
              {enrollments.map((enr) => (
                <div key={enr.id} className="card space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-teal-dark">
                          {enr.enrollment_code}
                        </span>
                        <span className="text-xs text-slate-500">• {enr.batch_name}</span>
                      </div>
                      <h3 className="font-heading font-bold text-navy text-sm mt-1">
                        {enr.participant_name}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {enr.participant_email} · {enr.participant_phone}
                        {enr.affiliation ? ` · ${enr.affiliation}` : ''}
                      </p>
                    </div>
                    <EnrollmentStatusBadge status={enr.payment_status} />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
                    <div>
                      <span className="text-slate-600">{t('programs.total_transfer')}: </span>
                      <span className="font-extrabold text-navy text-sm">
                        {t('common.idr')} {formatIdr(enr.total_amount)}
                      </span>
                      {Number(enr.unique_code) > 0 && (
                        <span className="text-teal-dark font-semibold ml-1">(+{enr.unique_code})</span>
                      )}
                      <span className="text-slate-500 ml-3">
                        ({enr.quota_filled}/{enr.quota_max})
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {enr.proof_path && (
                        <button
                          type="button"
                          onClick={() => handleDownloadProof(enr)}
                          disabled={downloadingId === enr.id}
                          className="btn-secondary !py-1.5 !px-3 !text-xs !min-h-[36px]"
                        >
                          {downloadingId === enr.id ? (
                            <Spinner size="sm" />
                          ) : (
                            <>
                              <Download className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t('admin_batches.download_proof')}</span>
                            </>
                          )}
                        </button>
                      )}

                      {['pending', 'waiting_verification'].includes(enr.payment_status) &&
                        (isOwner ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-amber-900 bg-amber-50 border border-amber-300 px-2.5 py-1 rounded-full font-semibold">
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('owner.badge')}</span>
                          </span>
                        ) : (
                          <>
                            <Button
                              variant="primary"
                              className="!py-1.5 !px-3 !text-xs !min-h-[36px]"
                              onClick={() => {
                                setEnrActionErr('');
                                setApproveTarget(enr);
                              }}
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t('admin_batches.approve_paid')}</span>
                            </Button>
                            <Button
                              variant="danger"
                              className="!py-1.5 !px-3 !text-xs !min-h-[36px]"
                              onClick={() => {
                                setEnrActionErr('');
                                setRejectNote('');
                                setRejectTarget(enr);
                              }}
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t('admin_batches.reject_payment')}</span>
                            </Button>
                          </>
                        ))}
                    </div>
                  </div>

                  {enr.reject_note && (
                    <p className="text-xs text-red-800 bg-red-50 border border-red-200 p-2.5 rounded-lg">
                      <span className="font-semibold">{t('payment.reject_reason')}</span> {enr.reject_note}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL: CREATE / EDIT BATCH (ADMIN ONLY) */}
      <Modal
        open={batchModalOpen && !isOwner}
        title={editingBatch ? t('admin_batches.edit_batch') : t('admin_batches.add_batch')}
        onClose={() => setBatchModalOpen(false)}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveBatch} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          <Input
            id="b_name"
            label={t('admin_batches.batch_name')}
            value={batchForm.batch_name}
            onChange={(e) => setBatchForm({ ...batchForm, batch_name: e.target.value })}
            required
          />

          <div className="grid sm:grid-cols-2 gap-3">
            <Input
              id="b_slug"
              label={t('admin_batches.slug')}
              placeholder={t('admin_batches.slug_hint')}
              value={batchForm.slug}
              onChange={(e) => setBatchForm({ ...batchForm, slug: e.target.value })}
            />
            <Select
              id="b_service"
              label={t('admin_batches.service')}
              value={batchForm.service_id}
              onChange={(e) => setBatchForm({ ...batchForm, service_id: e.target.value })}
            >
              <option value="">{t('admin_batches.no_service')}</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {lang === 'en' ? s.name_en : s.name_id}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <Select
              id="b_mode"
              label={t('admin_batches.delivery_mode')}
              value={batchForm.delivery_mode}
              onChange={(e) => setBatchForm({ ...batchForm, delivery_mode: e.target.value })}
            >
              <option value="online">{t('programs.mode_online')}</option>
              <option value="offline">{t('programs.mode_offline')}</option>
              <option value="hybrid">{t('programs.mode_hybrid')}</option>
            </Select>
            <Input
              id="b_location"
              label={t('admin_batches.location_or_platform')}
              value={batchForm.location_or_platform}
              onChange={(e) => setBatchForm({ ...batchForm, location_or_platform: e.target.value })}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <Input
              id="b_start"
              type="date"
              label={t('admin_batches.start_date')}
              value={batchForm.start_date}
              onChange={(e) => setBatchForm({ ...batchForm, start_date: e.target.value })}
              required
            />
            <Input
              id="b_end"
              type="date"
              label={t('admin_batches.end_date')}
              value={batchForm.end_date}
              onChange={(e) => setBatchForm({ ...batchForm, end_date: e.target.value })}
              required
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <Input
              id="b_price"
              type="number"
              min="0"
              label={t('admin_batches.price')}
              value={batchForm.price}
              onChange={(e) => setBatchForm({ ...batchForm, price: e.target.value })}
              required
            />
            <Input
              id="b_quota"
              type="number"
              min="1"
              label={t('admin_batches.quota_max')}
              value={batchForm.quota_max}
              onChange={(e) => setBatchForm({ ...batchForm, quota_max: e.target.value })}
              required
            />
            <Select
              id="b_status"
              label={t('admin_batches.status')}
              value={batchForm.status}
              onChange={(e) => setBatchForm({ ...batchForm, status: e.target.value })}
            >
              {['upcoming', 'open', 'full', 'ongoing', 'completed', 'cancelled'].map((st) => (
                <option key={st} value={st}>
                  {t(`programs.status_${st}`)}
                </option>
              ))}
            </Select>
          </div>

          <Textarea
            id="b_syllabus"
            label={t('admin_batches.syllabus_label')}
            placeholder={t('admin_batches.syllabus_placeholder')}
            rows={4}
            value={batchForm.syllabus_text}
            onChange={(e) => setBatchForm({ ...batchForm, syllabus_text: e.target.value })}
          />

          {batchFormErr && (
            <p role="alert" className="text-red-700 text-xs font-medium">
              {batchFormErr}
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
              onClick={() => setBatchModalOpen(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="primary" className="flex-1" disabled={batchSaving}>
              {batchSaving ? <Spinner size="sm" /> : t('admin_batches.save_batch')}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: CONFIRM DELETE/CANCEL BATCH */}
      <Modal
        open={Boolean(deleteTarget) && !isOwner}
        title={t('admin_batches.cancel_batch')}
        onClose={() => setDeleteTarget(null)}
      >
        <p className="text-slate-600 text-sm mb-4">{t('admin_batches.confirm_delete')}</p>
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={() => setDeleteTarget(null)}>
            {t('common.cancel')}
          </Button>
          <Button variant="danger" className="flex-1" onClick={handleDeleteBatch} disabled={deleting}>
            {deleting ? <Spinner size="sm" /> : t('admin_batches.cancel_batch')}
          </Button>
        </div>
      </Modal>

      {/* MODAL: APPROVE ENROLLMENT (ATOMIC) */}
      <Modal
        open={Boolean(approveTarget) && !isOwner}
        title={t('admin_batches.approve_paid')}
        onClose={() => setApproveTarget(null)}
      >
        <p className="text-slate-600 text-sm mb-4">
          {t('admin_batches.confirm_approve', { name: approveTarget?.participant_name || '' })}
        </p>
        {enrActionErr && (
          <p role="alert" className="text-red-700 text-xs font-medium mb-3">
            {enrActionErr}
          </p>
        )}
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={() => setApproveTarget(null)}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="primary"
            className="flex-1"
            onClick={handleApproveEnrollment}
            disabled={enrActionLoading}
          >
            {enrActionLoading ? <Spinner size="sm" /> : t('admin_batches.approve_paid')}
          </Button>
        </div>
      </Modal>

      {/* MODAL: REJECT ENROLLMENT */}
      <Modal
        open={Boolean(rejectTarget) && !isOwner}
        title={t('admin_batches.reject_modal_title')}
        onClose={() => setRejectTarget(null)}
      >
        <form onSubmit={handleRejectEnrollment} className="space-y-4">
          <Textarea
            id="enr_reject_note"
            label={t('admin_batches.reject_note_label')}
            placeholder={t('admin_batches.reject_note_placeholder')}
            value={rejectNote}
            onChange={(e) => setRejectNote(e.target.value)}
            error={enrActionErr}
            required
          />
          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
              onClick={() => setRejectTarget(null)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              variant="danger"
              className="flex-1"
              disabled={rejectNote.trim().length < 3 || enrActionLoading}
            >
              {enrActionLoading ? <Spinner size="sm" /> : t('admin_batches.reject_payment')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
