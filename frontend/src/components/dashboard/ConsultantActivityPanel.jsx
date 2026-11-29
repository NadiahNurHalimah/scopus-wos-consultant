import { useTranslation } from 'react-i18next';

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
    <div className="card !p-4 bg-white border border-gray-100 shadow-sm">
      <div className="flex items-center justify-between mb-3.5 pb-2 border-b border-gray-100">
        <h3 className="font-heading font-bold text-sm text-navy flex items-center gap-2">
          <span>⚡</span>
          <span>{t('consultant.recent_activities')}</span>
        </h3>
        <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">
          Terbaru
        </span>
      </div>

      {activities.length === 0 ? (
        <p className="text-xs text-gray-400 italic py-4 text-center">
          {t('consultant.no_activities')}
        </p>
      ) : (
        <ul className="space-y-3">
          {activities.slice(0, 5).map((act, idx) => (
            <li key={act.id || idx} className="flex items-start gap-2.5 text-xs">
              <span className="w-2 h-2 rounded-full bg-gold shrink-0 mt-1.5" />
              <div className="min-w-0 flex-1">
                <p className="text-gray-800 font-medium leading-snug">
                  {act.text}
                </p>
                {act.subtext && (
                  <p className="text-[11px] text-gray-400 truncate mt-0.5">
                    {act.subtext}
                  </p>
                )}
              </div>
              <span className="text-[10px] text-gray-400 shrink-0 whitespace-nowrap">
                {formatRelativeTime(act.timestamp)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
