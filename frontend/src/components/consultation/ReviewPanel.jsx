import { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  Check,
  ClipboardList,
  FileCheck,
  FileText,
  Paperclip,
  PenTool,
  Pin,
  Target,
  Wrench,
  X,
} from 'lucide-react';
import { consultations as consultApi, ApiError } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { Button, Textarea, Select, Spinner } from '../ui';

function formatDate(d) {
  if (!d) return '-';
  const date = new Date(d);
  if (isNaN(date.getTime())) return '-';
  return date.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function VerdictBadge({ verdict }) {
  const map = {
    revision_needed: {
      label: 'Perlu Revisi',
      classes: 'bg-rose-50 text-rose-700 border-rose-200',
      Icon: AlertTriangle,
    },
    approved: {
      label: 'Disetujui',
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      Icon: Check,
    },
    reviewed: {
      label: 'Selesai Ditinjau',
      classes: 'bg-sky-50 text-sky-800 border-sky-200',
      Icon: FileCheck,
    },
  };
  const item = map[verdict] || map.reviewed;
  const BadgeIcon = item.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${item.classes}`}
    >
      <BadgeIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{item.label}</span>
    </span>
  );
}

export default function ReviewPanel({
  reviews = [],
  manuscripts = [],
  consultationId,
  consultationStatus,
  currentUserRole,
  onReviewSubmitted,
}) {
  const { t } = useTranslation();
  const toast = useToast();
  const [showForm, setShowForm] = useState(false);
  const [manuscriptId, setManuscriptId] = useState('');
  const [verdict, setVerdict] = useState('reviewed');
  const [summary, setSummary] = useState('');
  const [improvementPoints, setImprovementPoints] = useState('');
  const [journalRecommendations, setJournalRecommendations] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [downloadingAtt, setDownloadingAtt] = useState(null);
  const fileInputRef = useRef(null);

  const isConsultantOrAdmin = currentUserRole === 'consultant' || currentUserRole === 'admin';
  const canSubmitReview = isConsultantOrAdmin && consultationStatus === 'in_progress';

  // Filter manuscripts yang bukan final_deliverable
  const reviewableManuscripts = manuscripts.filter((m) => m.file_type !== 'final_deliverable');

  function handleFileChange(e) {
    setError('');
    const f = e.target.files[0];
    if (!f) return;
    const ext = '.' + f.name.split('.').pop().toLowerCase();
    if (!['.pdf', '.docx'].includes(ext)) {
      setError('Hanya file PDF atau DOCX yang diizinkan');
      setAttachment(null);
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      setError('Ukuran file lampiran review maksimal 10 MB');
      setAttachment(null);
      return;
    }
    setAttachment(f);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!manuscriptId) {
      setError('Pilih versi naskah yang direview');
      return;
    }
    if (!summary.trim() || summary.trim().length < 5) {
      setError('Isi ringkasan review naskah (minimal 5 karakter)');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const fd = new FormData();
      fd.append('manuscript_id', manuscriptId);
      fd.append('verdict', verdict);
      fd.append('summary', summary.trim());
      if (improvementPoints.trim()) fd.append('improvement_points', improvementPoints.trim());
      if (journalRecommendations.trim()) fd.append('journal_recommendations', journalRecommendations.trim());
      if (attachment) fd.append('file', attachment);

      await consultApi.submitReview(consultationId, fd);
      setShowForm(false);
      setManuscriptId('');
      setVerdict('reviewed');
      setSummary('');
      setImprovementPoints('');
      setJournalRecommendations('');
      setAttachment(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (onReviewSubmitted) onReviewSubmitted();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setSubmitting(false);
    }
  }

  async function downloadAttachment(reviewId, filename) {
    setDownloadingAtt(reviewId);
    try {
      const blob = await consultApi.downloadReviewAttachment(reviewId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || `catatan_review_${reviewId}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Gagal mengunduh lampiran review');
    } finally {
      setDownloadingAtt(null);
    }
  }

  return (
    <div id="review-section" className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
        <div>
          <h2 className="font-heading font-bold text-navy text-lg sm:text-xl flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-teal-dark shrink-0" aria-hidden="true" />
            <span>{t('review.title')}</span>
          </h2>
          <p className="text-slate-600 text-xs mt-0.5">{t('review.subtitle')}</p>
        </div>

        {canSubmitReview && (
          <Button
            type="button"
            variant={showForm ? 'secondary' : 'gold'}
            className="!py-1.5 !px-3.5 !text-xs font-semibold"
            onClick={() => {
              setShowForm(!showForm);
              if (!showForm && reviewableManuscripts.length > 0 && !manuscriptId) {
                setManuscriptId(reviewableManuscripts[0].id);
              }
            }}
          >
            {showForm ? (
              <>
                <X className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Tutup Form</span>
              </>
            ) : (
              <>
                <PenTool className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t('review.form_title')}</span>
              </>
            )}
          </Button>
        )}
      </div>

      {/* Form Review untuk Konsultan */}
      {showForm && canSubmitReview && (
        <form onSubmit={handleSubmit} className="bg-cream/60 border border-teal/30 rounded-2xl p-5 space-y-4 animate-fade-in">
          <div className="border-b border-teal/20 pb-2">
            <h3 className="font-heading font-semibold text-navy text-sm">
              Form Review & Evaluasi Naskah
            </h3>
            <p className="text-slate-600 text-xs">
              Berikan evaluasi mendalam, rekomendasi kuartil/jurnal, dan catatan revisi untuk klien.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ms_select" className="block text-xs font-semibold text-navy mb-1">
                Pilih Versi Naskah <span className="text-red-500">*</span>
              </label>
              <Select
                id="ms_select"
                value={manuscriptId}
                onChange={(e) => setManuscriptId(e.target.value)}
                required
                className="text-xs"
              >
                <option value="">-- Pilih Naskah --</option>
                {reviewableManuscripts.map((m) => (
                  <option key={m.id} value={m.id}>
                    Versi {m.version} - {m.original_name}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label htmlFor="verdict_select" className="block text-xs font-semibold text-navy mb-1">
                {t('review.verdict_label')} <span className="text-red-500">*</span>
              </label>
              <Select
                id="verdict_select"
                value={verdict}
                onChange={(e) => setVerdict(e.target.value)}
                required
                className="text-xs"
              >
                <option value="reviewed">{t('review.verdict_reviewed')}</option>
                <option value="revision_needed">{t('review.verdict_revision_needed')}</option>
                <option value="approved">{t('review.verdict_approved')}</option>
              </Select>
            </div>
          </div>

          <div>
            <label htmlFor="summary_input" className="block text-xs font-semibold text-navy mb-1">
              {t('review.summary_label')} <span className="text-red-500">*</span>
            </label>
            <Textarea
              id="summary_input"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder={t('review.summary_placeholder')}
              className="text-xs !min-h-[80px]"
              required
            />
          </div>

          <div>
            <label htmlFor="points_input" className="block text-xs font-semibold text-navy mb-1">
              {t('review.improvement_points_label')} (Opsional)
            </label>
            <Textarea
              id="points_input"
              value={improvementPoints}
              onChange={(e) => setImprovementPoints(e.target.value)}
              placeholder={t('review.improvement_points_placeholder')}
              className="text-xs !min-h-[70px]"
            />
          </div>

          <div>
            <label htmlFor="journal_input" className="block text-xs font-semibold text-navy mb-1">
              {t('review.journal_recommendations_label')} (Opsional)
            </label>
            <Textarea
              id="journal_input"
              value={journalRecommendations}
              onChange={(e) => setJournalRecommendations(e.target.value)}
              placeholder={t('review.journal_recommendations_placeholder')}
              className="text-xs !min-h-[60px]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-navy mb-1">
              {t('review.attachment_label')} (Opsional, PDF/DOCX maks 10 MB)
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx"
              onChange={handleFileChange}
              className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-navy file:text-white hover:file:bg-navy/90 cursor-pointer"
            />
          </div>

          {error && <p className="text-xs text-red-600 font-medium">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              className="!py-1.5 !px-4 !text-xs"
              onClick={() => setShowForm(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              variant="gold"
              disabled={submitting}
              className="!py-1.5 !px-4 !text-xs font-semibold"
            >
              {submitting ? <><Spinner size="sm" />{t('common.saving')}</> : t('review.submit_btn')}
            </Button>
          </div>
        </form>
      )}

      {/* Review List */}
      {!reviews || reviews.length === 0 ? (
        <div className="text-center py-8 bg-slate-50/50 rounded-xl border border-dashed border-slate-200/80">
          <FileText className="w-8 h-8 text-teal-dark mx-auto mb-2" aria-hidden="true" />
          <p className="text-slate-600 text-xs font-medium">{t('review.no_reviews')}</p>
          {canSubmitReview && (
            <p className="text-slate-600 text-[11px] mt-1">
              Klik tombol &ldquo;Beri Review Naskah&rdquo; di atas untuk mengirimkan evaluasi.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="bg-cream/40 rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-3 hover:border-teal/40 transition-colors"
            >
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200/80 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-navy text-white flex items-center justify-center font-bold text-xs shrink-0">
                    {rev.reviewer_name?.slice(0, 1) || 'K'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-navy">{rev.reviewer_name}</span>
                      <span className="text-[10px] font-semibold bg-teal-light text-teal-dark px-2 py-0.5 rounded">
                        {rev.reviewer_role === 'consultant' ? 'Pembimbing' : rev.reviewer_role}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      {formatDate(rev.created_at)}
                      {rev.manuscript_version && (
                        <span> · Meninjau Versi {rev.manuscript_version} ({rev.manuscript_name})</span>
                      )}
                    </p>
                  </div>
                </div>

                <VerdictBadge verdict={rev.verdict} />
              </div>

              {/* Review Content */}
              <div className="space-y-3 text-xs sm:text-sm">
                <div>
                  <h4 className="text-xs font-bold text-navy uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <Pin className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
                    <span>{t('review.summary_label')}</span>
                  </h4>
                  <p className="text-slate-700 whitespace-pre-wrap leading-relaxed bg-white/70 rounded-xl p-3 border border-slate-200/80">
                    {rev.summary}
                  </p>
                </div>

                {rev.improvement_points && (
                  <div>
                    <h4 className="text-xs font-bold text-navy uppercase tracking-wider mb-1 flex items-center gap-1.5">
                      <Wrench className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
                      <span>{t('review.points_label')}</span>
                    </h4>
                    <p className="text-slate-700 whitespace-pre-wrap leading-relaxed bg-white/70 rounded-xl p-3 border border-slate-200/80">
                      {rev.improvement_points}
                    </p>
                  </div>
                )}

                {rev.journal_recommendations && (
                  <div>
                    <h4 className="text-xs font-bold text-navy uppercase tracking-wider mb-1 flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
                      <span>{t('review.journal_rec_label')}</span>
                    </h4>
                    <p className="text-slate-700 whitespace-pre-wrap leading-relaxed bg-white/70 rounded-xl p-3 border border-slate-200/80">
                      {rev.journal_recommendations}
                    </p>
                  </div>
                )}

                {rev.attachment_path && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => downloadAttachment(rev.id, rev.attachment_name)}
                      disabled={downloadingAtt === rev.id}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200/80 text-navy hover:text-teal-dark hover:border-teal text-xs font-semibold shadow-xs transition-all"
                    >
                      {downloadingAtt === rev.id ? (
                        <Spinner size="sm" />
                      ) : (
                        <>
                          <Paperclip className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
                          <span>{t('messages.download_attachment')}</span>
                          <span className="text-slate-600 font-normal">({rev.attachment_name || 'File Catatan'})</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
