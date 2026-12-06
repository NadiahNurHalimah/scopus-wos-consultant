import { useTranslation } from 'react-i18next';
import { AlertTriangle, Ban } from 'lucide-react';

function formatFullDate(d) {
  if (!d) return '-';
  const date = new Date(d);
  if (isNaN(date.getTime())) return '-';
  return date.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function CancellationBanner({ consultation, statusLogs = [] }) {
  const { t } = useTranslation();

  if (consultation?.status !== 'cancelled') return null;

  // Temukan log pembatalan
  const cancelLog = statusLogs.find((l) => l.new_status === 'cancelled') || null;
  const reason =
    consultation.rejection_reason ||
    cancelLog?.notes ||
    'Tidak ada alasan spesifik yang dicatat.';

  const actorName = cancelLog?.changer_name || 'Pengguna';
  const actorRole =
    cancelLog?.changer_role === 'client'
      ? 'Klien'
      : cancelLog?.changer_role === 'consultant'
      ? 'Pembimbing'
      : cancelLog?.changer_role === 'admin'
      ? 'Administrator'
      : '';

  const dateStr = formatFullDate(cancelLog?.created_at || consultation.updated_at);

  return (
    <div className="bg-rose-50 border-2 border-rose-200/90 rounded-2xl p-5 mb-6 text-rose-900 shadow-sm animate-fade-in">
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
          <Ban className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading font-bold text-base sm:text-lg text-rose-950">
              {t('consultation.cancelled_banner_title')}
            </h3>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-200 text-rose-900">
              Dibatalkan
            </span>
          </div>

          <p className="text-xs text-rose-800 mt-1">
            {t('consultation.cancelled_by', {
              name: actorName,
              role: actorRole || '-',
              date: dateStr,
            })}
          </p>

          <div className="mt-3.5 bg-white/90 border border-rose-200 rounded-xl p-3.5 shadow-xs">
            <p className="font-bold text-rose-900 text-xs mb-1 uppercase tracking-wider flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('consultation.cancel_reason_label')}</span>
            </p>
            <p className="text-rose-950 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap font-medium">
              &ldquo;{reason}&rdquo;
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
