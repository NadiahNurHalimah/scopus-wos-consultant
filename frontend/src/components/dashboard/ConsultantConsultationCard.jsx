import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { StatusBadge, Button } from '../ui';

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
      className="card !p-4 sm:!p-5 bg-white border border-gray-100 hover:border-gold/50 shadow-sm hover:shadow-md transition-all cursor-pointer relative group"
    >
      {/* Indikator Pesan Belum Dibaca (Pojok Kanan Atas) */}
      {unreadCount > 0 && (
        <div className="absolute -top-2 -right-2 z-10">
          <span className="flex h-5 items-center justify-center rounded-full bg-rose-600 px-2 text-[10px] font-extrabold text-white shadow-md animate-pulse">
            💬 {unreadCount}
          </span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="text-xs font-mono font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
              {c.code}
            </span>
            <span className="text-xs text-gold font-semibold truncate max-w-[200px]">
              {serviceName}
            </span>
            <StatusBadge status={c.status} label={t(`status.${c.status}`)} />
          </div>

          <h3 className="font-heading font-bold text-base sm:text-lg text-navy group-hover:text-gold transition-colors line-clamp-2">
            {c.manuscript_title}
          </h3>
        </div>

        {/* Target Jurnal & Indeks Badge */}
        {(c.target_index || c.target_quartile) && (
          <div className="flex sm:flex-col items-center sm:items-end gap-1 shrink-0">
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-navy/5 text-navy border border-navy/10">
              {c.target_index || 'Scopus'}
              {c.target_quartile ? ` ${c.target_quartile}` : ''}
            </span>
          </div>
        )}
      </div>

      {/* Info Meta: Klien, Bidang, Tanggal Masuk */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-gray-500 mb-3 pt-2 border-t border-gray-100">
        <span className="inline-flex items-center gap-1">
          👤 <span className="font-medium text-gray-700">{c.client_name || '-'}</span>
        </span>
        {c.field && (
          <span className="inline-flex items-center gap-1">
            🔬 <span className="truncate max-w-[180px]">{c.field}</span>
          </span>
        )}
        <span className="inline-flex items-center gap-1">
          📅 <span>{formatDate(c.created_at)}</span>
        </span>
      </div>

      {/* Baris Deadline & Progress Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3.5 bg-gray-50/70 p-2.5 rounded-lg border border-gray-100">
        {/* Deadline Indicator */}
        <div className="flex items-center gap-2 text-xs">
          <span className="text-gray-400 font-semibold uppercase text-[10px] shrink-0">
            {t('consultant.deadline_label')}:
          </span>
          {deadlineInfo ? (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold text-xs border ${
                deadlineInfo.urgency === 'urgent' || deadlineInfo.urgency === 'overdue'
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : deadlineInfo.urgency === 'warning'
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-white text-gray-700 border-gray-200'
              }`}
            >
              ⏳ {deadlineInfo.formatted}
              {deadlineInfo.isEstimated && (
                <span className="text-[10px] text-gray-500 font-normal ml-0.5">
                  (SLA)
                </span>
              )}
              {deadlineInfo.urgency === 'urgent' && (
                <span className="text-[10px] bg-rose-200 text-rose-800 px-1 rounded ml-0.5 font-bold">
                  ≤ 3 Hari!
                </span>
              )}
            </span>
          ) : (
            <span className="text-gray-400 italic text-xs">
              - <span className="text-[10px] text-gray-400">({t('consultant.deadline_none')})</span>
            </span>
          )}
        </div>

        {/* Progress Tracker Singkat */}
        <div className="flex items-center gap-2 text-xs">
          <span className="text-gray-400 font-semibold uppercase text-[10px] shrink-0">
            {t('consultant.progress_label')}:
          </span>
          <div className="flex-1 min-w-[80px] bg-gray-200 h-1.5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                progressPercent === 100
                  ? 'bg-emerald-500'
                  : progressPercent >= 50
                  ? 'bg-gold'
                  : 'bg-navy'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="text-[11px] font-bold text-gray-700 shrink-0">
            {progressLabel}
          </span>
        </div>
      </div>

      {/* Tombol Aksi Sesuai Status */}
      <div className="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-gray-100">
        {/* Status: Diajukan (submitted) -> Terima & Tolak */}
        {c.status === 'submitted' && (
          <>
            <button
              type="button"
              onClick={(e) => handleActionClick(e, () => onReject(c))}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors"
            >
              ✕ {t('consultant.btn_reject')}
            </button>
            <button
              type="button"
              onClick={(e) => handleActionClick(e, () => onAccept(c))}
              className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-white bg-navy hover:bg-navy/90 transition-colors shadow-sm"
            >
              ✓ {t('consultant.btn_accept')}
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
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-navy bg-gray-100 hover:bg-gray-200 transition-colors flex items-center gap-1.5"
            >
              💬 {t('consultant.btn_chat')}
            </button>
            <button
              type="button"
              onClick={(e) =>
                handleActionClick(e, () =>
                  navigate(`/dashboard/konsultasi/${c.id}?tab=manuscript`)
                )
              }
              className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-navy bg-gold/20 hover:bg-gold/30 border border-gold/30 transition-colors flex items-center gap-1.5"
            >
              📝 {t('consultant.btn_review')}
            </button>
          </>
        )}

        {/* Status: Selesai -> Lihat Detail */}
        {c.status === 'completed' && (
          <button
            type="button"
            onClick={(e) => handleActionClick(e, handleCardClick)}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
          >
            🔍 {t('consultant.btn_detail')}
          </button>
        )}

        {/* Status: Dibatalkan -> Lihat Detail */}
        {c.status === 'cancelled' && (
          <button
            type="button"
            onClick={(e) => handleActionClick(e, handleCardClick)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium text-gray-500 hover:text-gray-700 hover:underline"
          >
            {t('consultant.btn_detail')}
          </button>
        )}
      </div>
    </div>
  );
}
