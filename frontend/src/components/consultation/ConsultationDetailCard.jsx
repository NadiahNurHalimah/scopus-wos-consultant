import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Check,
  ClipboardList,
  Clock,
  Copy,
  ExternalLink,
  FileSearch,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';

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
  const toast = useToast();
  const lang = i18n.language?.slice(0, 2) || 'id';
  const [copiedTracking, setCopiedTracking] = useState(false);

  async function handleCopyTracking() {
    if (!consultation.tracking_code) return;
    try {
      await navigator.clipboard.writeText(consultation.tracking_code);
      setCopiedTracking(true);
      toast.success(t('consultation.tracking_copied'));
      setTimeout(() => setCopiedTracking(false), 2000);
    } catch {
      toast.info(consultation.tracking_code);
    }
  }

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

  const targetParts = [];
  if (consultation.target_index) targetParts.push(consultation.target_index);
  if (consultation.target_quartile) targetParts.push(`(${consultation.target_quartile})`);
  const targetMain = targetParts.length > 0 ? targetParts.join(' ') : '-';
  const targetDisplay = consultation.target_journal
    ? `${targetMain === '-' ? '' : `${targetMain} · `}${consultation.target_journal}`
    : targetMain;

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
      label: t('dashboard.client'),
      value: consultation.client_name || '-',
    },
    {
      label: t('consultation.field'),
      value: consultation.field || '-',
    },
    {
      label: t('consultation.target_index'),
      value: targetDisplay,
    },
    {
      label: t('consultation.created_at'),
      value: formatDate(consultation.created_at),
    },
    {
      label: t('consultation.deadline'),
      customRender: deadlineDate ? (
        <span
          className={`inline-flex flex-wrap items-center gap-1.5 max-w-full px-2.5 py-1 rounded-md font-semibold text-xs border leading-snug ${deadlineDiffDays <= 3
            ? 'bg-rose-50 text-rose-700 border-rose-200'
            : deadlineDiffDays <= 7
              ? 'bg-amber-50 text-amber-700 border-amber-200'
              : 'bg-white text-slate-700 border-slate-200'
            }`}
        >
          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{formatDate(deadlineDate)}</span>
          {!consultation.deadline && consultation.estimated_deadline && (
            <span className="text-[10px] text-slate-500 font-normal">
              (SLA 7 Hari)
            </span>
          )}
          {deadlineDiffDays !== null && deadlineDiffDays < 0 ? (
            <span className="text-[10px] bg-rose-200 text-rose-900 px-1.5 py-0.5 rounded font-bold">
              Terlewat
            </span>
          ) : deadlineDiffDays !== null && deadlineDiffDays <= 3 ? (
            <span className="text-[10px] bg-rose-200 text-rose-900 px-1.5 py-0.5 rounded font-bold">
              ≤ 3 Hari
            </span>
          ) : null}
        </span>
      ) : (
        <span className="text-slate-400 italic text-xs">-</span>
      ),
    },
  ];

  return (
    <div className="card !p-5 sm:!p-6 bg-white border border-slate-200/80 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-slate-100">
        <h2 className="font-heading font-bold text-navy text-base sm:text-lg flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-teal-dark shrink-0" aria-hidden="true" />
          <span>{t('consultation.detail_title')}</span>
        </h2>
        <span className="font-mono text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md">
          {consultation.code}
        </span>
      </div>

      {/* Banner Kode Pelacakan Publik (ID Paper) */}
      {consultation.tracking_code && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-teal-light/60 border border-teal/30">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-white text-teal-dark flex items-center justify-center shrink-0 border border-teal/20">
              <FileSearch className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-dark">
                {t('consultation.tracking_code')}
              </p>
              <p className="font-mono font-extrabold text-sm sm:text-base text-navy tracking-wider">
                {consultation.tracking_code}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyTracking}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-navy hover:border-teal hover:text-teal-dark transition-colors min-h-[36px]"
            >
              {copiedTracking ? (
                <Check className="w-3.5 h-3.5 text-teal-dark" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{copiedTracking ? t('payment.copied') : t('consultation.copy_tracking_code')}</span>
            </button>
            <Link
              to={`/cek-paper?code=${encodeURIComponent(consultation.tracking_code)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-navy text-white hover:bg-navy-mid transition-colors min-h-[36px]"
            >
              <span>{t('consultation.tracking_link')}</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-xs sm:text-sm">
        {items.map((item, idx) => (
          <div key={idx} className="min-w-0 space-y-0.5 break-words">
            <dt className="text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
              {item.label}
            </dt>
            {item.customRender ? (
              <dd className="mt-0.5">{item.customRender}</dd>
            ) : (
              <dd
                className={`font-medium mt-0.5 ${item.highlight ? 'text-teal-dark font-bold' : 'text-navy'
                  }`}
              >
                {item.value}
              </dd>
            )}
          </div>
        ))}

        {/* Catatan / Deskripsi Kebutuhan Klien */}
        <div className="col-span-1 sm:col-span-2 pt-3 border-t border-slate-100">
          <dt className="text-slate-500 text-[11px] font-semibold uppercase tracking-wider mb-1">
            {t('consultation.client_notes')}
          </dt>
          <dd className="text-navy bg-cream/70 border border-slate-200/70 rounded-xl p-3 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap">
            {consultation.notes ? consultation.notes : (
              <span className="text-slate-500 italic">-</span>
            )}
          </dd>
        </div>
      </dl>
    </div>
  );
}
