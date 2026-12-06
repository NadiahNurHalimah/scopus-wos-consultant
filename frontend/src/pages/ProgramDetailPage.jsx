import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  FileUp,
  Lock,
  MapPin,
  ShieldCheck,
  Upload,
  Users,
} from 'lucide-react';
import { publicApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BatchDetailSkeleton } from '../components/Skeletons';
import {
  BatchStatusBadge,
  DeliveryModeBadge,
} from '../components/BatchCard';
import { formatBatchDateRange, formatIdr } from '../lib/formatters';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_EXTS = ['.jpg', '.jpeg', '.png', '.pdf'];
const MAX_FILE_BYTES = 5 * 1024 * 1024;

export default function ProgramDetailPage() {
  const { slug } = useParams();
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const toast = useToast();

  const lang = i18n.language?.slice(0, 2) || 'id';

  const [batch, setBatch] = useState(null);
  const [paymentInfo, setPaymentInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Form pendaftaran
  const [form, setForm] = useState({
    participant_name: '',
    participant_email: '',
    participant_phone: '',
    affiliation: '',
  });
  const [enrolling, setEnrolling] = useState(false);

  // State setelah berhasil daftar (atau unggah bukti dengan kode yang sudah ada)
  const [enrollment, setEnrollment] = useState(null);
  const [showCodeLookup, setShowCodeLookup] = useState(false);
  const [existingCodeInput, setExistingCodeInput] = useState('');

  // Upload bukti bayar
  const [proofFile, setProofFile] = useState(null);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [proofDone, setProofDone] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        participant_name: prev.participant_name || user.name || '',
        participant_email: prev.participant_email || user.email || '',
        participant_phone: prev.participant_phone || user.whatsapp || '',
        affiliation: prev.affiliation || user.institution || '',
      }));
    }
  }, [user]);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await publicApi.batches.getBySlug(slug);
      setBatch(res.data || null);
      setPaymentInfo(res.payment_info || null);
    } catch (err) {
      setError(err.message || t('common.error'));
      setBatch(null);
    } finally {
      setLoading(false);
    }
  }, [slug, t]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleCopy(text, key) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(String(text));
      setCopiedKey(key);
      toast.success(t('payment.copied'));
      setTimeout(() => setCopiedKey(''), 2000);
    } catch {
      toast.info(String(text));
    }
  }

  async function handleEnroll(e) {
    e.preventDefault();
    if (!batch) return;

    if (form.participant_name.trim().length < 2) {
      toast.error(t('diagnosis.validation_name'));
      return;
    }
    if (!EMAIL_RE.test(form.participant_email.trim())) {
      toast.error(t('diagnosis.validation_email'));
      return;
    }
    if (form.participant_phone.replace(/\D/g, '').length < 8) {
      toast.error(t('diagnosis.validation_whatsapp'));
      return;
    }

    setEnrolling(true);
    try {
      const res = await publicApi.batches.enroll(batch.id, {
        participant_name: form.participant_name.trim(),
        participant_email: form.participant_email.trim(),
        participant_phone: form.participant_phone.trim(),
        affiliation: form.affiliation.trim() || undefined,
      });
      setEnrollment(res.data);
      if (res.payment_info) setPaymentInfo(res.payment_info);
      setProofDone(false);
      toast.success(t('programs.enroll_success'));
    } catch (err) {
      toast.error(err.message || t('common.error'));
    } finally {
      setEnrolling(false);
    }
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) {
      setProofFile(null);
      return;
    }
    const lower = file.name.toLowerCase();
    const validExt = ALLOWED_EXTS.some((ext) => lower.endsWith(ext));
    if (!validExt) {
      toast.error(t('programs.invalid_file_type'));
      e.target.value = '';
      setProofFile(null);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      toast.error(t('programs.invalid_file_size'));
      e.target.value = '';
      setProofFile(null);
      return;
    }
    setProofFile(file);
  }

  async function handleUploadProof(e) {
    e.preventDefault();
    const targetCode = enrollment?.enrollment_code || existingCodeInput.trim().toUpperCase();
    if (!targetCode) {
      toast.error(t('programs.enter_existing_code'));
      return;
    }
    if (!proofFile) {
      toast.error(t('programs.upload_proof_desc'));
      return;
    }

    setUploadingProof(true);
    try {
      const fd = new FormData();
      fd.append('file', proofFile);
      const res = await publicApi.batches.uploadProof(targetCode, fd);
      setEnrollment((prev) => ({
        ...(prev || {}),
        enrollment_code: res.data?.enrollment_code || targetCode,
        payment_status: res.data?.payment_status || 'waiting_verification',
        total_amount: res.data?.total_amount ?? prev?.total_amount,
      }));
      setProofDone(true);
      setProofFile(null);
      toast.success(t('payment.proof_success'));
    } catch (err) {
      toast.error(err.message || t('common.error'));
    } finally {
      setUploadingProof(false);
    }
  }

  function handleSelectExistingCode(e) {
    e.preventDefault();
    const cleaned = existingCodeInput.trim().toUpperCase();
    if (!cleaned) return;
    setEnrollment({ enrollment_code: cleaned, manual_lookup: true });
    setProofDone(false);
  }

  const quotaMax = Number(batch?.quota_max) || 0;
  const quotaFilled = Number(batch?.quota_filled) || 0;
  const quotaRemaining = Math.max(0, quotaMax - quotaFilled);
  const pct = quotaMax > 0 ? Math.min(100, Math.round((quotaFilled / quotaMax) * 100)) : 0;
  const isFull = batch?.status === 'full' || quotaRemaining === 0;
  const canEnroll = batch && ['open', 'upcoming'].includes(batch.status) && !isFull;

  const serviceName = batch
    ? lang === 'en'
      ? batch.service_name_en
      : batch.service_name_id
    : null;
  const serviceDesc = batch
    ? lang === 'en'
      ? batch.service_description_en
      : batch.service_description_id
    : null;
  const syllabusList = Array.isArray(batch?.syllabus_json) ? batch.syllabus_json : [];

  return (
    <div className="min-h-screen bg-cream pt-24 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <Link
          to="/program"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:text-teal-dark transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('programs.back_to_list')}</span>
        </Link>

        {loading && <BatchDetailSkeleton />}

        {!loading && error && (
          <div className="card text-center py-12 border-red-200">
            <AlertCircle className="w-10 h-10 text-red-600 mx-auto mb-3" aria-hidden="true" />
            <h1 className="font-heading font-bold text-xl text-navy">{error}</h1>
            <Link to="/program" className="btn-primary mt-5">
              {t('programs.back_to_list')}
            </Link>
          </div>
        )}

        {!loading && batch && (
          <div className="grid lg:grid-cols-3 gap-8 items-start">
            {/* Kiri: Detail Batch & Silabus */}
            <div className="lg:col-span-2 space-y-6">
              <div className="card space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <DeliveryModeBadge mode={batch.delivery_mode} />
                  <BatchStatusBadge status={batch.status} />
                </div>

                <div>
                  {serviceName && (
                    <p className="text-xs font-bold uppercase tracking-wider text-teal-dark mb-1">
                      {t('programs.related_service')}: {serviceName}
                    </p>
                  )}
                  <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-navy leading-tight">
                    {batch.batch_name}
                  </h1>
                  {serviceDesc && (
                    <p className="text-sm text-slate-600 mt-3 leading-relaxed">{serviceDesc}</p>
                  )}
                </div>

                <div className="grid sm:grid-cols-2 gap-4 p-4 rounded-xl bg-cream border border-cream-dark text-sm">
                  <div className="flex items-start gap-2.5">
                    <Calendar className="w-4 h-4 text-teal-dark shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        {t('programs.schedule')}
                      </p>
                      <p className="font-semibold text-navy mt-0.5">
                        {formatBatchDateRange(batch.start_date, batch.end_date, lang)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-teal-dark shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        {t('programs.location')}
                      </p>
                      <p className="font-semibold text-navy mt-0.5">
                        {batch.location_or_platform || '-'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Progress Bar Kuota */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs sm:text-sm font-semibold">
                    <span className="inline-flex items-center gap-1.5 text-navy">
                      <Users className="w-4 h-4 text-teal-dark" aria-hidden="true" />
                      <span>
                        {t('programs.quota_label')}:{' '}
                        {t('programs.quota_progress', { filled: quotaFilled, max: quotaMax })}
                      </span>
                    </span>
                    <span className={isFull ? 'text-red-700 font-bold' : 'text-teal-dark font-bold'}>
                      {isFull
                        ? t('programs.quota_full_text')
                        : t('programs.quota_remaining', { count: quotaRemaining })}
                    </span>
                  </div>
                  <div
                    className="h-3 w-full rounded-full bg-slate-200 overflow-hidden"
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${isFull ? 'bg-red-600' : pct >= 75 ? 'bg-amber-500' : 'bg-teal'
                        }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Silabus Batch */}
              <div className="card space-y-5">
                <h2 className="font-heading font-bold text-lg sm:text-xl text-navy flex items-center gap-2 border-b border-slate-100 pb-3">
                  <BookOpen className="w-5 h-5 text-teal-dark" aria-hidden="true" />
                  <span>{t('programs.syllabus_title')}</span>
                </h2>

                {syllabusList.length === 0 ? (
                  <p className="text-sm text-slate-600">{t('programs.syllabus_empty')}</p>
                ) : (
                  <ol className="space-y-3">
                    {syllabusList.map((item, idx) => {
                      const isObj = item && typeof item === 'object';
                      const sessionTag = isObj && item.session
                        ? item.session
                        : t('programs.session_prefix', { num: idx + 1 });
                      const title = isObj ? item.title || item.topic || sessionTag : String(item);
                      const desc = isObj ? item.description || item.summary || '' : '';
                      return (
                        <li
                          key={idx}
                          className="p-4 rounded-xl bg-cream border border-cream-dark flex items-start gap-3.5"
                        >
                          <span className="w-8 h-8 rounded-lg bg-navy text-white font-heading font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-teal-dark">
                              {sessionTag}
                            </p>
                            <h3 className="font-heading font-bold text-sm sm:text-base text-navy mt-0.5">
                              {title}
                            </h3>
                            {desc && (
                              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                                {desc}
                              </p>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            </div>

            {/* Kanan: Sticky Panel Pendaftaran & Bukti Transfer */}
            <aside className="lg:sticky lg:top-24 space-y-4">
              <div className="card space-y-5 border-t-4 border-t-teal">
                {/* Harga */}
                <div className="pb-4 border-b border-slate-100">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {t('programs.investment')}
                  </p>
                  <p className="font-heading font-extrabold text-2xl sm:text-3xl text-navy mt-1">
                    {t('common.idr')} {formatIdr(batch.price)}
                  </p>
                </div>

                {/* STEP 3: Bukti Pembayaran Sudah Terunggah */}
                {proofDone && enrollment ? (
                  <div className="space-y-4 text-center py-2">
                    <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-700 mx-auto flex items-center justify-center">
                      <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
                    </div>
                    <h2 className="font-heading font-bold text-lg text-navy">
                      {t('programs.proof_uploaded_title')}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {t('programs.proof_uploaded_desc', { code: enrollment.enrollment_code })}
                    </p>
                    <div className="p-3 rounded-xl bg-cream border border-cream-dark font-mono font-bold text-navy tracking-wider">
                      {enrollment.enrollment_code}
                    </div>
                  </div>
                ) : enrollment ? (
                  /* STEP 2: Invoice & Form Unggah Bukti Transfer */
                  <div className="space-y-5">
                    <div>
                      <h2 className="font-heading font-bold text-base text-navy flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-teal-dark" aria-hidden="true" />
                        <span>{t('programs.invoice_title')}</span>
                      </h2>
                      <div className="mt-3 p-3.5 rounded-xl bg-navy text-white flex items-center justify-between gap-2">
                        <div>
                          <p className="text-[11px] text-slate-300 uppercase tracking-wider">
                            {t('programs.enrollment_code')}
                          </p>
                          <p className="font-mono font-bold text-base tracking-wider">
                            {enrollment.enrollment_code}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopy(enrollment.enrollment_code, 'code')}
                          className="p-2 rounded-lg bg-white/15 hover:bg-white/25 transition-colors"
                          aria-label={t('payment.copy')}
                        >
                          {copiedKey === 'code' ? (
                            <Check className="w-4 h-4 text-gold" aria-hidden="true" />
                          ) : (
                            <Copy className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    {!enrollment.manual_lookup && (
                      <div className="p-4 rounded-xl bg-cream border border-cream-dark space-y-2 text-sm">
                        <div className="flex justify-between text-slate-600">
                          <span>{t('programs.base_amount')}</span>
                          <span>
                            {t('common.idr')} {formatIdr(enrollment.base_amount)}
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>{t('programs.unique_code')}</span>
                          <span className="font-mono font-semibold text-teal-dark">
                            +{enrollment.unique_code}
                          </span>
                        </div>
                        <div className="flex justify-between items-center pt-2 border-t border-cream-dark font-bold text-navy text-base">
                          <span>{t('programs.total_transfer')}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(enrollment.total_amount, 'total')}
                            className="inline-flex items-center gap-1.5 text-teal-dark hover:underline"
                          >
                            <span>
                              {t('common.idr')} {formatIdr(enrollment.total_amount)}
                            </span>
                            {copiedKey === 'total' ? (
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    {paymentInfo && paymentInfo.account_number && (
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs sm:text-sm">
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {t('programs.bank_instruction')}
                        </p>
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <div>
                            <p className="font-bold text-navy">{paymentInfo.bank}</p>
                            <p className="font-mono font-bold text-base text-navy tracking-wide">
                              {paymentInfo.account_number}
                            </p>
                            <p className="text-xs text-slate-600">{paymentInfo.account_name}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopy(paymentInfo.account_number, 'bank')}
                            className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-2 rounded-lg bg-white border border-slate-300 text-navy hover:border-teal min-h-[38px]"
                          >
                            {copiedKey === 'bank' ? (
                              <Check className="w-3.5 h-3.5 text-teal-dark" aria-hidden="true" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>{copiedKey === 'bank' ? t('payment.copied') : t('payment.copy')}</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Form Upload Bukti Transfer */}
                    <form onSubmit={handleUploadProof} className="space-y-3 pt-2 border-t border-slate-100">
                      <h3 className="font-heading font-bold text-sm text-navy flex items-center gap-1.5">
                        <FileUp className="w-4 h-4 text-teal-dark" aria-hidden="true" />
                        <span>{t('programs.upload_proof_title')}</span>
                      </h3>
                      <p className="text-xs text-slate-600">{t('programs.upload_proof_desc')}</p>

                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.pdf"
                        onChange={handleFileChange}
                        className="block w-full text-xs text-slate-700 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-teal-light file:text-teal-dark hover:file:bg-teal/20 cursor-pointer"
                      />
                      {proofFile && (
                        <p className="text-xs text-teal-dark font-medium truncate">
                          {proofFile.name}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={uploadingProof || !proofFile}
                        className="btn-gold w-full"
                      >
                        <Upload className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {uploadingProof
                            ? t('programs.uploading_proof')
                            : t('programs.upload_proof_btn')}
                        </span>
                      </button>
                    </form>
                  </div>
                ) : !canEnroll ? (
                  /* Batch Penuh / Ditutup */
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 space-y-1.5">
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{t('programs.enroll_closed_title')}</span>
                      </div>
                      <p className="text-xs leading-relaxed">
                        {isFull ? t('programs.enroll_full_desc') : t('programs.enroll_unavailable_desc')}
                      </p>
                    </div>
                    <Link to="/diagnosa" className="btn-gold w-full">
                      {t('nav.free_diagnosis')}
                    </Link>
                  </div>
                ) : (
                  /* STEP 1: Form Pendaftaran Batch */
                  <form onSubmit={handleEnroll} className="space-y-4">
                    <div>
                      <h2 className="font-heading font-bold text-base text-navy">
                        {t('programs.enroll_card_title')}
                      </h2>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {t('programs.enroll_card_desc')}
                      </p>
                    </div>

                    <div>
                      <label htmlFor="enr-name" className="label">
                        {t('programs.participant_name')} <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="enr-name"
                        type="text"
                        required
                        value={form.participant_name}
                        onChange={(e) => setForm({ ...form, participant_name: e.target.value })}
                        placeholder={t('programs.participant_name_placeholder')}
                        className="input"
                      />
                    </div>

                    <div>
                      <label htmlFor="enr-email" className="label">
                        {t('programs.participant_email')} <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="enr-email"
                        type="email"
                        required
                        value={form.participant_email}
                        onChange={(e) => setForm({ ...form, participant_email: e.target.value })}
                        placeholder={t('programs.participant_email_placeholder')}
                        className="input"
                      />
                    </div>

                    <div>
                      <label htmlFor="enr-phone" className="label">
                        {t('programs.participant_phone')} <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="enr-phone"
                        type="tel"
                        required
                        value={form.participant_phone}
                        onChange={(e) => setForm({ ...form, participant_phone: e.target.value })}
                        placeholder={t('programs.participant_phone_placeholder')}
                        className="input"
                      />
                    </div>

                    <div>
                      <label htmlFor="enr-affiliation" className="label">
                        {t('programs.affiliation')}
                      </label>
                      <input
                        id="enr-affiliation"
                        type="text"
                        value={form.affiliation}
                        onChange={(e) => setForm({ ...form, affiliation: e.target.value })}
                        placeholder={t('programs.affiliation_placeholder')}
                        className="input"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={enrolling}
                      className="btn-gold w-full"
                    >
                      <span>{enrolling ? t('programs.enrolling') : t('programs.enroll_submit')}</span>
                    </button>

                    <div className="flex items-start gap-2 text-[11px] text-slate-500">
                      <ShieldCheck className="w-4 h-4 text-teal-dark shrink-0" aria-hidden="true" />
                      <span>{t('diagnosis.privacy_reassurance')}</span>
                    </div>
                  </form>
                )}

                {/* Link untuk peserta yang sudah punya kode pendaftaran */}
                {!enrollment && (
                  <div className="pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setShowCodeLookup((v) => !v)}
                      className="text-xs font-semibold text-teal-dark hover:underline w-full text-center"
                    >
                      {t('programs.already_have_code')}
                    </button>
                    {showCodeLookup && (
                      <form onSubmit={handleSelectExistingCode} className="mt-3 space-y-2">
                        <input
                          type="text"
                          value={existingCodeInput}
                          onChange={(e) => setExistingCodeInput(e.target.value.toUpperCase())}
                          placeholder={t('programs.enter_existing_code')}
                          className="input !py-2 !text-xs font-mono uppercase"
                        />
                        <button type="submit" className="btn-secondary w-full !py-2 !text-xs">
                          {t('programs.use_code_btn')}
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
