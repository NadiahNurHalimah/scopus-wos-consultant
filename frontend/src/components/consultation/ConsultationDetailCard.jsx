import { useTranslation } from 'react-i18next';

function formatDate(d) {
  if (!d) return '-';
  const date = new Date(d);
  if (isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatCurrency(num) {
  if (num === null || num === undefined || isNaN(Number(num))) return '-';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(num);
}

export default function ConsultationDetailCard({ consultation }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.slice(0, 2) || 'id';

  const serviceName =
    lang === 'en'
      ? consultation.service_name_en || consultation.service_name_id || '-'
      : consultation.service_name_id || consultation.service_name_en || '-';

  // Perhitungan deadline
  const deadlineDate = consultation.deadline || consultation.estimated_deadline;
  let deadlineDiffDays = null;
  if (deadlineDate) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const due = new Date(new Date(deadlineDate).getFullYear(), new Date(deadlineDate).getMonth(), new Date(deadlineDate).getDate());
    deadlineDiffDays = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
  }

  const items = [
    {
      label: t('consultation.service_name'),
      value: serviceName,
      highlight: true,
    },
    {
      label: t('consultation.package_price'),
      value: consultation.service_price ? formatCurrency(consultation.service_price) : '-',
    },
    {
      label: t('consultation.consultant'),
      value: consultation.consultant_name || t('consultation.not_assigned'),
    },
    {
      label: 'Klien',
      value: consultation.client_name || '-',
    },
    {
      label: 'Bidang Ilmu',
      value: consultation.field || '-',
    },
    {
      label: 'Target Publikasi',
      value: `${consultation.target_index || 'Scopus'}${
        consultation.target_quartile ? ` (${consultation.target_quartile})` : ''
      }`,
    },
    {
      label: t('consultation.created_at'),
      value: formatDate(consultation.created_at),
    },
    {
      label: t('consultation.deadline'),
      customRender: deadlineDate ? (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md font-semibold text-xs border ${
            deadlineDiffDays <= 3
              ? 'bg-rose-50 text-rose-700 border-rose-200'
              : deadlineDiffDays <= 7
              ? 'bg-amber-50 text-amber-700 border-amber-200'
              : 'bg-white text-gray-700 border-gray-200'
          }`}
        >
          ⏳ {formatDate(deadlineDate)}
          {!consultation.deadline && consultation.estimated_deadline && (
            <span className="text-[10px] text-gray-400 font-normal ml-0.5">
              (Estimasi SLA 7 Hari)
            </span>
          )}
          {deadlineDiffDays <= 3 && (
            <span className="text-[10px] bg-rose-200 text-rose-800 px-1 rounded ml-1 font-bold">
              ≤ 3 Hari!
            </span>
          )}
        </span>
      ) : (
        <span className="text-gray-400 italic text-xs">-</span>
      ),
    },
  ];

  return (
    <div className="card !p-5 sm:!p-6 bg-white border border-gray-100 shadow-sm">
      <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-gray-100">
        <h2 className="font-heading font-bold text-navy text-base sm:text-lg flex items-center gap-2">
          <span>📋</span>
          <span>{t('consultation.detail_title')}</span>
        </h2>
        <span className="font-mono text-xs font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
          {consultation.code}
        </span>
      </div>

      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 text-xs sm:text-sm">
        {items.map((item, idx) => (
          <div key={idx} className="space-y-0.5">
            <dt className="text-gray-400 text-[11px] font-semibold uppercase tracking-wider">
              {item.label}
            </dt>
            {item.customRender ? (
              <dd className="mt-0.5">{item.customRender}</dd>
            ) : (
              <dd
                className={`font-medium mt-0.5 ${
                  item.highlight ? 'text-gold font-bold' : 'text-navy'
                }`}
              >
                {item.value}
              </dd>
            )}
          </div>
        ))}

        {/* Catatan / Deskripsi Kebutuhan Klien */}
        <div className="col-span-1 sm:col-span-2 lg:col-span-4 pt-3 border-t border-gray-100">
          <dt className="text-gray-400 text-[11px] font-semibold uppercase tracking-wider mb-1">
            {t('consultation.client_notes')}
          </dt>
          <dd className="text-navy bg-cream/70 border border-gray-100 rounded-xl p-3 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap">
            {consultation.notes ? consultation.notes : (
              <span className="text-gray-400 italic">Tidak ada catatan khusus yang dilampirkan oleh klien.</span>
            )}
          </dd>
        </div>
      </dl>
    </div>
  );
}
