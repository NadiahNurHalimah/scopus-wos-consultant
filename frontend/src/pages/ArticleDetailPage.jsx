import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  ClipboardCheck,
  Tag,
  User,
} from 'lucide-react';
import { publicApi } from '../lib/api';
import { ArticleDetailSkeleton } from '../components/Skeletons';

export default function ArticleDetailPage() {
  const { slug } = useParams();
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.slice(0, 2) || 'id';

  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadArticle = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await publicApi.articles.getBySlug(slug);
      setArticle(res.data || null);
    } catch (err) {
      setError(err.message || t('common.error'));
      setArticle(null);
    } finally {
      setLoading(false);
    }
  }, [slug, t]);

  useEffect(() => {
    loadArticle();
  }, [loadArticle]);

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

  const title = article
    ? lang === 'en'
      ? article.title_en || article.title_id
      : article.title_id
    : '';
  const excerpt = article
    ? lang === 'en'
      ? article.excerpt_en || article.excerpt_id
      : article.excerpt_id
    : '';
  const content = article
    ? lang === 'en'
      ? article.content_en || article.content_id
      : article.content_id
    : '';
  const paragraphs = String(content || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-cream pt-24 pb-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <Link
          to="/artikel"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:text-teal-dark transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('articles.back_to_list')}</span>
        </Link>

        {loading && <ArticleDetailSkeleton />}

        {!loading && error && (
          <div className="card text-center py-12 border-red-200">
            <AlertCircle className="w-10 h-10 text-red-600 mx-auto mb-3" aria-hidden="true" />
            <h1 className="font-heading font-bold text-xl text-navy">{error}</h1>
            <Link to="/artikel" className="btn-primary mt-5">
              {t('articles.back_to_list')}
            </Link>
          </div>
        )}

        {!loading && article && (
          <>
            <article className="card sm:p-8 space-y-6">
              <header className="space-y-4 border-b border-slate-100 pb-6">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-light text-teal-dark font-bold border border-teal/25">
                    <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{article.category}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                    <Calendar className="w-3.5 h-3.5 text-teal-dark" aria-hidden="true" />
                    <span>{formatDate(article.published_at || article.created_at)}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                    <User className="w-3.5 h-3.5 text-teal-dark" aria-hidden="true" />
                    <span>
                      {t('articles.by_author', {
                        name: article.author_name || 'Tim Scientia Advantage',
                      })}
                    </span>
                  </span>
                </div>

                <h1 className="font-heading font-extrabold text-2xl sm:text-3xl lg:text-4xl text-navy leading-tight">
                  {title}
                </h1>

                {excerpt && (
                  <p className="text-base text-slate-600 leading-relaxed font-medium bg-cream p-4 rounded-xl border border-cream-dark">
                    {excerpt}
                  </p>
                )}
              </header>

              <div className="space-y-4 text-slate-700 text-sm sm:text-base leading-relaxed">
                {paragraphs.map((para, idx) => (
                  <p key={idx} className="whitespace-pre-line">
                    {para}
                  </p>
                ))}
              </div>
            </article>

            {/* Single Gold CTA */}
            <div className="rounded-2xl bg-gradient-to-r from-navy via-navy-mid to-navy text-white p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 shadow-lg">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-teal-light text-xs font-semibold">
                  <ClipboardCheck className="w-4 h-4 text-teal" aria-hidden="true" />
                  <span>{t('diagnosis.badge')}</span>
                </div>
                <h2 className="font-heading font-bold text-lg sm:text-xl">
                  {t('articles.cta_title')}
                </h2>
                <p className="text-xs sm:text-sm text-slate-200 max-w-xl leading-relaxed">
                  {t('articles.cta_desc')}
                </p>
              </div>
              <Link to="/diagnosa" className="btn-gold whitespace-nowrap shrink-0">
                <span>{t('articles.cta_btn')}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

