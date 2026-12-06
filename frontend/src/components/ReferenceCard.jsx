import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  BookOpen,
  Building2,
  Clock,
  FlaskConical,
  Globe,
  Sparkles,
} from 'lucide-react';

export function QuartileBadge({ quartile }) {
  const styles = {
    Q1:   'bg-emerald-50 text-emerald-800 border-emerald-200',
    Q2:   'bg-teal-light text-teal-dark border-teal/30',
    Q3:   'bg-sky-50 text-sky-800 border-sky-200',
    Q4:   'bg-slate-100 text-slate-700 border-slate-200',
    SCIE: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    SSCI: 'bg-purple-50 text-purple-800 border-purple-200',
    ESCI: 'bg-amber-50 text-amber-800 border-amber-200',
  };
  return (
    <span
      className={`inline-flex items-center text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${
        styles[quartile] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {quartile}
    </span>
  );
}

export function IndexTypeBadge({ indexType }) {
  const isBoth = indexType === 'Both';
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full border ${
        isBoth
          ? 'bg-navy text-white border-navy'
          : indexType === 'Web of Science'
          ? 'bg-navy-mid/10 text-navy border-navy-mid/25'
          : 'bg-gold-light text-navy border-gold/50'
      }`}
    >
      <Globe className="w-3 h-3" aria-hidden="true" />
      <span>{isBoth ? 'Scopus & WoS' : indexType}</span>
    </span>
  );
}

export default function ReferenceCard({ item }) {
  const { t } = useTranslation();
  const isTarget = item.entry_type === 'target_journal';

  return (
    <article className="card flex flex-col justify-between gap-4 hover:shadow-md hover:border-teal/40 transition-all duration-200">
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <IndexTypeBadge indexType={item.index_type} />
          <QuartileBadge quartile={item.quartile_edition} />
          <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-cream text-navy border border-cream-dark">
            <Sparkles className="w-3 h-3 text-teal-dark" aria-hidden="true" />
            <span>
              {isTarget ? t('references.type_target_journal') : t('references.type_paper_review')}
            </span>
          </span>
        </div>

        <div>
          <h3 className="font-heading font-bold text-base text-navy leading-snug line-clamp-2">
            {item.title}
          </h3>
          <p className="text-xs sm:text-sm font-semibold text-teal-dark mt-1.5 flex items-start gap-1.5">
            <BookOpen className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span className="line-clamp-1">{item.journal_name}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1">
            <FlaskConical className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
            <span>{item.subject_area}</span>
          </span>
          {item.publisher && (
            <span className="inline-flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-[140px]">{item.publisher}</span>
            </span>
          )}
          {item.review_duration_est && (
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
              <span>{item.review_duration_est}</span>
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
        <span className="text-[11px] font-semibold text-slate-500 px-2 py-0.5 rounded bg-slate-100">
          {item.access_model}
        </span>

        <Link
          to={`/referensi-paper/${item.uuid}`}
          className="btn-primary !py-2 !px-3.5 !text-xs !min-h-[38px]"
        >
          <span>{t('references.detail_btn')}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

