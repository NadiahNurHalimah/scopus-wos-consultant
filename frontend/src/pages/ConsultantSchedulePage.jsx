import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  MessageSquare,
  RefreshCw,
  User,
  Video,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { auth as authApi, consultant as consultantApi, ApiError } from '../lib/api';
import { EmptyState, ErrorBox, StatusBadge } from '../components/ui';
import { ConsultationListSkeleton, DashboardSummarySkeleton } from '../components/Skeletons';
import CountUp from '../components/CountUp';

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

export default function ConsultantSchedulePage() {
  const { t, i18n } = useTranslation();
  const { updateUser } = useAuth();
  const toast = useToast();
  const lang = i18n.language?.slice(0, 2) || 'id';

  const [isAvailable, setIsAvailable] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [summary, setSummary] = useState({ active_count: 0, due_soon_count: 0, overdue_count: 0 });
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSchedule = useCallback(() => {
    setLoading(true);
    setError('');
    consultantApi
      .schedule()
      .then((res) => {
        const d = res.data || {};
        setIsAvailable(Boolean(d.is_available));
        if (d.summary) setSummary(d.summary);
        setItems(d.items || []);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : t('common.error')))
      .finally(() => setLoading(false));
  }, [t]);

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  async function handleToggleAvailability() {
    const nextVal = !isAvailable;
    setToggling(true);
    try {
      const res = await authApi.updateProfile({ is_available: nextVal });
      setIsAvailable(nextVal);
      if (res.user) updateUser(res.user);
      toast.success(t('consultant_schedule.toggle_success'));
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setToggling(false);
    }
  }

  return (
    <div className="min-h-screen bg-cream pt-20 pb-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-heading font-bold text-2xl sm:text-3xl text-navy flex items-center gap-2.5">
              <Calendar className="w-7 h-7 text-teal-dark shrink-0" aria-hidden="true" />
              <span>{t('consultant_schedule.title')}</span>
            </h1>
            <p className="text-slate-600 text-sm mt-1">{t('consultant_schedule.subtitle')}</p>
          </div>

          <button
            type="button"
            onClick={loadSchedule}
            className="btn-secondary !py-2 !px-3.5 !text-xs !min-h-[38px]"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('messages.refresh')}</span>
          </button>
        </div>

        {/* Kartu Status Ketersediaan (tersimpan ke database via PATCH /api/auth/me) */}
        <div className="card flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-l-4 border-l-teal">
          <div className="space-y-1">
            <h2 className="font-heading font-bold text-navy text-base">
              {t('consultant_schedule.availability_title')}
            </h2>
            <p className="text-xs text-slate-600">{t('consultant_schedule.availability_desc')}</p>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border ${
                isAvailable
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-amber-50 text-amber-900 border-amber-200'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {isAvailable ? t('consultant_schedule.available') : t('consultant_schedule.busy')}
              </span>
            </span>

            <button
              type="button"
              role="switch"
              aria-checked={isAvailable}
              disabled={toggling}
              onClick={handleToggleAvailability}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal disabled:opacity-50 ${
                isAvailable ? 'bg-teal' : 'bg-slate-400'
              }`}
              aria-label={t('consultant_schedule.availability_title')}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  isAvailable ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </div>

        {/* 3 Kartu Ringkasan Jadwal */}
        {loading ? (
          <DashboardSummarySkeleton />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="card !p-4 border-l-4 border-l-teal flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-teal-light text-teal-dark flex items-center justify-center shrink-0">
                <Briefcase className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-slate-600 text-[11px] uppercase tracking-wide font-semibold">
                  {t('consultant_schedule.summary_active')}
                </p>
                <p className="font-heading font-extrabold text-2xl text-navy mt-0.5">
                  <CountUp value={summary.active_count} />
                </p>
              </div>
            </div>

            <div className="card !p-4 border-l-4 border-l-amber-500 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-slate-600 text-[11px] uppercase tracking-wide font-semibold">
                  {t('consultant_schedule.summary_due_soon')}
                </p>
                <p className="font-heading font-extrabold text-2xl text-navy mt-0.5">
                  <CountUp value={summary.due_soon_count} />
                </p>
              </div>
            </div>

            <div className="card !p-4 border-l-4 border-l-red-600 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-red-50 text-red-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-slate-600 text-[11px] uppercase tracking-wide font-semibold">
                  {t('consultant_schedule.summary_overdue')}
                </p>
                <p className="font-heading font-extrabold text-2xl text-navy mt-0.5">
                  <CountUp value={summary.overdue_count} />
                </p>
              </div>
            </div>
          </div>
        )}

        {error && <ErrorBox message={error} onRetry={loadSchedule} />}

        {/* Daftar Jadwal Tenggat Terdekat */}
        {loading ? (
          <ConsultationListSkeleton count={4} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Calendar className="w-7 h-7" aria-hidden="true" />}
            title={t('consultant_schedule.empty')}
          />
        ) : (
          <div className="space-y-3">
            {items.map((item) => {
              const days = Number(item.days_remaining);
              const isOverdue = days < 0;
              const isUrgent = !isOverdue && days <= 3;
              const svcName = lang === 'en' ? item.service_name_en : item.service_name_id;

              const deadlineBadgeClass = isOverdue
                ? 'bg-red-50 text-red-800 border-red-200'
                : isUrgent
                ? 'bg-amber-50 text-amber-900 border-amber-200'
                : 'bg-teal-light text-teal-dark border-teal/30';

              const countdownLabel = isOverdue
                ? t('consultant_schedule.overdue_days', { count: Math.abs(days) })
                : days === 0
                ? t('consultant_schedule.due_today')
                : t('consultant_schedule.days_left', { count: days });

              return (
                <div
                  key={item.id}
                  className={`card space-y-3 hover:border-teal transition-colors ${
                    isOverdue ? 'border-l-4 border-l-red-600' : isUrgent ? 'border-l-4 border-l-amber-500' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-teal-dark">{item.code}</span>
                        <span className="text-xs text-slate-600">· {svcName}</span>
                        {item.unread_count > 0 && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-gold-light text-navy border border-gold/60">
                            <MessageSquare className="w-3 h-3" aria-hidden="true" />
                            <span>{item.unread_count}</span>
                          </span>
                        )}
                      </div>
                      <h3 className="font-heading font-bold text-navy text-sm sm:text-base">
                        {item.manuscript_title}
                      </h3>
                      <p className="text-xs text-slate-600 inline-flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
                        <span>
                          {t('consultant_schedule.client')}:{' '}
                          <strong className="text-navy">{item.client_name}</strong>
                        </span>
                        {item.client_institution && <span>({item.client_institution})</span>}
                      </p>
                    </div>
                    <StatusBadge
                      status={item.status}
                      label={t(`status.${item.status}`, { defaultValue: item.status })}
                    />
                  </div>

                  {item.consultation_mode && item.consultation_mode !== 'async' && (
                    <div className="flex flex-wrap items-center gap-2 px-3 py-2 rounded-lg bg-teal-light/45 border border-teal/25 text-xs text-navy">
                      {item.consultation_mode === 'zoom' ? (
                        <Video className="w-4 h-4 text-teal-dark shrink-0" aria-hidden="true" />
                      ) : (
                        <MapPin className="w-4 h-4 text-teal-dark shrink-0" aria-hidden="true" />
                      )}
                      <span className="font-bold">
                        {t(`session.mode_${item.consultation_mode}_short`)}
                      </span>
                      <span className="text-slate-600">
                        ·{' '}
                        {(item.scheduled_at || item.requested_session_at)
                          ? new Date(item.scheduled_at || item.requested_session_at).toLocaleString(
                              lang === 'en' ? 'en-US' : 'id-ID',
                              { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }
                            ) + ' WIB'
                          : t('session.not_confirmed_yet')}
                      </span>
                      <span className="ml-auto font-semibold text-teal-dark">
                        {t(`session.status_${item.session_status || 'requested'}`)}
                      </span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex flex-wrap items-center gap-1.5 max-w-full text-xs font-bold px-3 py-1 rounded-full border ${deadlineBadgeClass}`}
                      >
                        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {t('consultant_schedule.deadline')}: {formatDate(item.effective_deadline, lang)} ({countdownLabel})
                        </span>
                      </span>
                      {item.is_estimated_deadline && (
                        <span className="text-[11px] text-slate-500">
                          ({t('consultant_schedule.estimated_sla')})
                        </span>
                      )}
                    </div>

                    <Link
                      to={`/dashboard/konsultasi/${item.id}`}
                      className="btn-primary !py-1.5 !px-3.5 !text-xs !min-h-[36px]"
                    >
                      <span>{t('consultant_schedule.open_detail')}</span>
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
  );
}

