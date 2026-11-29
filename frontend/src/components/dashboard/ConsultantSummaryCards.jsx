import { useTranslation } from 'react-i18next';

export default function ConsultantSummaryCards({ metrics, earningsData = null }) {
  const { t } = useTranslation();

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
      {/* 1. Konsultasi Aktif */}
      <div className="card !p-4 bg-white border border-gray-100 shadow-sm flex items-center gap-3 hover:shadow-md transition-shadow">
        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-xl flex-shrink-0">
          📋
        </div>
        <div className="min-w-0">
          <p className="text-gray-400 text-[11px] uppercase font-semibold truncate">
            {t('consultant.card_active')}
          </p>
          <p className="text-navy font-heading font-extrabold text-xl mt-0.5">
            {metrics.activeCount ?? 0}
          </p>
        </div>
      </div>

      {/* 2. Pesan Baru */}
      <div className="card !p-4 bg-white border border-gray-100 shadow-sm flex items-center gap-3 hover:shadow-md transition-shadow">
        <div className="w-10 h-10 rounded-xl bg-gold/10 text-gold flex items-center justify-center text-xl flex-shrink-0">
          💬
        </div>
        <div className="min-w-0">
          <p className="text-gray-400 text-[11px] uppercase font-semibold truncate">
            {t('consultant.card_messages')}
          </p>
          <p className="text-navy font-heading font-extrabold text-xl mt-0.5">
            {metrics.unreadCount ?? 0}
          </p>
        </div>
      </div>

      {/* 3. Perlu Tindakan (Diajukan / Naskah menunggu review) */}
      <div className="card !p-4 bg-white border border-amber-100 shadow-sm flex items-center gap-3 hover:shadow-md transition-shadow bg-gradient-to-br from-white to-amber-50/20">
        <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-xl flex-shrink-0">
          ⚠️
        </div>
        <div className="min-w-0">
          <p className="text-gray-400 text-[11px] uppercase font-semibold truncate">
            {t('consultant.card_action_needed')}
          </p>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <p className="text-navy font-heading font-extrabold text-xl">
              {metrics.actionNeededCount ?? 0}
            </p>
            {metrics.actionNeededCount > 0 && (
              <span className="text-[10px] font-semibold text-amber-600 bg-amber-100 px-1.5 py-0.5 rounded-full">
                Review
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 4. Deadline Terdekat (≤ 7 hari) */}
      <div className="card !p-4 bg-white border border-gray-100 shadow-sm flex items-center gap-3 hover:shadow-md transition-shadow">
        <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center text-xl flex-shrink-0">
          ⏳
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-gray-400 text-[11px] uppercase font-semibold truncate">
            {t('consultant.card_deadline')}
          </p>
          <div className="flex items-baseline gap-1 mt-0.5">
            <p className="text-navy font-heading font-extrabold text-xl">
              {metrics.urgentDeadlinesCount ?? 0}
            </p>
            {metrics.nearestDeadlineFormatted ? (
              <span className="text-[11px] text-gray-500 truncate ml-1">
                ({metrics.nearestDeadlineFormatted})
              </span>
            ) : (
              <span className="text-[11px] text-gray-400 italic ml-1">-</span>
            )}
          </div>
        </div>
      </div>

      {/* 
        TODO (Backend Integration):
        Kartu Honor / Pendapatan Bulan Ini:
        Hanya ditampilkan jika data pembayaran/honor konsultan tersedia di endpoint backend.
        Ketika endpoint /api/consultant/earnings telah siap, aktifkan komponen di bawah ini:
      */}
      {earningsData && (
        <div className="card !p-4 bg-white border border-emerald-100 shadow-sm col-span-2 lg:col-span-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl">
              💰
            </div>
            <div>
              <p className="text-gray-400 text-xs font-semibold uppercase">{t('consultant.card_earnings')}</p>
              <p className="text-emerald-700 font-heading font-bold text-lg">{earningsData.formattedAmount}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
