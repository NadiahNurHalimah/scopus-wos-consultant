import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Calendar,
  Check,
  Clock,
  Eye,
  FilePenLine,
  FlaskConical,
  MapPin,
  MessageSquare,
  User,
  Video,
  X,
} from 'lucide-react';
import { StatusBadge } from '../ui';

function formatDate(d) {
  if (!d) return '-';
  return new Date(d).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Menghitung sisa hari ke deadline dan mengembalikan status urgensi
 * @param {string|Date|null} deadlineStr
 * @param {string|Date|null} estimatedStr
 */
function getDeadlineInfo(deadlineStr, estimatedStr) {
  const target = deadlineStr || estimatedStr;
  if (!target) return null;
  const deadline = new Date(target);
  if (isNaN(deadline.getTime())) return null;

  const now = new Date();
  // Hilangkan jam/menit untuk akurasi perhitungan hari
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const due = new Date(deadline.getFullYear(), deadline.getMonth(), deadline.getDate());
  const diffDays = Math.ceil((due - today) / (1000 * 60 * 60 * 24));

  let urgency = 'normal';
  if (diffDays <= 3 && diffDays >= 0) urgency = 'urgent'; // merah
  else if (diffDays <= 7 && diffDays > 3) urgency = 'warning'; // oranye
  else if (diffDays < 0) urgency = 'overdue'; // merah tua

  return {
    formatted: formatDate(target),
    daysRemaining: diffDays,
    urgency,
    isEstimated: !deadlineStr && Boolean(estimatedStr),
  };
}

export default function ConsultantConsultationCard({
  c,
  onAccept,
  onReject,
}) {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.slice(0, 2) || 'id';

  const serviceName =
    lang === 'en'
      ? c.service_name_en || c.service_name_id || '-'
      : c.service_name_id || c.service_name_en || '-';

  // Periksa data deadline (dari kolom database atau estimasi SLA)
  const deadlineInfo = getDeadlineInfo(c.deadline, c.estimated_deadline);

  // Estimasi / Hitung Progress: jika c.manuscript_version tersedia, atau berdasarkan siklus status
  const progressPercent =
    c.status === 'completed'
      ? 100
      : c.status === 'revision'
        ? 75
        : c.status === 'in_progress'
          ? 50
          : c.status === 'in_review'
            ? 25
            : 10;

  const progressLabel =
    c.revision_current && c.revision_total
      ? t('consultant.progress_revision', {
        current: c.revision_current,
        total: c.revision_total,
      })
      : `${progressPercent}%`;

  const unreadCount = Number(c.unread_count || 0);

  function handleCardClick() {
    navigate(`/dashboard/konsultasi/${c.id}`);
  }

  function handleActionClick(e, actionFn) {
    e.stopPropagation();
    actionFn();
  }

  return (
    <div
      onClick={handleCardClick}
      className="card !p-4 sm:!p-5 bg-white border border-slate-200/80 hover:border-teal shadow-sm hover:shadow-md transition-all cursor-pointer relative group"
    >
      {/* Indikator Pesan Belum Dibaca (Pojok Kanan Atas) */}
      {unreadCount > 0 && (
        <div className="absolute -top-2 -right-2 z-10">
          <span className="inline-flex h-5 items-center justify-center gap-1 rounded-full bg-rose-600 px-2 text-[10px] font-extrabold text-white shadow-md animate-pulse">
            <MessageSquare className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>{unreadCount}</span>
          </span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="text-xs font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
              {c.code}
            </span>
            <span className="text-xs text-teal-dark font-semibold truncate max-w-[200px]">
              {serviceName}
            </span>
            <StatusBadge status={c.status} label={t(`status.${c.status}`)} />
          </div>

          <h3 className="font-heading font-bold text-base sm:text-lg text-navy group-hover:text-teal-dark transition-colors line-clamp-2">
            {c.manuscript_title}
          </h3>
        </div>

        {/* Target Jurnal & Indeks Badge */}
        {(c.target_index || c.target_quartile) && (
          <div className="flex sm:flex-col items-center sm:items-end gap-1 shrink-0">
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-teal-light text-teal-dark border border-teal/25">
              {c.target_index || 'Scopus'}
              {c.target_quartile ? ` ${c.target_quartile}` : ''}
            </span>
          </div>
        )}
      </div>

      {/* Info Meta: Klien, Bidang, Tanggal Masuk */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 mb-3 pt-2 border-t border-slate-200/80">
        <span className="inline-flex items-center gap-1.5">
          <User className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
          <span className="font-medium text-slate-700">{c.client_name || '-'}</span>
        </span>
        {c.field && (
          <span className="inline-flex items-center gap-1.5">
            <FlaskConical className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
            <span className="truncate max-w-[180px]">{c.field}</span>
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
          <span>{formatDate(c.created_at)}</span>
        </span>
        {c.consultation_mode && c.consultation_mode !== 'async' && (
          <span className="inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded bg-teal-light text-teal-dark border border-teal/25">
            {c.consultation_mode === 'zoom' ? (
              <Video className="w-3 h-3 shrink-0" aria-hidden="true" />
            ) : (
              <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
            )}
            <span>
              {c.consultation_mode === 'zoom' ? 'Zoom' : 'Offline'}
              {c.scheduled_at || c.requested_session_at
                ? ` · ${formatDate(c.scheduled_at || c.requested_session_at)}`
                : ''}
            </span>
          </span>
        )}
      </div>

      {/* Baris Deadline & Progress Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3.5 bg-slate-50/70 p-2.5 rounded-lg border border-slate-200/80">
        {/* Deadline Indicator */}
        <div className="flex flex-wrap items-center gap-2 text-xs min-w-0">
          <span className="text-slate-600 font-semibold uppercase text-[10px] shrink-0">
            {t('consultant.deadline_label')}:
          </span>
          {deadlineInfo ? (
            <span
              className={`inline-flex flex-wrap items-center gap-1 max-w-full px-2 py-0.5 rounded-md font-semibold text-xs border ${deadlineInfo.urgency === 'urgent' || deadlineInfo.urgency === 'overdue'
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : deadlineInfo.urgency === 'warning'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-white text-slate-700 border-slate-200/80'
                }`}
            >
              <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{deadlineInfo.formatted}</span>
              {deadlineInfo.isEstimated && (
                <span className="text-[10px] text-slate-600 font-normal ml-0.5">
                  (SLA)
                </span>
              )}
              {deadlineInfo.urgency === 'urgent' && (
                <span className="text-[10px] bg-rose-200 text-rose-800 px-1 rounded ml-0.5 font-bold">
                  ≤ 3 Hari
                </span>
              )}
            </span>
          ) : (
            <span className="text-slate-600 italic text-xs">
              - <span className="text-[10px] text-slate-600">({t('consultant.deadline_none')})</span>
            </span>
          )}
        </div>

        {/* Progress Tracker Singkat */}
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-600 font-semibold uppercase text-[10px] shrink-0">
            {t('consultant.progress_label')}:
          </span>
          <div className="flex-1 min-w-[80px] bg-slate-200 h-1.5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${progressPercent === 100
                ? 'bg-emerald-600'
                : progressPercent >= 50
                  ? 'bg-teal'
                  : 'bg-navy'
                }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="text-[11px] font-bold text-slate-700 shrink-0">
            {progressLabel}
          </span>
        </div>
      </div>

      {/* Tombol Aksi Sesuai Status */}
      <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-200/80">
        {/* Status: Diajukan (submitted) -> Terima & Tolak */}
        {c.status === 'submitted' && (
          <>
            <button
              type="button"
              onClick={(e) => handleActionClick(e, () => onReject(c))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors"
            >
              <X className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t('consultant.btn_reject')}</span>
            </button>
            <button
              type="button"
              onClick={(e) => handleActionClick(e, () => onAccept(c))}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg text-xs font-bold text-white bg-navy hover:bg-navy-mid transition-colors shadow-sm"
            >
              <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t('consultant.btn_accept')}</span>
            </button>
          </>
        )}

        {/* Status: Ditinjau / Berjalan / Revisi -> Buka Chat & Review */}
        {['in_review', 'in_progress', 'revision'].includes(c.status) && (
          <>
            <button
              type="button"
              onClick={(e) =>
                handleActionClick(e, () =>
                  navigate(`/dashboard/konsultasi/${c.id}?tab=chat`)
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-navy bg-slate-100 hover:bg-slate-200 transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
              <span>{t('consultant.btn_chat')}</span>
            </button>
            <button
              type="button"
              onClick={(e) =>
                handleActionClick(e, () =>
                  navigate(`/dashboard/konsultasi/${c.id}?tab=manuscript`)
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold text-teal-dark bg-teal-light hover:bg-teal/20 border border-teal/30 transition-colors"
            >
              <FilePenLine className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t('consultant.btn_review')}</span>
            </button>
          </>
        )}

        {/* Status: Selesai -> Lihat Detail */}
        {c.status === 'completed' && (
          <button
            type="button"
            onClick={(e) => handleActionClick(e, handleCardClick)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
          >
            <Eye className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
            <span>{t('consultant.btn_detail')}</span>
          </button>
        )}

        {/* Status: Dibatalkan -> Lihat Detail */}
        {c.status === 'cancelled' && (
          <button
            type="button"
            onClick={(e) => handleActionClick(e, handleCardClick)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-navy hover:underline"
          >
            {t('consultant.btn_detail')}
          </button>
        )}
      </div>
    </div>
  );
}
