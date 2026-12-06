import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  ArrowRight,
  BookOpenText,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Compass,
  Copy,
  CreditCard,
  FileText,
  GraduationCap,
  MapPin,
  Plus,
  Tag,
  Upload,
  Users,
} from 'lucide-react';
import { publicApi } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { Button, EmptyState, ErrorBox, Input, Modal, Spinner } from '../ui';
import { ArticleListSkeleton, AdminTableSkeleton, BatchListSkeleton } from '../Skeletons';
import { BatchStatusBadge, DeliveryModeBadge } from '../BatchCard';
import { formatBatchDateRange, formatIdr } from '../../lib/formatters';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_PROOF_EXTS = ['.jpg', '.jpeg', '.png', '.pdf'];
const MAX_PROOF_BYTES = 5 * 1024 * 1024;

function formatShortDate(d, lang) {
  if (!d) return '-';
  try {
    return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(d));
  } catch {
    return String(d);
  }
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

// ─── Kartu Kelas untuk Portal Klien (dengan tombol Daftar Cepat) ─────────────
function ClientBatchPortalCard({ batch, onQuickEnroll }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.slice(0, 2) || 'id';

  const quotaMax = Number(batch.quota_max) || 0;
  const quotaFilled = Number(batch.quota_filled) || 0;
  const quotaRemaining = Math.max(0, quotaMax - quotaFilled);
  const pct = quotaMax > 0 ? Math.min(100, Math.round((quotaFilled / quotaMax) * 100)) : 0;
  const isFull = batch.status === 'full' || quotaRemaining === 0;
  const canEnroll = ['open', 'upcoming'].includes(batch.status) && !isFull;
  const isAlmostFull = !isFull && pct >= 75;
  const serviceName = lang === 'en' ? batch.service_name_en : batch.service_name_id;

  return (
    <article className="card !p-5 flex flex-col justify-between gap-4 hover:shadow-md hover:border-teal/40 transition-all duration-200">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <DeliveryModeBadge mode={batch.delivery_mode} />
          <BatchStatusBadge status={batch.status} />
        </div>

        <div>
          {serviceName && (
            <p className="text-[11px] font-semibold text-teal-dark uppercase tracking-wide mb-1">
              {serviceName}
            </p>
          )}
          <h3 className="font-heading font-bold text-base text-navy leading-snug">
            {batch.batch_name}
          </h3>
        </div>

        <div className="space-y-1.5 text-xs text-slate-600">
          <div className="flex items-start gap-2">
            <Calendar className="w-3.5 h-3.5 text-teal-dark shrink-0 mt-0.5" aria-hidden="true" />
            <span>{formatBatchDateRange(batch.start_date, batch.end_date, lang)}</span>
          </div>
          {batch.location_or_platform && (
            <div className="flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 text-teal-dark shrink-0 mt-0.5" aria-hidden="true" />
              <span className="line-clamp-1">{batch.location_or_platform}</span>
            </div>
          )}
        </div>

        {/* Sisa Kuota Progress */}
        <div className="p-3 rounded-xl bg-cream border border-cream-dark space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1 text-navy">
              <Users className="w-3.5 h-3.5 text-teal-dark" aria-hidden="true" />
              <span>{t('programs.quota_progress', { filled: quotaFilled, max: quotaMax })}</span>
            </span>
            <span
              className={`font-bold ${
                isFull ? 'text-red-700' : isAlmostFull ? 'text-amber-800' : 'text-teal-dark'
              }`}
            >
              {isFull
                ? t('programs.quota_full_text')
                : t('programs.quota_remaining', { count: quotaRemaining })}
            </span>
          </div>
          <div
            className="h-2 w-full rounded-full bg-slate-200 overflow-hidden"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t('programs.quota_label')}
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isFull ? 'bg-red-600' : isAlmostFull ? 'bg-amber-500' : 'bg-teal'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {t('programs.investment')}
          </span>
          <span className="font-heading font-extrabold text-base text-teal-dark">
            {t('common.idr')} {formatIdr(batch.price)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={canEnroll ? 'primary' : 'secondary'}
            disabled={!canEnroll}
            onClick={() => onQuickEnroll(batch)}
            className="flex-1 !py-2 !px-3 !text-xs !min-h-[38px]"
          >
            <span>{isFull ? t('programs.quota_full_text') : t('client_portal.quick_enroll_btn')}</span>
            {canEnroll && <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />}
          </Button>
          <Link
            to={`/program/${batch.slug}`}
            className="btn-secondary !py-2 !px-3 !text-xs !min-h-[38px] shrink-0"
          >
            {t('client_portal.detail_btn')}
          </Link>
        </div>
      </div>
    </article>
  );
}

