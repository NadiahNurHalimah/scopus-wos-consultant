import { useTranslation } from 'react-i18next';
import { Activity } from 'lucide-react';

function formatRelativeTime(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  const now = new Date();
  const diffMinutes = Math.floor((now - d) / (1000 * 60));

  if (diffMinutes < 1) return 'Baru saja';
  if (diffMinutes < 60) return `${diffMinutes}m lalu`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}j lalu`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}h lalu`;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

export default function ConsultantActivityPanel({ activities = [] }) {
  const { t } = useTranslation();

  return (
    <div className="card !p-4 bg-white border border-slate-200/80 shadow-sm">
      <div className="flex items-center justify-between mb-3.5 pb-2 border-b border-slate-200/80">
        <h3 className="font-heading font-bold text-sm text-navy flex items-center gap-2">
          <Activity className="w-4 h-4 text-teal-dark shrink-0" aria-hidden="true" />
          <span>{t('consultant.recent_activities')}</span>
        </h3>
        <span className="text-[10px] text-slate-600 font-semibold uppercase tracking-wider">
          Terbaru
        </span>
      </div>

      {activities.length === 0 ? (
        <p className="text-xs text-slate-600 italic py-4 text-center">
          {t('consultant.no_activities')}
        </p>
      ) : (
        <ul className="space-y-3">
          {activities.slice(0, 5).map((act, idx) => (
            <li key={act.id || idx} className="flex items-start gap-2.5 text-xs">
              <span className="w-2 h-2 rounded-full bg-teal shrink-0 mt-1.5" />
              <div className="min-w-0 flex-1">
                <p className="text-slate-700 font-medium leading-snug">
                  {act.text}
                </p>
                {act.subtext && (
                  <p className="text-[11px] text-slate-600 truncate mt-0.5">
                    {act.subtext}
                  </p>
                )}
              </div>
              <span className="text-[10px] text-slate-600 shrink-0 whitespace-nowrap">
                {formatRelativeTime(act.timestamp)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
