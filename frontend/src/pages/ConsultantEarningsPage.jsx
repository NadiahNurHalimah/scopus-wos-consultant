import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  Info,
  RefreshCw,
  Star,
  Wallet,
} from 'lucide-react';
import { consultant as consultantApi, ApiError } from '../lib/api';
import { EmptyState, ErrorBox } from '../components/ui';
import { ConsultationListSkeleton, DashboardSummarySkeleton } from '../components/Skeletons';
import CountUp from '../components/CountUp';
import { formatIdr } from '../lib/formatters';

function formatMonthLabel(monthKey, lang = 'id') {
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return monthKey || '-';
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, m - 1, 1);
  return dt.toLocaleDateString(lang === 'en' ? 'en-US' : 'id-ID', {
    month: 'long',
    year: 'numeric',
  });
}

function formatDate(d, lang = 'id') {
  if (!d) return '-';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '-';
  return dt.toLocaleDateString(lang === 'en' ? 'en-US' : 'id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function ConsultantEarningsPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.slice(0, 2) || 'id';

  const [summary, setSummary] = useState({
    completed_count: 0,
    active_count: 0,
    total_service_value: 0,
    avg_rating: null,
    total_ratings: 0,
  });
  const [monthly, setMonthly] = useState([]);
  const [recentCompleted, setRecentCompleted] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadEarnings = useCallback(() => {
    setLoading(true);
    setError('');
    consultantApi
      .earnings()
      .then((res) => {
        const d = res.data || {};
        if (d.summary) setSummary(d.summary);
        setMonthly(d.monthly || []);
        setRecentCompleted(d.recent_completed || []);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : t('common.error')))
      .finally(() => setLoading(false));
  }, [t]);

  useEffect(() => {
    loadEarnings();
  }, [loadEarnings]);

  return (
    <div className="min-h-screen bg-cream pt-20 pb-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-heading font-bold text-2xl sm:text-3xl text-navy flex items-center gap-2.5">
              <Wallet className="w-7 h-7 text-teal-dark shrink-0" aria-hidden="true" />
              <span>{t('consultant_earnings.title')}</span>
            </h1>
            <p className="text-slate-600 text-sm mt-1">{t('consultant_earnings.subtitle')}</p>
          </div>

          <button
            type="button"
            onClick={loadEarnings}
            className="btn-secondary !py-2 !px-3.5 !text-xs !min-h-[38px]"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('messages.refresh')}</span>
          </button>
        </div>

        {/* Catatan Transparansi Nilai Layanan */}
        <div className="flex items-start gap-2.5 rounded-xl bg-teal-light/60 border border-teal/30 p-4 text-xs sm:text-sm text-navy">
          <Info className="w-4 h-4 text-teal-dark shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">{t('consultant_earnings.note')}</p>
        </div>

        {error && <ErrorBox message={error} onRetry={loadEarnings} />}

        {/* 4 Kartu Ringkasan */}
        {loading ? (
          <DashboardSummarySkeleton />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="card !p-4 border-l-4 border-l-emerald-600 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-slate-600 text-[11px] uppercase tracking-wide font-semibold truncate">
                  {t('consultant_earnings.card_completed')}
                </p>
                <p className="font-heading font-extrabold text-2xl text-navy mt-0.5">
                  <CountUp value={summary.completed_count} />
                </p>
              </div>
            </div>

            <div className="card !p-4 border-l-4 border-l-teal flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-teal-light text-teal-dark flex items-center justify-center shrink-0">
                <Briefcase className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-slate-600 text-[11px] uppercase tracking-wide font-semibold truncate">
                  {t('consultant_earnings.card_active')}
                </p>
                <p className="font-heading font-extrabold text-2xl text-navy mt-0.5">
                  <CountUp value={summary.active_count} />
                </p>
              </div>
            </div>

            <div className="card !p-4 border-l-4 border-l-amber-500 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                <Star className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-slate-600 text-[11px] uppercase tracking-wide font-semibold truncate">
                  {t('consultant_earnings.card_rating')}
                </p>
                {summary.avg_rating !== null ? (
                  <p className="font-heading font-extrabold text-2xl text-navy mt-0.5">
                    {Number(summary.avg_rating).toFixed(1)}
                    <span className="text-xs font-semibold text-slate-600 ml-1">/5</span>
                  </p>
                ) : (
                  <p className="text-sm font-semibold text-slate-600 mt-1">
                    {t('consultant_earnings.no_rating')}
                  </p>
                )}
                {summary.total_ratings > 0 && (
                  <p className="text-[11px] text-slate-600">
                    {t('consultant_earnings.card_rating_count', { count: summary.total_ratings })}
                  </p>
                )}
              </div>
            </div>

            <div className="card !p-4 border-l-4 border-l-navy flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-navy/10 text-navy flex items-center justify-center shrink-0">
                <Award className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-slate-600 text-[11px] uppercase tracking-wide font-semibold truncate">
                  {t('consultant_earnings.card_value')}
                </p>
                <p className="font-heading font-extrabold text-lg text-teal-dark mt-0.5 truncate">
                  {t('common.idr')} {formatIdr(summary.total_service_value)}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tabel Rincian per Bulan */}
        <div className="card space-y-4">
          <h2 className="font-heading font-bold text-navy text-base sm:text-lg">
            {t('consultant_earnings.monthly_title')}
          </h2>

          {loading ? (
            <ConsultationListSkeleton count={2} />
          ) : monthly.length === 0 ? (
            <p className="text-sm text-slate-600 py-4 text-center">
              {t('consultant_earnings.empty_monthly')}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                    <th className="py-2.5 pr-4 font-bold">{t('consultant_earnings.col_month')}</th>
                    <th className="py-2.5 px-4 font-bold text-right">{t('consultant_earnings.col_completed')}</th>
                    <th className="py-2.5 px-4 font-bold text-right">{t('consultant_earnings.col_value')}</th>
                    <th className="py-2.5 pl-4 font-bold text-right">{t('consultant_earnings.col_rating')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {monthly.map((row) => (
                    <tr key={row.month} className="hover:bg-cream/60">
                      <td className="py-3 pr-4 font-semibold text-navy">
                        {formatMonthLabel(row.month, lang)}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-navy tabular-nums">
                        {row.completed_count}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-teal-dark tabular-nums">
                        {t('common.idr')} {formatIdr(row.service_value)}
                      </td>
                      <td className="py-3 pl-4 text-right">
                        {row.avg_rating !== null ? (
                          <span className="inline-flex items-center gap-1 font-bold text-navy">
                            <Star className="w-3.5 h-3.5 text-amber-500 fill-current" aria-hidden="true" />
                            <span>{Number(row.avg_rating).toFixed(1)}</span>
                          </span>
                        ) : (
                          <span className="text-slate-500">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Daftar Bimbingan Selesai Terbaru */}
        <div className="space-y-3">
          <h2 className="font-heading font-bold text-navy text-base sm:text-lg">
            {t('consultant_earnings.recent_title')}
          </h2>

          {loading ? (
            <ConsultationListSkeleton count={3} />
          ) : recentCompleted.length === 0 ? (
            <EmptyState
              icon={<Award className="w-7 h-7" aria-hidden="true" />}
              title={t('consultant_earnings.empty')}
            />
          ) : (
            <div className="space-y-3">
              {recentCompleted.map((item) => {
                const svcName = lang === 'en' ? item.service_name_en : item.service_name_id;
                return (
                  <div key={item.id} className="card space-y-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-teal-dark">{item.code}</span>
                          <span className="text-slate-600">· {svcName}</span>
                          <span className="text-slate-500">· {formatDate(item.completed_at, lang)}</span>
                        </div>
                        <h3 className="font-heading font-bold text-navy text-sm sm:text-base mt-1">
                          {item.manuscript_title}
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">{item.client_name}</p>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="font-heading font-extrabold text-teal-dark text-sm sm:text-base">
                          {t('common.idr')} {formatIdr(item.service_price)}
                        </p>
                        {item.rating !== null ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-navy mt-1">
                            <Star className="w-3.5 h-3.5 text-amber-500 fill-current" aria-hidden="true" />
                            <span>{item.rating}/5</span>
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-500">
                            {t('consultant_earnings.no_rating')}
                          </span>
                        )}
                      </div>
                    </div>

                    {item.rating_comment && (
                      <p className="text-xs text-slate-700 bg-cream p-2.5 rounded-lg border border-cream-dark italic">
                        &ldquo;{item.rating_comment}&rdquo;
                      </p>
                    )}

                    <div className="flex justify-end pt-1">
                      <Link
                        to={`/dashboard/konsultasi/${item.id}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-teal-dark hover:text-navy"
                      >
                        <span>{t('consultant.btn_detail')}</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

