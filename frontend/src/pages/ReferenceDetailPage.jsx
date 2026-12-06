import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  Calendar,
  Clock,
  ExternalLink,
  FlaskConical,
  Hash,
  Layers,
  Lightbulb,
  Microscope,
  Sparkles,
  Target,
} from 'lucide-react';
import { publicApi } from '../lib/api';
import { IndexTypeBadge, QuartileBadge } from '../components/ReferenceCard';
import { ReferenceDetailSkeleton } from '../components/Skeletons';

export default function ReferenceDetailPage() {
  const { uuid } = useParams();
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.slice(0, 2) || 'id';

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await publicApi.references.getByUuid(uuid);
      setItem(res.data || null);
    } catch (err) {
      setError(err.message || t('common.error'));
      setItem(null);
    } finally {
      setLoading(false);
    }
  }, [uuid, t]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  function formatDate(d) {
    if (!d) return '-';
    try {
      return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }).format(new Date(d));
    } catch {
      return d;
    }
  }

  const struct = item?.structure_json || {};
  const structureCards = [
    { key: 'background', label: t('references.struct_background'), text: struct.background, Icon: Lightbulb },
    { key: 'objective',  label: t('references.struct_objective'),  text: struct.objective,  Icon: Target },
    { key: 'methods',    label: t('references.struct_methods'),    text: struct.methods,    Icon: Microscope },
    { key: 'results',    label: t('references.struct_results'),    text: struct.results,    Icon: Award },
  ].filter((c) => Boolean(c.text));

  const metadataItems = item
    ? [
        { Icon: BookOpen,     label: t('references.index_type'),      value: item.index_type === 'Both' ? 'Scopus & Web of Science' : item.index_type },
        { Icon: Building2,    label: t('references.publisher'),       value: item.publisher || '-' },
        { Icon: Hash,         label: t('references.issn'),            value: item.issn || '-' },
        { Icon: FlaskConical, label: t('references.subject_area'),    value: item.subject_area || '-' },
        { Icon: Layers,       label: t('references.access_model'),    value: item.access_model || '-' },
        { Icon: Clock,        label: t('references.review_duration'), value: item.review_duration_est || '-' },
        { Icon: Calendar,     label: t('references.published_date'),  value: formatDate(item.published_date) },
      ]
    : [];

  return (
    <div className="min-h-screen bg-cream pt-24 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <Link
          to="/referensi-paper"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:text-teal-dark transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('references.back_to_list')}</span>
        </Link>

        {loading && <ReferenceDetailSkeleton />}

        {!loading && error && (
          <div className="card text-center py-12 border-red-200">
            <AlertCircle className="w-10 h-10 text-red-600 mx-auto mb-3" aria-hidden="true" />
            <h1 className="font-heading font-bold text-xl text-navy">{error}</h1>
            <Link to="/referensi-paper" className="btn-primary mt-5">
              {t('references.back_to_list')}
            </Link>
          </div>
        )}

        {!loading && item && (
          <div className="grid lg:grid-cols-3 gap-8 items-start">
            {/* Kolom Kiri: Metadata Jurnal & Bedah Paper */}
            <div className="lg:col-span-2 space-y-6">
              <div className="card space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <IndexTypeBadge indexType={item.index_type} />
                  <QuartileBadge quartile={item.quartile_edition} />
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-cream text-navy border border-cream-dark">
                    <Sparkles className="w-3.5 h-3.5 text-teal-dark" aria-hidden="true" />
                    <span>
                      {item.entry_type === 'target_journal'
                        ? t('references.type_target_journal')
                        : t('references.type_paper_review')}
                    </span>
                  </span>
                </div>

                <div>
                  <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-navy leading-snug">
                    {item.title}
                  </h1>
                  <p className="text-base font-bold text-teal-dark mt-2 flex items-center gap-2">
                    <BookOpen className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{item.journal_name}</span>
                  </p>
                </div>

                {/* Grid Metadata Lengkap */}
                <dl className="grid sm:grid-cols-2 gap-3.5 pt-2">
                  {metadataItems.map(({ Icon, label, value }) => (
                    <div
                      key={label}
                      className="p-3.5 rounded-xl bg-cream border border-cream-dark flex items-start gap-2.5"
                    >
                      <Icon className="w-4 h-4 text-teal-dark shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="min-w-0">
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          {label}
                        </dt>
                        <dd className="text-sm font-semibold text-navy mt-0.5 break-words">{value}</dd>
                      </div>
                    </div>
                  ))}
                </dl>

                {item.doi_or_url && (
                  <div className="pt-2">
                    <a
                      href={item.doi_or_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary !text-xs"
                    >
                      <span>{t('references.visit_source')}</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                )}
              </div>

              {/* Kartu Terstruktur Bedah Paper */}
              {structureCards.length > 0 && (
                <div className="space-y-4">
                  <h2 className="font-heading font-bold text-lg sm:text-xl text-navy">
                    {t('references.breakdown_title')}
                  </h2>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {structureCards.map(({ key, label, text, Icon }) => (
                      <div
                        key={key}
                        className="card space-y-2.5 border-t-4 border-t-teal"
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-9 h-9 rounded-lg bg-teal-light text-teal-dark flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4" aria-hidden="true" />
                          </div>
                          <h3 className="font-heading font-bold text-sm text-navy">{label}</h3>
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                          {text}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Kolom Kanan: Sticky CTA Diagnosa */}
            <aside className="lg:sticky lg:top-24 space-y-4">
              <div className="card bg-navy text-white border-navy space-y-4 shadow-lg">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-light">
                  <Sparkles className="w-4 h-4 text-teal" aria-hidden="true" />
                  <span>{t('diagnosis.badge')}</span>
                </span>
                <h2 className="font-heading font-bold text-xl leading-snug">
                  {t('references.cta_title')}
                </h2>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {t('references.cta_desc')}
                </p>
                <Link to="/diagnosa" className="btn-gold w-full">
                  <span>{t('references.cta_btn')}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link to="/program" className="btn-outline-white w-full !text-xs !py-2.5">
                  {t('programs.view_all')}
                </Link>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

