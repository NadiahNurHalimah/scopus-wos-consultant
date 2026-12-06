import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  Clock,
  MessageSquare,
  Paperclip,
  RefreshCw,
  Search,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { consultant as consultantApi, ApiError } from '../lib/api';
import { EmptyState, ErrorBox, Input, StatusBadge } from '../components/ui';
import { ConsultationListSkeleton } from '../components/Skeletons';

function formatRelative(dateStr, lang = 'id') {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function GlobalMessagesPage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const lang = i18n.language?.slice(0, 2) || 'id';

  const [threads, setThreads] = useState([]);
  const [summary, setSummary] = useState({ total_threads: 0, total_unread: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'unread'
  const [search, setSearch] = useState('');

  const loadInbox = useCallback(() => {
    setLoading(true);
    setError('');
    consultantApi
      .inbox()
      .then((res) => {
        setThreads(res.data || []);
        if (res.summary) setSummary(res.summary);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : t('common.error')))
      .finally(() => setLoading(false));
  }, [t]);

  useEffect(() => {
    loadInbox();
  }, [loadInbox]);

  const filteredThreads = useMemo(() => {
    const term = search.trim().toLowerCase();
    return threads.filter((item) => {
      if (filterMode === 'unread' && Number(item.unread_count) <= 0) return false;
      if (!term) return true;
      return (
        String(item.client_name || '').toLowerCase().includes(term) ||
        String(item.code || '').toLowerCase().includes(term) ||
        String(item.manuscript_title || '').toLowerCase().includes(term)
      );
    });
  }, [threads, filterMode, search]);

  return (
    <div className="min-h-screen bg-cream pt-20 pb-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-heading font-bold text-2xl sm:text-3xl text-navy flex items-center gap-2.5">
              <MessageSquare className="w-7 h-7 text-teal-dark shrink-0" aria-hidden="true" />
              <span>{t('consultant_inbox.title')}</span>
            </h1>
            <p className="text-slate-600 text-sm mt-1">{t('consultant_inbox.subtitle')}</p>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border ${
                summary.total_unread > 0
                  ? 'bg-gold-light text-navy border-gold/60'
                  : 'bg-teal-light text-teal-dark border-teal/30'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {summary.total_unread > 0
                  ? t('consultant_inbox.total_unread', { count: summary.total_unread })
                  : t('consultant_inbox.all_read')}
              </span>
            </span>

            <button
              type="button"
              onClick={loadInbox}
              className="btn-secondary !py-2 !px-3 !text-xs !min-h-[38px]"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('messages.refresh')}</span>
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filterMode === 'all'
                  ? 'bg-navy text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-teal-light hover:text-teal-dark'
              }`}
            >
              {t('consultant_inbox.filter_all')} ({threads.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('unread')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filterMode === 'unread'
                  ? 'bg-navy text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-teal-light hover:text-teal-dark'
              }`}
            >
              {t('consultant_inbox.filter_unread')} ({threads.filter((x) => x.unread_count > 0).length})
            </button>
          </div>

          <div className="w-full sm:w-72">
            <Input
              id="inbox_search"
              type="text"
              placeholder={t('consultant_inbox.search_placeholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="!py-2 text-xs"
              rightElement={<Search className="w-4 h-4 text-slate-500 pointer-events-none" aria-hidden="true" />}
            />
          </div>
        </div>

        {error && <ErrorBox message={error} onRetry={loadInbox} />}

        {loading ? (
          <ConsultationListSkeleton count={4} />
        ) : filteredThreads.length === 0 ? (
          <EmptyState
            icon={<MessageSquare className="w-7 h-7" aria-hidden="true" />}
            title={
              threads.length === 0
                ? t('consultant_inbox.empty')
                : t('consultant_inbox.empty_filtered')
            }
          />
        ) : (
          <div className="space-y-3">
            {filteredThreads.map((item) => {
              const hasUnread = Number(item.unread_count) > 0;
              const isFromMe = item.last_message_sender_id === user?.id;
              const svcName = lang === 'en' ? item.service_name_en : item.service_name_id;
              return (
                <Link
                  key={item.id}
                  to={`/dashboard/konsultasi/${item.id}#chat-section`}
                  className={`group block card transition-all duration-200 hover:border-teal hover:shadow-md ${
                    hasUnread ? 'border-l-4 border-l-teal bg-white' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-teal-dark">{item.code}</span>
                        <span className="text-xs text-slate-500">· {svcName}</span>
                        {hasUnread && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-gold-light text-navy border border-gold/60">
                            {t('consultant_inbox.unread_badge', { count: item.unread_count })}
                          </span>
                        )}
                      </div>
                      <h2 className="font-heading font-bold text-navy group-hover:text-teal-dark transition-colors text-sm sm:text-base truncate">
                        {item.manuscript_title}
                      </h2>
                      <p className="text-xs text-slate-600 inline-flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
                        <span className="font-semibold text-navy">{item.client_name}</span>
                        {item.client_institution && <span>({item.client_institution})</span>}
                      </p>
                    </div>
                    <StatusBadge
                      status={item.status}
                      label={t(`status.${item.status}`, { defaultValue: item.status })}
                    />
                  </div>

                  {/* Cuplikan Pesan Terakhir */}
                  <div className="mt-3 p-3 rounded-xl bg-cream border border-cream-dark text-xs text-slate-700 flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {item.last_message_id ? (
                        <p className="line-clamp-2 leading-relaxed">
                          <span className="font-bold text-navy">
                            {isFromMe ? t('consultant_inbox.you') : item.last_message_sender_name || item.client_name}:{' '}
                          </span>
                          <span>{item.last_message_body}</span>
                          {item.last_message_has_attachment && (
                            <span className="inline-flex items-center gap-1 ml-2 text-teal-dark font-semibold">
                              <Paperclip className="w-3 h-3" aria-hidden="true" />
                              <span>{t('consultant_inbox.attachment')}</span>
                            </span>
                          )}
                        </p>
                      ) : (
                        <p className="text-slate-500 italic">{t('consultant_inbox.no_messages_yet')}</p>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 shrink-0">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      <span>{formatRelative(item.last_activity_at, lang)}</span>
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-end">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-teal-dark group-hover:text-navy transition-colors">
                      <span>{t('consultant_inbox.open_chat')}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

