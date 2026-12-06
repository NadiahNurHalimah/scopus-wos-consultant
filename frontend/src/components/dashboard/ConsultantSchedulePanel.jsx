import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Calendar, Clock } from 'lucide-react';

export default function ConsultantSchedulePanel({ schedules = [] }) {
  const { t } = useTranslation();

  return (
    <div className="card !p-4 bg-white border border-slate-200/80 shadow-sm">
      <div className="flex items-center justify-between mb-3.5 pb-2 border-b border-slate-200/80">
        <h3 className="font-heading font-bold text-sm text-navy flex items-center gap-2">
          <Calendar className="w-4 h-4 text-teal-dark shrink-0" aria-hidden="true" />
          <span>{t('consultant.upcoming_schedules')}</span>
        </h3>
        <Link
          to="/dashboard/jadwal"
          className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-dark hover:text-navy transition-colors"
        >
          <span>{t('nav.schedule')}</span>
          <ArrowRight className="w-3 h-3" aria-hidden="true" />
        </Link>
      </div>

      {schedules && schedules.length > 0 ? (
        <ul className="space-y-2.5">
          {schedules.map((sc, idx) => (
            <li key={sc.id || idx}>
              <Link
                to={`/dashboard/konsultasi/${sc.id}`}
                className="p-2.5 rounded-lg bg-cream/70 hover:bg-teal-light/40 border border-slate-200/80 text-xs flex items-center justify-between gap-2 transition-colors"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-navy truncate">{sc.title}</p>
                  <p className="text-slate-600 text-[11px] truncate">{sc.client_name}</p>
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-teal-dark font-bold shrink-0">
                  <Clock className="w-3 h-3" aria-hidden="true" />
                  <span>{sc.time}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="py-4 text-center">
          <div className="w-10 h-10 mx-auto mb-2 rounded-xl bg-teal-light text-teal-dark flex items-center justify-center">
            <Calendar className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="text-xs text-slate-600 font-medium">
            {t('consultant.no_schedules')}
          </p>
        </div>
      )}
    </div>
  );
}