// ─── Modal Daftar Cepat (Pre-fill dari Profil User Login) ────────────────────
export function QuickEnrollModal({
  batch,
  user,
  paymentInfo,
  onClose,
  onSuccess,
  onGoToMyClasses,
}) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const lang = i18n.language?.slice(0, 2) || 'id';

  const [form, setForm] = useState({
    participant_name: '',
    participant_email: '',
    participant_phone: '',
    affiliation: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formErr, setFormErr] = useState('');
  const [createdResult, setCreatedResult] = useState(null);

  useEffect(() => {
    if (batch) {
      setForm({
        participant_name: user?.name || '',
        participant_email: user?.email || '',
        participant_phone: user?.whatsapp || '',
        affiliation: user?.institution || '',
      });
      setFormErr('');
      setCreatedResult(null);
    }
  }, [batch, user]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!batch) return;
    setFormErr('');

    if (form.participant_name.trim().length < 2) {
      setFormErr(t('diagnosis.validation_name'));
      return;
    }
    if (!EMAIL_RE.test(form.participant_email.trim())) {
      setFormErr(t('diagnosis.validation_email'));
      return;
    }
    if (form.participant_phone.replace(/\D/g, '').length < 8) {
      setFormErr(t('diagnosis.validation_whatsapp'));
      return;
    }

    setSubmitting(true);
    try {
      const res = await publicApi.batches.enroll(batch.id, {
        participant_name: form.participant_name.trim(),
        participant_email: form.participant_email.trim(),
        participant_phone: form.participant_phone.trim(),
        affiliation: form.affiliation.trim() || undefined,
      });
      setCreatedResult({
        enrollment: res.data,
        paymentInfo: res.payment_info || paymentInfo || null,
      });
      toast.success(t('client_portal.quick_enroll_success'));
      if (onSuccess) onSuccess(res.data);
    } catch (err) {
      const msg = err.message || t('common.error');
      setFormErr(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={Boolean(batch)}
      title={t('client_portal.quick_enroll_title')}
      onClose={onClose}
      maxWidth="max-w-lg"
    >
      {batch && !createdResult && (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="p-3.5 rounded-xl bg-teal-light/60 border border-teal/30 space-y-1">
            <p className="text-xs font-bold text-teal-dark uppercase tracking-wide">
              {formatBatchDateRange(batch.start_date, batch.end_date, lang)}
            </p>
            <p className="font-heading font-bold text-sm text-navy">{batch.batch_name}</p>
            <p className="text-xs font-semibold text-navy">
              {t('programs.investment')}:{' '}
              <span className="text-teal-dark font-extrabold">
                {t('common.idr')} {formatIdr(batch.price)}
              </span>
            </p>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            {t('client_portal.quick_enroll_desc')}
          </p>

          {formErr && (
            <div role="alert" className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-3.5 py-2.5 text-xs font-medium">
              {formErr}
            </div>
          )}

          <Input
            id="qe_name"
            label={t('programs.participant_name')}
            value={form.participant_name}
            onChange={(e) => setForm((f) => ({ ...f, participant_name: e.target.value }))}
            required
          />
          <Input
            id="qe_email"
            type="email"
            label={t('programs.participant_email')}
            value={form.participant_email}
            onChange={(e) => setForm((f) => ({ ...f, participant_email: e.target.value }))}
            required
          />
          <Input
            id="qe_phone"
            type="tel"
            label={t('programs.participant_phone')}
            value={form.participant_phone}
            onChange={(e) => setForm((f) => ({ ...f, participant_phone: e.target.value }))}
            placeholder="0812..."
            required
          />
          <Input
            id="qe_affiliation"
            label={t('programs.affiliation')}
            value={form.affiliation}
            onChange={(e) => setForm((f) => ({ ...f, affiliation: e.target.value }))}
          />

          <div className="flex gap-2.5 justify-end pt-2">
            <Button type="button" variant="secondary" onClick={onClose} className="!py-2 !px-4 !text-xs">
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="primary" disabled={submitting} aria-busy={submitting} className="!py-2 !px-5 !text-xs">
              {submitting ? (
                <>
                  <Spinner size="sm" />
                  <span>{t('programs.enrolling')}</span>
                </>
              ) : (
                t('client_portal.quick_enroll_confirm')
              )}
            </Button>
          </div>
        </form>
      )}

      {batch && createdResult && (
        <div className="space-y-4">
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-heading font-bold text-sm text-navy">
                {t('client_portal.quick_enroll_success')}
              </p>
              <p className="text-xs text-slate-600 mt-0.5">{batch.batch_name}</p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-cream border border-cream-dark space-y-2 text-xs sm:text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-slate-600">{t('client_portal.quick_enroll_code_label')}</span>
              <span className="font-mono font-bold text-navy">
                {createdResult.enrollment?.enrollment_code}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-600">{t('client_portal.base_fee')}</span>
              <span className="font-semibold text-navy">
                {t('common.idr')} {formatIdr(createdResult.enrollment?.base_amount)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-600">{t('client_portal.unique_code')}</span>
              <span className="font-semibold text-teal-dark">
                +{createdResult.enrollment?.unique_code || 0}
              </span>
            </div>
            <div className="flex justify-between gap-2 pt-2 border-t border-slate-200 font-bold">
              <span className="text-navy">{t('client_portal.quick_enroll_total_label')}</span>
              <span className="text-teal-dark">
                {t('common.idr')} {formatIdr(createdResult.enrollment?.total_amount)}
              </span>
            </div>
          </div>

          {createdResult.paymentInfo?.account_number && (
            <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs space-y-1">
              <p className="font-bold text-navy uppercase tracking-wider text-[11px]">
                {t('client_portal.transfer_to')}
              </p>
              <p className="text-navy font-semibold">
                {createdResult.paymentInfo.bank} —{' '}
                <span className="font-mono">{createdResult.paymentInfo.account_number}</span>
              </p>
              <p className="text-slate-600">
                {t('payment.account_name')}: {createdResult.paymentInfo.account_name}
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-2 justify-end pt-2">
            <Button type="button" variant="secondary" onClick={onClose} className="!py-2 !px-4 !text-xs">
              {t('common.close')}
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={() => {
                onClose();
                if (onGoToMyClasses) onGoToMyClasses();
              }}
              className="!py-2 !px-4 !text-xs"
            >
              <span>{t('client_portal.go_to_my_classes')}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

// ─── Seksi Onboarding & Kelas Terbuka bagi Klien Baru ─────────────────────────
export function ClientEmptyConsultationShowcase({
  batches = [],
  batchesLoading = false,
  onStartConsultation,
  onQuickEnroll,
  onExplorePrograms,
}) {
  const { t } = useTranslation();

  const openBatches = useMemo(
    () =>
      batches
        .filter((b) => ['open', 'upcoming'].includes(b.status) && Number(b.quota_filled) < Number(b.quota_max))
        .slice(0, 3),
    [batches]
  );

  return (
    <div className="space-y-6">
      {/* Welcoming Quick-Start Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-navy via-navy-mid to-navy text-white p-6 sm:p-8 shadow-md border border-white/10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-teal-light text-xs font-semibold bg-white/10 border border-white/15 px-3 py-1 rounded-full">
              <Compass className="w-3.5 h-3.5 text-teal" aria-hidden="true" />
              <span>{t('client_portal.onboarding_badge')}</span>
            </span>
            <h2 className="font-heading font-bold text-xl sm:text-2xl text-white">
              {t('client_portal.onboarding_title')}
            </h2>
            <p className="text-slate-200 text-xs sm:text-sm leading-relaxed">
              {t('client_portal.onboarding_desc')}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Button type="button" variant="primary" onClick={onStartConsultation} className="!bg-teal hover:!bg-teal-dark !text-white !border-0">
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{t('client_portal.onboarding_cta_consult')}</span>
            </Button>
            <Link to="/diagnosa" className="btn-outline-white !py-2.5 !px-4 !text-xs">
              <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
              <span>{t('client_portal.onboarding_cta_diagnosis')}</span>
            </Link>
            <button
              type="button"
              onClick={onExplorePrograms}
              className="btn-outline-white !py-2.5 !px-4 !text-xs"
            >
              <CalendarDays className="w-4 h-4" aria-hidden="true" />
              <span>{t('client_portal.onboarding_cta_classes')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Preview Kelas yang Sedang Buka */}
      {(batchesLoading || openBatches.length > 0) && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="font-heading font-bold text-lg text-navy flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-teal-dark" aria-hidden="true" />
                <span>{t('client_portal.open_classes_title')}</span>
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                {t('client_portal.open_classes_subtitle')}
              </p>
            </div>
            <button
              type="button"
              onClick={onExplorePrograms}
              className="inline-flex items-center gap-1 text-xs font-bold text-teal-dark hover:text-navy transition-colors"
            >
              <span>{t('client_portal.view_all_classes')}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {batchesLoading ? (
            <BatchListSkeleton count={3} />
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {openBatches.map((batch) => (
                <ClientBatchPortalCard
                  key={batch.id}
                  batch={batch}
                  onQuickEnroll={onQuickEnroll}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Tab 2: Jelajah Kelas & Program ──────────────────────────────────────────
export function ExploreProgramsTab({
  batches = [],
  loading,
  error,
  onRetry,
  onQuickEnroll,
}) {
  const { t } = useTranslation();
  const [mode, setMode] = useState('all');

  const filtered = useMemo(() => {
    if (mode === 'all') return batches;
    return batches.filter((b) => b.delivery_mode === mode);
  }, [batches, mode]);

  const modes = [
    { key: 'all',     labelKey: 'programs.filter_all' },
    { key: 'online',  labelKey: 'programs.mode_online' },
    { key: 'offline', labelKey: 'programs.mode_offline' },
    { key: 'hybrid',  labelKey: 'programs.mode_hybrid' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading font-bold text-lg text-navy">
            {t('client_portal.explore_title')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            {t('client_portal.explore_subtitle')}
          </p>
        </div>
        <Link
          to="/program"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-dark hover:text-navy transition-colors"
        >
          <span>{t('client_portal.open_program_page')}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {modes.map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => setMode(m.key)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              mode === m.key
                ? 'bg-navy text-white border-navy'
                : 'bg-white text-navy border-slate-300 hover:border-teal hover:text-teal-dark'
            }`}
          >
            {t(m.labelKey)}
          </button>
        ))}
      </div>

      {loading && <BatchListSkeleton count={3} />}

      {!loading && error && <ErrorBox message={error} onRetry={onRetry} />}

      {!loading && !error && filtered.length === 0 && (
        <EmptyState
          icon={<CalendarDays className="w-7 h-7" aria-hidden="true" />}
          title={t('client_portal.no_batches')}
        />
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((batch) => (
            <ClientBatchPortalCard
              key={batch.id}
              batch={batch}
              onQuickEnroll={onQuickEnroll}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Kartu Pendaftaran Kelas Saya + Unggah Bukti Pembayaran ──────────────────
function ClientEnrollmentCard({ enrollment, paymentInfo, onProofUploaded }) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const lang = i18n.language?.slice(0, 2) || 'id';
  const fileRef = useRef(null);

  const [proofFile, setProofFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [copiedAcc, setCopiedAcc] = useState(false);

  const needsProof =
    enrollment.payment_status === 'pending' || enrollment.payment_status === 'rejected';
  const serviceName =
    lang === 'en' ? enrollment.service_name_en : enrollment.service_name_id;

  async function handleCopyAccount() {
    if (!paymentInfo?.account_number) return;
    try {
      await navigator.clipboard.writeText(paymentInfo.account_number);
      setCopiedAcc(true);
      toast.success(t('payment.copied'));
      setTimeout(() => setCopiedAcc(false), 2000);
    } catch {
      toast.info(paymentInfo.account_number);
    }
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) {
      setProofFile(null);
      return;
    }
    const lower = file.name.toLowerCase();
    if (!ALLOWED_PROOF_EXTS.some((ext) => lower.endsWith(ext))) {
      toast.error(t('programs.invalid_file_type'));
      e.target.value = '';
      setProofFile(null);
      return;
    }
    if (file.size > MAX_PROOF_BYTES) {
      toast.error(t('programs.invalid_file_size'));
      e.target.value = '';
      setProofFile(null);
      return;
    }
    setProofFile(file);
  }

  async function handleUploadProof(e) {
    e.preventDefault();
    if (!proofFile) {
      toast.error(t('client_portal.upload_proof_hint'));
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', proofFile);
      await publicApi.batches.uploadProof(enrollment.enrollment_code, fd);
      setProofFile(null);
      if (fileRef.current) fileRef.current.value = '';
      toast.success(t('payment.proof_success'));
      if (onProofUploaded) onProofUploaded();
    } catch (err) {
      toast.error(err.message || t('common.error'));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="card !p-5 space-y-4">
      {/* Header Bar */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-teal-dark bg-teal-light border border-teal/30 px-2.5 py-0.5 rounded-md">
              {enrollment.enrollment_code}
            </span>
            <DeliveryModeBadge mode={enrollment.delivery_mode} />
            <EnrollmentStatusBadge status={enrollment.payment_status} />
          </div>
          {serviceName && (
            <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-dark">
              {serviceName}
            </p>
          )}
          <h3 className="font-heading font-bold text-base sm:text-lg text-navy">
            <Link
              to={`/program/${enrollment.batch_slug}`}
              className="hover:text-teal-dark transition-colors"
            >
              {enrollment.batch_name}
            </Link>
          </h3>
        </div>

        <Link
          to={`/program/${enrollment.batch_slug}`}
          className="btn-secondary !py-1.5 !px-3 !text-xs !min-h-[36px] shrink-0"
        >
          {t('client_portal.view_batch_detail')}
        </Link>
      </div>

      {/* Jadwal, Lokasi, Nominal */}
      <div className="grid sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-cream border border-cream-dark text-xs">
        <div className="flex items-start gap-2">
          <Calendar className="w-4 h-4 text-teal-dark shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
              {t('programs.schedule')}
            </p>
            <p className="font-semibold text-navy mt-0.5">
              {formatBatchDateRange(enrollment.start_date, enrollment.end_date, lang)}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <MapPin className="w-4 h-4 text-teal-dark shrink-0 mt-0.5" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
              {t('programs.location')}
            </p>
            <p className="font-semibold text-navy mt-0.5 truncate">
              {enrollment.location_or_platform || '-'}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <CreditCard className="w-4 h-4 text-teal-dark shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
              {t('client_portal.total_transfer')}
            </p>
            <p className="font-heading font-extrabold text-teal-dark text-sm mt-0.5">
              {t('common.idr')} {formatIdr(enrollment.total_amount)}
            </p>
            <p className="text-[11px] text-slate-500">
              {t('client_portal.base_fee')}: {formatIdr(enrollment.base_amount)} ·{' '}
              {t('client_portal.unique_code')}: +{enrollment.unique_code}
            </p>
          </div>
        </div>
      </div>

      {/* Reject Note */}
      {enrollment.payment_status === 'rejected' && enrollment.reject_note && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-800">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" aria-hidden="true" />
          <div>
            <p className="font-bold">{t('client_portal.rejected_reason')}:</p>
            <p className="mt-0.5">{enrollment.reject_note}</p>
          </div>
        </div>
      )}

      {/* Upload / Re-upload Bukti Pembayaran (pending / rejected) */}
      {needsProof && (
        <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
          {paymentInfo?.account_number && (
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 text-xs">
              <div>
                <p className="font-bold text-navy uppercase tracking-wider text-[11px]">
                  {t('client_portal.transfer_to')}
                </p>
                <p className="text-navy font-semibold mt-0.5">
                  {paymentInfo.bank} —{' '}
                  <span className="font-mono font-bold">{paymentInfo.account_number}</span>{' '}
                  <span className="text-slate-600 font-normal">
                    ({paymentInfo.account_name})
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyAccount}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-navy hover:border-teal hover:text-teal-dark transition-colors"
              >
                {copiedAcc ? (
                  <Check className="w-3.5 h-3.5 text-teal-dark" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copiedAcc ? t('payment.copied') : t('payment.copy')}</span>
              </button>
            </div>
          )}

          <form onSubmit={handleUploadProof} className="space-y-2.5">
            <label
              htmlFor={`proof_${enrollment.id}`}
              className="block text-xs font-bold text-navy"
            >
              {enrollment.payment_status === 'rejected'
                ? t('client_portal.reupload_proof_title')
                : t('client_portal.upload_proof_title')}
            </label>
            <p className="text-[11px] text-slate-600">{t('client_portal.upload_proof_hint')}</p>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <input
                ref={fileRef}
                id={`proof_${enrollment.id}`}
                type="file"
                accept=".jpg,.jpeg,.png,.pdf"
                onChange={handleFileChange}
                className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-navy hover:file:bg-teal-light cursor-pointer"
              />
              <Button
                type="submit"
                variant="primary"
                disabled={uploading || !proofFile}
                aria-busy={uploading}
                className="!py-2 !px-4 !text-xs whitespace-nowrap shrink-0"
              >
                {uploading ? (
                  <>
                    <Spinner size="sm" />
                    <span>{t('payment.uploading')}</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('client_portal.submit_proof_btn')}</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>
      )}

      {enrollment.payment_status === 'waiting_verification' && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-2.5 text-xs text-amber-900 font-medium">
          <Clock className="w-4 h-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>{t('client_portal.waiting_verification_note')}</span>
        </div>
      )}

      {enrollment.payment_status === 'paid' && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900 font-medium">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" aria-hidden="true" />
            <span>{t('client_portal.paid_note')}</span>
          </span>
          {enrollment.verified_at && (
            <span className="text-[11px] text-emerald-800">
              {t('client_portal.verified_at')}: {formatShortDate(enrollment.verified_at, lang)}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Tab 3: Kelas Saya ───────────────────────────────────────────────────────
export function MyClassesTab({
  enrollments = [],
  paymentInfo,
  loading,
  error,
  onRetry,
  onProofUploaded,
  onExplorePrograms,
}) {
  const { t } = useTranslation();

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-heading font-bold text-lg text-navy">
          {t('client_portal.my_classes_title')}
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
          {t('client_portal.my_classes_subtitle')}
        </p>
      </div>

      {loading && <AdminTableSkeleton count={3} />}

      {!loading && error && <ErrorBox message={error} onRetry={onRetry} />}

      {!loading && !error && enrollments.length === 0 && (
        <EmptyState
          icon={<GraduationCap className="w-7 h-7" aria-hidden="true" />}
          title={t('client_portal.no_classes_title')}
          description={t('client_portal.no_classes_desc')}
          action={
            <Button type="button" variant="primary" onClick={onExplorePrograms}>
              <CalendarDays className="w-4 h-4" aria-hidden="true" />
              <span>{t('client_portal.browse_classes_btn')}</span>
            </Button>
          }
        />
      )}

      {!loading && !error && enrollments.length > 0 && (
        <div className="space-y-4">
          {enrollments.map((enr) => (
            <ClientEnrollmentCard
              key={enr.id}
              enrollment={enr}
              paymentInfo={paymentInfo}
              onProofUploaded={onProofUploaded}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Kartu Artikel Mini untuk Dashboard Klien ────────────────────────────────
function ClientArticleCard({ article }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.slice(0, 2) || 'id';
  const [imgError, setImgError] = useState(false);

  const title = lang === 'en' ? article.title_en || article.title_id : article.title_id;
  const excerpt = lang === 'en' ? article.excerpt_en || article.excerpt_id : article.excerpt_id;

  return (
    <article className="card !p-4 flex flex-col justify-between gap-3 hover:shadow-md hover:border-teal/40 transition-all duration-200">
      <div className="space-y-3">
        {/* Thumbnail / Fallback Editorial Visual */}
        <Link to={`/artikel/${article.slug}`} className="block overflow-hidden rounded-xl">
          {article.thumbnail_path && !imgError ? (
            <img
              src={article.thumbnail_path}
              alt={title}
              onError={() => setImgError(true)}
              className="w-full h-36 object-cover bg-navy transition-transform duration-300 hover:scale-[1.02]"
            />
          ) : (
            <div className="w-full h-36 bg-gradient-to-br from-navy via-navy-mid to-teal-dark flex flex-col items-center justify-center p-4 text-center relative">
              <BookOpenText className="w-8 h-8 text-teal-light/90 mb-2" aria-hidden="true" />
              <span className="text-[11px] font-semibold text-teal-light/90 uppercase tracking-wider line-clamp-1">
                {article.category}
              </span>
            </div>
          )}
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-light text-teal-dark font-semibold border border-teal/25">
            <Tag className="w-3 h-3" aria-hidden="true" />
            <span>{article.category}</span>
          </span>
          <span className="inline-flex items-center gap-1 text-slate-500">
            <Calendar className="w-3 h-3" aria-hidden="true" />
            <span>{formatShortDate(article.published_at || article.created_at, lang)}</span>
          </span>
        </div>

        <h3 className="font-heading font-bold text-sm text-navy leading-snug line-clamp-2">
          <Link to={`/artikel/${article.slug}`} className="hover:text-teal-dark transition-colors">
            {title}
          </Link>
        </h3>

        {excerpt && (
          <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">{excerpt}</p>
        )}
      </div>

      <div className="pt-2.5 border-t border-slate-100">
        <Link
          to={`/artikel/${article.slug}`}
          className="inline-flex items-center gap-1 text-xs font-bold text-teal-dark hover:text-navy transition-colors"
        >
          <span>{t('client_portal.read_article')}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

// ─── Widget Artikel & Edukasi Terbaru (4 Artikel) ────────────────────────────
export function ClientArticlesSection({
  articles = [],
  loading = false,
  error = '',
  onRetry,
}) {
  const { t } = useTranslation();

  return (
    <section
      aria-label={t('client_portal.articles_title')}
      className="pt-8 mt-8 border-t border-slate-200/80 space-y-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-heading font-bold text-lg sm:text-xl text-navy flex items-center gap-2">
            <BookOpenText className="w-5 h-5 text-teal-dark" aria-hidden="true" />
            <span>{t('client_portal.articles_title')}</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            {t('client_portal.articles_subtitle')}
          </p>
        </div>

        <Link
          to="/artikel"
          className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-teal-dark hover:text-navy transition-colors shrink-0"
        >
          <span>{t('client_portal.view_all_articles')}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>

      {loading && <ArticleListSkeleton count={3} />}

      {!loading && error && <ErrorBox message={error} onRetry={onRetry} />}

      {!loading && !error && articles.length === 0 && (
        <div className="card !p-6 text-center text-xs sm:text-sm text-slate-600 flex items-center justify-center gap-2">
          <FileText className="w-4 h-4 text-teal-dark shrink-0" aria-hidden="true" />
          <span>{t('client_portal.no_articles')}</span>
        </div>
      )}

      {!loading && !error && articles.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {articles.map((art) => (
            <ClientArticleCard key={art.id} article={art} />
          ))}
        </div>
      )}
    </section>
  );
}
