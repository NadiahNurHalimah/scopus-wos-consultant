import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  ClipboardList,
  Clock,
  MessageSquare,
  Wallet,
} from 'lucide-react';
import CountUp from '../CountUp';

export default function ConsultantSummaryCards({ metrics, earningsData = null }) {
  const { t } = useTranslation();

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
      {/* 1. Konsultasi Aktif */}
      <div className="card !p-4 bg-white border border-slate-200/80 border-l-4 border-l-teal shadow-sm flex items-center gap-3 hover:shadow-md transition-shadow">
        <div className="w-10 h-10 rounded-xl bg-teal-light text-teal-dark flex items-center justify-center flex-shrink-0">
          <ClipboardList className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="text-slate-600 text-[11px] uppercase font-semibold truncate">
            {t('consultant.card_active')}
          </p>
          <p className="text-navy font-heading font-extrabold text-xl mt-0.5">
            <CountUp value={metrics.activeCount ?? 0} />
          </p>
        </div>
      </div>

      {/* 2. Pesan Baru */}
      <div className="card !p-4 bg-white border border-slate-200/80 border-l-4 border-l-navy-mid shadow-sm flex items-center gap-3 hover:shadow-md transition-shadow">
        <div className="w-10 h-10 rounded-xl bg-navy/10 text-navy flex items-center justify-center flex-shrink-0">
          <MessageSquare className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="text-slate-600 text-[11px] uppercase font-semibold truncate">
            {t('consultant.card_messages')}
          </p>
          <p className="text-navy font-heading font-extrabold text-xl mt-0.5">
            <CountUp value={metrics.unreadCount ?? 0} />
          </p>
        </div>
      </div>

      {/* 3. Perlu Tindakan */}
      <div className="card !p-4 bg-white border border-slate-200/80 border-l-4 border-l-amber-500 shadow-sm flex items-center gap-3 hover:shadow-md transition-shadow">
        <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center flex-shrink-0">
          <AlertTriangle className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="text-slate-600 text-[11px] uppercase font-semibold truncate">
            {t('consultant.card_action_needed')}
          </p>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <p className="text-navy font-heading font-extrabold text-xl">
              <CountUp value={metrics.actionNeededCount ?? 0} />
            </p>
            {metrics.actionNeededCount > 0 && (
              <span className="text-[10px] font-semibold text-amber-900 bg-amber-100 px-1.5 py-0.5 rounded-full">
                Review
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 4. Deadline Terdekat (≤ 7 hari) */}
      <div className="card !p-4 bg-white border border-slate-200/80 border-l-4 border-l-rose-600 shadow-sm flex items-center gap-3 hover:shadow-md transition-shadow">
        <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center flex-shrink-0">
          <Clock className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-slate-600 text-[11px] uppercase font-semibold truncate">
            {t('consultant.card_deadline')}
          </p>
          <div className="flex items-baseline gap-1 mt-0.5">
            <p className="text-navy font-heading font-extrabold text-xl">
              <CountUp value={metrics.urgentDeadlinesCount ?? 0} />
            </p>
            {metrics.nearestDeadlineFormatted ? (
              <span className="text-[11px] text-slate-600 truncate ml-1">
                ({metrics.nearestDeadlineFormatted})
              </span>
            ) : (
              <span className="text-[11px] text-slate-500 italic ml-1">-</span>
            )}
          </div>
        </div>
      </div>

      {earningsData && (
        <div className="card !p-4 bg-white border border-emerald-200 shadow-sm col-span-2 lg:col-span-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Wallet className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-slate-600 text-xs font-semibold uppercase">{t('consultant.card_earnings')}</p>
              <p className="text-teal-dark font-heading font-bold text-lg">{earningsData.formattedAmount}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
