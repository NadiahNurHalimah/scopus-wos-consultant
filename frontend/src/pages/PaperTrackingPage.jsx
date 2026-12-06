import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  FileSearch,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react';
import { publicApi } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { TrackingResultSkeleton } from '../components/Skeletons';

const STAGES = [
  { key: 'submitted',        labelKey: 'tracking.stage_submitted' },
  { key: 'in_review',        labelKey: 'tracking.stage_in_review' },
  { key: 'awaiting_payment', labelKey: 'tracking.stage_awaiting_payment' },
  { key: 'in_progress',      labelKey: 'tracking.stage_in_progress' },
  { key: 'completed',        labelKey: 'tracking.stage_completed' },
];

function getStageIndex(status) {
  if (status === 'revision') return 3;
  const idx = STAGES.findIndex((s) => s.key === status);
  return idx === -1 ? 0 : idx;
}

function StatusPill({ status, label }) {
  const styles = {
    submitted:        'bg-slate-100 text-slate-700 border-slate-200',
    in_review:        'bg-sky-50 text-sky-800 border-sky-200',
    awaiting_payment: 'bg-amber-50 text-amber-800 border-amber-200',
    in_progress:      'bg-teal-light text-teal-dark border-teal/30',
    revision:         'bg-indigo-50 text-indigo-800 border-indigo-200',
    completed:        'bg-emerald-50 text-emerald-800 border-emerald-200',
    cancelled:        'bg-red-50 text-red-700 border-red-200',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
        styles[status] || styles.submitted
      }`}
    >
      {status === 'completed' ? (
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
      ) : status === 'cancelled' ? (
        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
      ) : (
        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
      )}
      <span>{label}</span>
    </span>
  );
}

export default function PaperTrackingPage() {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const lang = i18n.language?.slice(0, 2) || 'id';
  const initialCode = (searchParams.get('code') || '').trim().toUpperCase();

  const [codeInput, setCodeInput] = useState(initialCode);
  const [loading, setLoading]     = useState(false);
  const [result, setResult]       = useState(null);
  const [errorState, setErrorState] = useState(null); // { status, message }

  const fetchTracking = useCallback(
    async (rawCode) => {
      const cleaned = String(rawCode || '').trim().toUpperCase();
      if (!cleaned) {
        toast.error(t('tracking.code_required'));
        return;
      }

      setLoading(true);
      setErrorState(null);
      try {
        const res = await publicApi.tracking.get(cleaned);
        setResult(res.data || null);
      } catch (err) {
        setResult(null);
        setErrorState({
          status: err.status || 500,
          message: err.message || t('common.error'),
        });
      } finally {
        setLoading(false);
      }
    },
    [t, toast]
  );

  useEffect(() => {
    if (initialCode) {
      setCodeInput(initialCode);
      fetchTracking(initialCode);
    }
  }, [initialCode, fetchTracking]);

  function handleSubmit(e) {
    e.preventDefault();
    const cleaned = codeInput.trim().toUpperCase();
    if (!cleaned) {
      toast.error(t('tracking.code_required'));
      return;
    }
    setCodeInput(cleaned);
    setSearchParams({ code: cleaned });
    fetchTracking(cleaned);
  }

  function formatDateTime(value) {
    if (!value) return '-';
    try {
      return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(value));
    } catch {
      return value;
    }
  }

  const activeStageIdx = result ? getStageIndex(result.status) : 0;
  const isCancelled = result?.status === 'cancelled';

  return (
    <div className="min-h-screen bg-cream">
      {/* Header Navy */}
      <section className="bg-gradient-to-br from-navy via-navy-mid to-navy text-white pt-28 pb-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 text-teal-light text-xs font-semibold px-3.5 py-1.5 rounded-full mb-4">
            <FileSearch className="w-3.5 h-3.5 text-teal" aria-hidden="true" />
            <span>{t('tracking.badge')}</span>
          </div>
          <h1 className="font-heading font-extrabold text-3xl sm:text-4xl tracking-tight">
            {t('tracking.title')}
          </h1>
          <p className="text-slate-200 text-sm sm:text-base mt-3 max-w-2xl mx-auto leading-relaxed">
            {t('tracking.subtitle')}
          </p>

          {/* Form pencarian ID Paper */}
          <form
            onSubmit={handleSubmit}
            className="mt-8 bg-white rounded-2xl p-3 sm:p-4 shadow-xl shadow-navy/25 max-w-2xl mx-auto"
          >
            <label htmlFor="paper-tracking-code" className="sr-only">
              {t('tracking.input_label')}
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="paper-tracking-code"
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder={t('tracking.input_placeholder')}
                  maxLength={25}
                  autoComplete="off"
                  className="input !pl-10 !font-mono uppercase tracking-wider font-semibold"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="btn-gold whitespace-nowrap shrink-0"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
                <span>{loading ? t('tracking.searching') : t('tracking.search_btn')}</span>
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Hasil Pelacakan */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 -mt-6 pb-20 space-y-6">
        {loading && <TrackingResultSkeleton />}

        {!loading && errorState && (
          <div className="card border-red-200 bg-white text-center py-10 px-6">
            <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-700 mx-auto flex items-center justify-center mb-4">
              <AlertCircle className="w-7 h-7" aria-hidden="true" />
            </div>
            <h2 className="font-heading font-bold text-lg text-navy">
              {errorState.status === 404 ? t('tracking.not_found_title') : t('common.error')}
            </h2>
            <p className="text-slate-600 text-sm mt-2 max-w-md mx-auto leading-relaxed">
              {errorState.status === 404 ? t('tracking.not_found_desc') : errorState.message}
            </p>
            <div className="mt-6">
              <Link to="/diagnosa" className="btn-primary">
                <span>{t('tracking.need_help_cta')}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}

        {!loading && !errorState && !result && (
          <div className="card text-center py-12 px-6">
            <div className="w-14 h-14 rounded-2xl bg-teal-light text-teal-dark mx-auto flex items-center justify-center mb-4">
              <FileSearch className="w-7 h-7" aria-hidden="true" />
            </div>
            <h2 className="font-heading font-bold text-lg text-navy">
              {t('tracking.empty_state_title')}
            </h2>
            <p className="text-slate-600 text-sm mt-2 max-w-lg mx-auto leading-relaxed">
              {t('tracking.empty_state_desc')}
            </p>
            <div className="mt-6 inline-flex items-center gap-2 text-xs text-teal-dark bg-teal-light/70 border border-teal/25 px-4 py-2 rounded-full font-medium">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('tracking.privacy_badge')}</span>
            </div>
          </div>
        )}

        {!loading && result && (
          <>
            {/* Kartu Status & Progress Bar */}
            <div className="card space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold px-3 py-1 rounded-full bg-navy text-white tracking-wider">
                      {result.tracking_code}
                    </span>
                    {result.is_title_masked && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-teal-light text-teal-dark border border-teal/25">
                        <Lock className="w-3 h-3" aria-hidden="true" />
                        <span>{t('tracking.privacy_badge')}</span>
                      </span>
                    )}
                  </div>
                  <h2 className="font-heading font-bold text-xl sm:text-2xl text-navy leading-snug break-words">
                    {result.title_display}
                  </h2>
                </div>
                <StatusPill
                  status={result.status}
                  label={t(`status.${result.status}`, { defaultValue: result.status })}
                />
              </div>

              {/* Metadata Publik (tanpa PII / harga) */}
              <div className="grid sm:grid-cols-3 gap-4 p-4 rounded-xl bg-cream border border-cream-dark">
                <div className="flex items-start gap-2.5">
                  <BookOpen className="w-4 h-4 text-teal-dark mt-0.5 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      {t('tracking.service_label')}
                    </p>
                    <p className="text-sm font-semibold text-navy mt-0.5">
                      {lang === 'en' ? result.service_name_en : result.service_name_id}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Target className="w-4 h-4 text-teal-dark mt-0.5 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      {t('tracking.target_index_label')}
                    </p>
                    <p className="text-sm font-semibold text-navy mt-0.5">
                      {[result.target_index, result.target_quartile].filter(Boolean).join(' ') || '-'}
                    </p>
                    {result.target_journal && (
                      <p className="text-xs text-slate-600 mt-0.5 truncate" title={result.target_journal}>
                        {result.target_journal}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-teal-dark mt-0.5 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      {t('tracking.updated_at')}
                    </p>
                    <p className="text-sm font-semibold text-navy mt-0.5">
                      {formatDateTime(result.updated_at || result.created_at)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              {isCancelled ? (
                <div className="flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
                  <XCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="font-medium">{t('tracking.cancelled_notice')}</p>
                </div>
              ) : (
                <div className="space-y-5">
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold mb-2">
                      <span className="text-navy">{t('tracking.progress_label')}</span>
                      <span className="text-teal-dark font-bold">{result.progress_percent}%</span>
                    </div>
                    <div
                      className="h-3 w-full rounded-full bg-slate-200 overflow-hidden"
                      role="progressbar"
                      aria-valuenow={result.progress_percent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-navy-mid via-teal to-teal-dark transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(0, result.progress_percent))}%` }}
                      />
                    </div>
                  </div>

                  {/* Stepper 5 Tahapan */}
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                      {t('tracking.stage_title')}
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      {STAGES.map((stage, idx) => {
                        const isDone = idx < activeStageIdx || result.status === 'completed';
                        const isCurrent = idx === activeStageIdx && result.status !== 'completed';
                        return (
                          <div
                            key={stage.key}
                            className={`rounded-xl p-3 border text-center transition-colors ${
                              isDone
                                ? 'bg-teal-light/60 border-teal/40 text-navy'
                                : isCurrent
                                ? 'bg-navy text-white border-navy shadow-sm'
                                : 'bg-slate-50 border-slate-200 text-slate-500'
                            }`}
                          >
                            <div
                              className={`w-7 h-7 rounded-full mx-auto flex items-center justify-center text-xs font-bold mb-1.5 ${
                                isDone
                                  ? 'bg-teal text-white'
                                  : isCurrent
                                  ? 'bg-gold text-navy'
                                  : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {isDone ? (
                                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                              ) : (
                                idx + 1
                              )}
                            </div>
                            <p className="text-xs font-semibold leading-tight">{t(stage.labelKey)}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Timeline Catatan Publik */}
            <div className="card space-y-5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h3 className="font-heading font-bold text-base sm:text-lg text-navy flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-teal-dark" aria-hidden="true" />
                  <span>{t('tracking.timeline_title')}</span>
                </h3>
                <span className="text-xs font-semibold text-slate-500">
                  {result.timeline?.length || 0} log
                </span>
              </div>

              {!result.timeline || result.timeline.length === 0 ? (
                <p className="text-sm text-slate-600 py-4 text-center">{t('tracking.timeline_empty')}</p>
              ) : (
                <ol className="relative border-l-2 border-teal/30 ml-3 space-y-5">
                  {result.timeline.map((item, idx) => {
                    const isLatest = idx === result.timeline.length - 1;
                    return (
                      <li key={item.id || idx} className="pl-6 relative">
                        <span
                          className={`w-3.5 h-3.5 rounded-full absolute -left-[8px] top-1.5 ring-4 ring-white ${
                            isLatest ? 'bg-teal' : 'bg-navy-mid/60'
                          }`}
                          aria-hidden="true"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-bold text-navy">
                            {t(`status.${item.new_status}`, { defaultValue: item.new_status })}
                          </span>
                          <time className="text-xs text-slate-500 font-medium">
                            {formatDateTime(item.created_at)}
                          </time>
                        </div>
                        {item.public_note && (
                          <p className="text-sm text-slate-700 mt-1.5 bg-cream rounded-lg px-3.5 py-2.5 border border-cream-dark leading-relaxed">
                            {item.public_note}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            {/* Catatan Privasi */}
            <div className="flex items-start gap-3 rounded-xl bg-teal-light/60 border border-teal/30 p-4 text-xs sm:text-sm text-navy">
              <ShieldCheck className="w-5 h-5 text-teal-dark shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">{t('tracking.privacy_notice')}</p>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

