import { useTranslation } from 'react-i18next';
import { Check, X } from 'lucide-react';

function formatDateTime(d) {
  if (!d) return null;
  const date = new Date(d);
  if (isNaN(date.getTime())) return null;
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function StatusTracker({ currentStatus, statusLogs = [] }) {
  const { t } = useTranslation();

  // Alur 5 tahap standar Scientia Advantage sesuai bisnis proses
  const mainFlow = [
    { key: 'submitted', label: t('status.submitted') },
    { key: 'in_review', label: t('status.in_review') },
    { key: 'awaiting_payment', label: t('status.awaiting_payment') },
    { key: 'in_progress', label: t('status.in_progress') },
    { key: 'completed', label: t('status.completed') },
  ];

  const isCancelled = currentStatus === 'cancelled';

  // Cari log saat status berubah menjadi cancelled (untuk mengetahui tahap pembatalan)
  const cancelLog = isCancelled
    ? statusLogs.find((l) => l.new_status === 'cancelled')
    : null;
  const cancelledAtStatus = cancelLog?.old_status || 'submitted';

  // Petakan timestamp per status dari riwayat status_logs
  const timestamps = {};
  statusLogs.forEach((l) => {
    if (l.new_status && !timestamps[l.new_status]) {
      timestamps[l.new_status] = l.created_at;
    }
  });

  const currentIdx = mainFlow.findIndex((s) => s.key === currentStatus);
  const cancelAtIdx = mainFlow.findIndex((s) => s.key === cancelledAtStatus);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6 shadow-sm overflow-x-auto">
      <div className="flex items-start sm:items-center justify-between min-w-[620px] gap-2">
        {mainFlow.map((step, i) => {
          let isPassed = false;
          let isCurrent = false;
          let isCancelledHere = false;

          if (isCancelled) {
            if (i < cancelAtIdx) {
              isPassed = true;
            } else if (i === cancelAtIdx) {
              isCancelledHere = true;
            }
          } else {
            if (i < currentIdx) {
              isPassed = true;
            } else if (i === currentIdx) {
              isCurrent = true;
            }
          }

          const stepDate = timestamps[step.key];
          const isLast = i === mainFlow.length - 1;

          return (
            <div key={step.key} className="flex-1 flex items-center gap-2 group">
              <div className="flex flex-col items-center flex-1 text-center">
                {/* Lingkaran Step */}
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all shadow-sm ${
                    isCancelledHere
                      ? 'bg-rose-100 text-rose-700 border-2 border-rose-500 ring-2 ring-rose-200'
                      : isCurrent
                      ? 'bg-navy text-white border-2 border-navy ring-4 ring-navy/10'
                      : isPassed
                      ? 'bg-teal text-white border-2 border-teal'
                      : 'bg-slate-100 text-slate-600 border border-slate-200/80'
                  }`}
                >
                  {isCancelledHere ? (
                    <X className="w-4 h-4" aria-hidden="true" />
                  ) : isPassed ? (
                    <Check className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    i + 1
                  )}
                </div>

                {/* Label Step */}
                <span
                  className={`text-xs mt-2 font-semibold leading-tight max-w-[110px] ${
                    isCancelledHere
                      ? 'text-rose-700 font-bold'
                      : isCurrent
                      ? 'text-navy font-extrabold'
                      : isPassed
                      ? 'text-teal-dark font-semibold'
                      : 'text-slate-600'
                  }`}
                >
                  {step.label}
                </span>

                {/* Tanggal & Waktu dari status_logs */}
                {isCancelledHere ? (
                  <span className="text-[10px] text-rose-600 mt-1 font-medium bg-rose-50 px-1.5 py-0.5 rounded">
                    Dibatalkan {formatDateTime(cancelLog?.created_at)}
                  </span>
                ) : isPassed || isCurrent ? (
                  stepDate && (
                    <span className="text-[10px] text-slate-600 mt-1">
                      {formatDateTime(stepDate)}
                    </span>
                  )
                ) : null}
              </div>

              {/* Garis Penghubung antar Step */}
              {!isLast && (
                <div
                  className={`h-0.5 flex-1 transition-colors ${
                    isCancelled
                      ? i < cancelAtIdx
                        ? 'bg-teal'
                        : i === cancelAtIdx
                        ? 'bg-rose-300 border-t border-dashed border-rose-400'
                        : 'bg-slate-200'
                      : i < currentIdx
                      ? 'bg-teal'
                      : 'bg-slate-200'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
