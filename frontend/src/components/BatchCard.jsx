import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  Calendar,
  Globe,
  Layers,
  MapPin,
  Users,
} from 'lucide-react';
import { formatBatchDateRange, formatIdr } from '../lib/formatters';

export function DeliveryModeBadge({ mode }) {
  const { t } = useTranslation();
  const config = {
    online:  { cls: 'bg-sky-50 text-sky-800 border-sky-200', Icon: Globe, label: t('programs.mode_online') },
    offline: { cls: 'bg-amber-50 text-amber-800 border-amber-200', Icon: MapPin, label: t('programs.mode_offline') },
    hybrid:  { cls: 'bg-teal-light text-teal-dark border-teal/30', Icon: Layers, label: t('programs.mode_hybrid') },
  };
  const { cls, Icon, label } = config[mode] || config.online;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border ${cls}`}>
      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function BatchStatusBadge({ status }) {
  const { t } = useTranslation();
  const styles = {
    open:      'bg-emerald-50 text-emerald-800 border-emerald-200',
    upcoming:  'bg-indigo-50 text-indigo-800 border-indigo-200',
    full:      'bg-red-50 text-red-700 border-red-200',
    ongoing:   'bg-amber-50 text-amber-800 border-amber-200',
    completed: 'bg-slate-100 text-slate-700 border-slate-200',
    cancelled: 'bg-red-50 text-red-700 border-red-200',
  };
  return (
    <span
      className={`inline-flex items-center text-xs font-bold px-2.5 py-1 rounded-full border ${
        styles[status] || styles.open
      }`}
    >
      {t(`programs.status_${status}`, { defaultValue: status })}
    </span>
  );
}

export default function BatchCard({ batch }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.slice(0, 2) || 'id';

  const quotaMax = Number(batch.quota_max) || 0;
  const quotaFilled = Number(batch.quota_filled) || 0;
  const quotaRemaining = Math.max(0, quotaMax - quotaFilled);
  const pct = quotaMax > 0 ? Math.min(100, Math.round((quotaFilled / quotaMax) * 100)) : 0;
  const isFull = batch.status === 'full' || quotaRemaining === 0;
  const isAlmostFull = !isFull && pct >= 75;

  const serviceName = lang === 'en' ? batch.service_name_en : batch.service_name_id;

  return (
    <article className="card flex flex-col justify-between gap-5 hover:shadow-md hover:border-teal/40 transition-all duration-200">
      <div className="space-y-4">
        {/* Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <DeliveryModeBadge mode={batch.delivery_mode} />
          <BatchStatusBadge status={batch.status} />
        </div>

        {/* Title & related service */}
        <div>
          {serviceName && (
            <p className="text-xs font-semibold text-teal-dark uppercase tracking-wide mb-1">
              {serviceName}
            </p>
          )}
          <h3 className="font-heading font-bold text-lg text-navy leading-snug">
            {batch.batch_name}
          </h3>
        </div>

        {/* Schedule & Location */}
        <div className="space-y-2 text-xs sm:text-sm text-slate-600">
          <div className="flex items-start gap-2">
            <Calendar className="w-4 h-4 text-teal-dark shrink-0 mt-0.5" aria-hidden="true" />
            <span>{formatBatchDateRange(batch.start_date, batch.end_date, lang)}</span>
          </div>
          {batch.location_or_platform && (
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-teal-dark shrink-0 mt-0.5" aria-hidden="true" />
              <span className="line-clamp-2">{batch.location_or_platform}</span>
            </div>
          )}
        </div>

        {/* Quota Progress Bar */}
        <div className="p-3.5 rounded-xl bg-cream border border-cream-dark space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 text-navy">
              <Users className="w-3.5 h-3.5 text-teal-dark" aria-hidden="true" />
              <span>{t('programs.quota_progress', { filled: quotaFilled, max: quotaMax })}</span>
            </span>
            <span
              className={`font-bold ${
                isFull ? 'text-red-700' : isAlmostFull ? 'text-amber-800' : 'text-teal-dark'
              }`}
            >
              {isFull
                ? t('programs.quota_full_text')
                : t('programs.quota_remaining', { count: quotaRemaining })}
            </span>
          </div>
          <div
            className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t('programs.quota_label')}
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isFull ? 'bg-red-600' : isAlmostFull ? 'bg-amber-500' : 'bg-teal'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Price & Action */}
      <div className="flex items-end justify-between gap-3 pt-4 border-t border-slate-100">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {t('programs.investment')}
          </p>
          <p className="font-heading font-extrabold text-lg text-teal-dark">
            {t('common.idr')} {formatIdr(batch.price)}
          </p>
        </div>

        <Link
          to={`/program/${batch.slug}`}
          className={isFull ? 'btn-secondary !py-2.5 !px-3.5 !text-xs' : 'btn-primary !py-2.5 !px-3.5 !text-xs'}
        >
          <span>{isFull ? t('programs.full_btn') : t('programs.detail_btn')}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
