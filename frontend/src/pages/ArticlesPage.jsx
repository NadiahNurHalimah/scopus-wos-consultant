import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  ArrowRight,
  BookOpenText,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  RefreshCw,
  Search,
  Tag,
  User,
} from 'lucide-react';
import { publicApi } from '../lib/api';
import { ArticleListSkeleton } from '../components/Skeletons';

export default function ArticlesPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.slice(0, 2) || 'id';

  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);

  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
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

  const loadArticles = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await publicApi.articles.list({
        q: debouncedQ,
        category,
        page,
        limit: 9,
      });
      setArticles(res.data || []);
      if (res.pagination) setPagination(res.pagination);
      if (Array.isArray(res.categories)) setCategories(res.categories);
    } catch (err) {
      setError(err.message || t('common.error'));
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, category, page, t]);

  useEffect(() => {
    loadArticles();
  }, [loadArticles]);

  function formatDate(d) {
    if (!d) return '-';
    try {
      return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(new Date(d));
    } catch {
      return d;
    }
  }

  return (
    <div className="min-h-screen bg-cream">
      {/* Header Band */}
      <section className="bg-gradient-to-br from-navy via-navy-mid to-navy text-white pt-28 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 text-teal-light text-xs font-semibold px-3.5 py-1.5 rounded-full mb-4">
            <BookOpenText className="w-3.5 h-3.5 text-teal" aria-hidden="true" />
            <span>{t('articles.badge')}</span>
          </div>
          <h1 className="font-heading font-extrabold text-3xl sm:text-4xl tracking-tight">
            {t('articles.title')}
          </h1>
          <p className="text-slate-200 text-sm sm:text-base mt-3 max-w-2xl mx-auto leading-relaxed">
            {t('articles.subtitle')}
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-7 pb-20 space-y-8">
        {/* Search & Category Filter */}
        <div className="card flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCategory('');
                setPage(1);
              }}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold min-h-[38px] border transition-colors ${
                category === ''
                  ? 'bg-navy text-white border-navy'
                  : 'bg-white text-navy border-slate-300 hover:border-teal hover:text-teal-dark'
              }`}
            >
              {t('articles.all_categories')}
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setPage(1);
                }}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold min-h-[38px] border transition-colors ${
                  category === cat
                    ? 'bg-navy text-white border-navy'
                    : 'bg-white text-navy border-slate-300 hover:border-teal hover:text-teal-dark'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <label htmlFor="article-search" className="sr-only">
              {t('articles.search_placeholder')}
            </label>
            <Search
              className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="article-search"
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('articles.search_placeholder')}
              className="input !pl-10 !py-2 !text-sm"
            />
          </div>
        </div>

        {/* Articles Grid */}
        {loading && <ArticleListSkeleton count={3} />}

        {!loading && error && (
          <div className="card text-center py-10 border-red-200">
            <AlertCircle className="w-8 h-8 text-red-600 mx-auto mb-3" aria-hidden="true" />
            <p className="text-sm font-semibold text-navy">{error}</p>
            <button type="button" onClick={loadArticles} className="btn-secondary mt-4 !text-xs">
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('common.retry')}</span>
            </button>
          </div>
        )}

        {!loading && !error && articles.length === 0 && (
          <div className="card text-center py-12">
            <BookOpenText className="w-10 h-10 text-teal-dark mx-auto mb-3" aria-hidden="true" />
            <p className="text-sm text-slate-600 font-medium">{t('articles.empty')}</p>
          </div>
        )}

        {!loading && !error && articles.length > 0 && (
          <>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {articles.map((art) => {
                const title = lang === 'en' ? art.title_en || art.title_id : art.title_id;
                const excerpt = lang === 'en' ? art.excerpt_en || art.excerpt_id : art.excerpt_id;
                return (
                  <article
                    key={art.id}
                    className="card flex flex-col justify-between gap-4 hover:shadow-md hover:border-teal/40 transition-all duration-200"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-light text-teal-dark font-semibold border border-teal/25">
                          <Tag className="w-3 h-3" aria-hidden="true" />
                          <span>{art.category}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{formatDate(art.published_at || art.created_at)}</span>
                        </span>
                      </div>

                      <h2 className="font-heading font-bold text-lg text-navy leading-snug line-clamp-2">
                        <Link
                          to={`/artikel/${art.slug}`}
                          className="hover:text-teal-dark transition-colors"
                        >
                          {title}
                        </Link>
                      </h2>

                      {excerpt && (
                        <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                          {excerpt}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 truncate">
                        <User className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
                        <span className="truncate">{art.author_name || 'Scientia Advantage'}</span>
                      </span>

                      <Link
                        to={`/artikel/${art.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-teal-dark hover:text-navy transition-colors shrink-0"
                      >
                        <span>{t('articles.read_more')}</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>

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

        {/* Single Gold CTA */}
        <div className="rounded-2xl bg-gradient-to-r from-navy via-navy-mid to-navy text-white p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 shadow-lg">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-teal-light text-xs font-semibold">
              <ClipboardCheck className="w-4 h-4 text-teal" aria-hidden="true" />
              <span>{t('diagnosis.badge')}</span>
            </div>
            <h2 className="font-heading font-bold text-xl sm:text-2xl">{t('articles.cta_title')}</h2>
            <p className="text-sm text-slate-200 leading-relaxed">{t('articles.cta_desc')}</p>
          </div>
          <Link to="/diagnosa" className="btn-gold whitespace-nowrap shrink-0">
            <span>{t('articles.cta_btn')}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}

