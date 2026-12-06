import { useTranslation } from 'react-i18next';
import { History } from 'lucide-react';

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

export default function StatusLogsPanel({ logs = [] }) {
  const { t } = useTranslation();

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm space-y-4">
      <h2 className="font-heading font-bold text-navy text-lg sm:text-xl flex items-center gap-2">
        <History className="w-5 h-5 text-teal-dark shrink-0" aria-hidden="true" />
        <span>{t('consultation.history')}</span>
      </h2>

      {!logs || logs.length === 0 ? (
        <p className="text-slate-600 text-xs italic">{t('consultation.history_empty')}</p>
      ) : (
        <div className="relative pl-6 space-y-5 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
          {logs.map((log) => {
            const roleName =
              log.changer_role === 'consultant'
                ? 'Pembimbing'
                : log.changer_role === 'client'
                ? 'Klien'
                : log.changer_role === 'admin'
                ? 'Admin'
                : log.changer_role;

            const isCancel = log.new_status === 'cancelled';
            const isCompleted = log.new_status === 'completed';

            return (
              <div key={log.id} className="relative text-xs sm:text-sm">
                <div
                  className={`absolute -left-6 top-1 w-3 h-3 rounded-full border-2 border-white shadow-xs ${
                    isCancel
                      ? 'bg-rose-500'
                      : isCompleted
                      ? 'bg-emerald-500'
                      : 'bg-teal'
                  }`}
                />

                <div className="bg-cream/40 rounded-xl p-3 border border-slate-200/80">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="font-bold text-navy text-xs sm:text-sm">
                      {t(`status.${log.new_status}`)}
                    </span>
                    <span className="text-[11px] text-slate-600">{formatDate(log.created_at)}</span>
                  </div>

                  <p className="text-slate-600 text-[11px] mt-0.5">
                    {log.changer_name ? (
                      <>
                        Oleh <span className="font-semibold text-navy">{log.changer_name}</span>{' '}
                        {roleName && (
                          <span className="bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded text-[10px]">
                            {roleName}
                          </span>
                        )}
                        {log.old_status && (
                          <span className="text-slate-600"> (dari {t(`status.${log.old_status}`)})</span>
                        )}
                      </>
                    ) : (
                      t('consultation.initial_status')
                    )}
                  </p>

                  {log.notes && (
                    <div className="mt-2 bg-white/90 border border-slate-200/80 rounded-lg p-2 text-xs text-navy/90 font-medium">
                      <span className="text-slate-600 font-normal">Catatan/Alasan: </span>
                      {log.notes}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
