import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  ArrowRight,
  BookMarked,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  RefreshCw,
  RotateCcw,
  Search,
} from 'lucide-react';
import { publicApi } from '../lib/api';
import ReferenceCard from '../components/ReferenceCard';
import { ReferenceListSkeleton } from '../components/Skeletons';

const INDEX_OPTIONS = ['Scopus', 'Web of Science', 'Both'];
const QUARTILE_OPTIONS = ['Q1', 'Q2', 'Q3', 'Q4', 'SCIE', 'SSCI', 'ESCI'];
const DEFAULT_SUBJECTS = ['Informatika', 'Ekonomi', 'Pendidikan', 'Kesehatan', 'Teknik'];

export default function ReferencesPage() {
  const { t } = useTranslation();

  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [indexType, setIndexType] = useState('');
  const [quartile, setQuartile] = useState('');
  const [subjectArea, setSubjectArea] = useState('');
  const [entryType, setEntryType] = useState('');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [subjects, setSubjects] = useState(DEFAULT_SUBJECTS);
  const [pagination, setPagination] = useState({ page: 1, limit: 9, total: 0, total_pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(q.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [q]);

  const loadReferences = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await publicApi.references.list({
        q: debouncedQ,
        index_type: indexType,
        quartile,
        subject_area: subjectArea,
        entry_type: entryType,
        page,
        limit: 9,
      });
      setItems(res.data || []);
      if (res.pagination) setPagination(res.pagination);
      if (Array.isArray(res.filters?.subject_areas) && res.filters.subject_areas.length > 0) {
        setSubjects(res.filters.subject_areas);
      }
    } catch (err) {
      setError(err.message || t('common.error'));
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, indexType, quartile, subjectArea, entryType, page, t]);

  useEffect(() => {
    loadReferences();
  }, [loadReferences]);

  function handleReset() {
    setQ('');
    setDebouncedQ('');
    setIndexType('');
    setQuartile('');
    setSubjectArea('');
    setEntryType('');
    setPage(1);
  }

  const hasActiveFilters = Boolean(q || indexType || quartile || subjectArea || entryType);

  return (
    <div className="min-h-screen bg-cream">
      {/* Header Navy */}
      <section className="bg-gradient-to-br from-navy via-navy-mid to-navy text-white pt-28 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 text-teal-light text-xs font-semibold px-3.5 py-1.5 rounded-full mb-4">
            <BookMarked className="w-3.5 h-3.5 text-teal" aria-hidden="true" />
            <span>{t('references.badge')}</span>
          </div>
          <h1 className="font-heading font-extrabold text-3xl sm:text-4xl tracking-tight">
            {t('references.title')}
          </h1>
          <p className="text-slate-200 text-sm sm:text-base mt-3 max-w-2xl mx-auto leading-relaxed">
            {t('references.subtitle')}
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-7 pb-20 space-y-8">
        {/* Panel Pencarian & Filter */}
        <div className="card space-y-4 shadow-md">
          <div className="grid md:grid-cols-12 gap-3">
            <div className="md:col-span-4 relative">
              <label htmlFor="ref-search" className="sr-only">
                {t('references.search_placeholder')}
              </label>
              <Search
                className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="ref-search"
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t('references.search_placeholder')}
                className="input !pl-10 !py-2.5 !text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <select
                aria-label={t('references.filter_all_index')}
                value={indexType}
                onChange={(e) => {
                  setIndexType(e.target.value);
                  setPage(1);
                }}
                className="input !py-2.5 !text-sm"
              >
                <option value="">{t('references.filter_all_index')}</option>
                {INDEX_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt === 'Both' ? 'Scopus & WoS' : opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                aria-label={t('references.filter_all_quartile')}
                value={quartile}
                onChange={(e) => {
                  setQuartile(e.target.value);
                  setPage(1);
                }}
                className="input !py-2.5 !text-sm"
              >
                <option value="">{t('references.filter_all_quartile')}</option>
                {QUARTILE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                aria-label={t('references.filter_all_subject')}
                value={subjectArea}
                onChange={(e) => {
                  setSubjectArea(e.target.value);
                  setPage(1);
                }}
                className="input !py-2.5 !text-sm"
              >
                <option value="">{t('references.filter_all_subject')}</option>
                {subjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                aria-label={t('references.filter_all_type')}
                value={entryType}
                onChange={(e) => {
                  setEntryType(e.target.value);
                  setPage(1);
                }}
                className="input !py-2.5 !text-sm"
              >
                <option value="">{t('references.filter_all_type')}</option>
                <option value="paper_review">{t('references.type_paper_review')}</option>
                <option value="target_journal">{t('references.type_target_journal')}</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
            <p className="font-medium">
              {t('references.total_found', {
                shown: items.length,
                total: pagination.total || 0,
              })}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 font-semibold text-teal-dark hover:underline"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('references.reset_filters')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Grid Referensi */}
        {loading && <ReferenceListSkeleton count={6} />}

        {!loading && error && (
          <div className="card text-center py-10 border-red-200">
            <AlertCircle className="w-8 h-8 text-red-600 mx-auto mb-3" aria-hidden="true" />
            <p className="text-sm font-semibold text-navy">{error}</p>
            <button type="button" onClick={loadReferences} className="btn-secondary mt-4 !text-xs">
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('common.retry')}</span>
            </button>
          </div>
        )}

        {!loading && !error && items.length === 0 && (
          <div className="card text-center py-12 space-y-3">
            <BookMarked className="w-10 h-10 text-teal-dark mx-auto" aria-hidden="true" />
            <p className="text-sm text-slate-600 font-medium">{t('references.empty')}</p>
            {hasActiveFilters && (
              <button type="button" onClick={handleReset} className="btn-secondary !text-xs">
                {t('references.reset_filters')}
              </button>
            )}
          </div>
        )}

        {!loading && !error && items.length > 0 && (
          <>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {items.map((item) => (
                <ReferenceCard key={item.uuid} item={item} />
              ))}
            </div>

            {/* Paginasi */}
            {pagination.total_pages > 1 && (
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="btn-secondary !py-2 !px-3.5 !text-xs"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  <span>{t('references.prev')}</span>
                </button>
                <span className="text-xs sm:text-sm font-semibold text-navy px-2">
                  {t('references.page_info', {
                    page: pagination.page,
                    total: pagination.total_pages,
                  })}
                </span>
                <button
                  type="button"
                  disabled={page >= pagination.total_pages}
                  onClick={() => setPage((p) => Math.min(pagination.total_pages, p + 1))}
                  className="btn-secondary !py-2 !px-3.5 !text-xs"
                >
                  <span>{t('references.next')}</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </>
        )}

        {/* Banner CTA tunggal ke Diagnosa */}
        <div className="rounded-2xl bg-gradient-to-r from-navy via-navy-mid to-navy text-white p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 shadow-lg">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-teal-light text-xs font-semibold">
              <ClipboardCheck className="w-4 h-4 text-teal" aria-hidden="true" />
              <span>{t('diagnosis.badge')}</span>
            </div>
            <h2 className="font-heading font-bold text-xl sm:text-2xl">{t('references.cta_title')}</h2>
            <p className="text-sm text-slate-200 leading-relaxed">{t('references.cta_desc')}</p>
          </div>
          <Link to="/diagnosa" className="btn-gold whitespace-nowrap shrink-0">
            <span>{t('references.cta_btn')}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}

