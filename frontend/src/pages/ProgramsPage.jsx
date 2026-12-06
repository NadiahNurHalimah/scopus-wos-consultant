import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  ClipboardCheck,
  RefreshCw,
} from 'lucide-react';
import { publicApi } from '../lib/api';
import BatchCard from '../components/BatchCard';
import { BatchListSkeleton } from '../components/Skeletons';

const MODE_FILTERS = [
  { key: 'all',     labelKey: 'programs.filter_all' },
  { key: 'online',  labelKey: 'programs.mode_online' },
  { key: 'offline', labelKey: 'programs.mode_offline' },
  { key: 'hybrid',  labelKey: 'programs.mode_hybrid' },
];

export default function ProgramsPage() {
  const { t } = useTranslation();

  const [mode, setMode] = useState('all');
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadBatches = useCallback(async (selectedMode) => {
    setLoading(true);
    setError(null);
    try {
      const params = selectedMode !== 'all' ? { mode: selectedMode } : {};
      const res = await publicApi.batches.list(params);
      setBatches(res.data || []);
    } catch (err) {
      setError(err.message || t('common.error'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadBatches(mode);
  }, [mode, loadBatches]);

  return (
    <div className="min-h-screen bg-cream">
      {/* Header Band */}
      <section className="bg-gradient-to-br from-navy via-navy-mid to-navy text-white pt-28 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 text-teal-light text-xs font-semibold px-3.5 py-1.5 rounded-full mb-4">
            <CalendarDays className="w-3.5 h-3.5 text-teal" aria-hidden="true" />
            <span>{t('programs.badge')}</span>
          </div>
          <h1 className="font-heading font-extrabold text-3xl sm:text-4xl tracking-tight">
            {t('programs.title')}
          </h1>
          <p className="text-slate-200 text-sm sm:text-base mt-3 max-w-2xl mx-auto leading-relaxed">
            {t('programs.subtitle')}
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-20 space-y-8">
        {/* Filter Mode */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('programs.title')}>
            {MODE_FILTERS.map((f) => {
              const active = mode === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setMode(f.key)}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold min-h-[40px] transition-colors border ${
                    active
                      ? 'bg-navy text-white border-navy shadow-sm'
                      : 'bg-white text-navy border-slate-300 hover:border-teal hover:text-teal-dark'
                  }`}
                >
                  {t(f.labelKey)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Batch Grid */}
        {loading && <BatchListSkeleton count={3} />}

        {!loading && error && (
          <div className="card text-center py-10 border-red-200">
            <AlertCircle className="w-8 h-8 text-red-600 mx-auto mb-3" aria-hidden="true" />
            <p className="text-sm font-semibold text-navy">{error}</p>
            <button
              type="button"
              onClick={() => loadBatches(mode)}
              className="btn-secondary mt-4 !text-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('common.retry')}</span>
            </button>
          </div>
        )}

        {!loading && !error && batches.length === 0 && (
          <div className="card text-center py-12">
            <CalendarDays className="w-10 h-10 text-teal-dark mx-auto mb-3" aria-hidden="true" />
            <p className="text-sm text-slate-600 font-medium">{t('programs.empty')}</p>
          </div>
        )}

        {!loading && !error && batches.length > 0 && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {batches.map((batch) => (
              <BatchCard key={batch.id} batch={batch} />
            ))}
          </div>
        )}

        {/* Banner CTA Diagnosa Gratis (1 tombol emas tunggal di halaman ini) */}
        <div className="rounded-2xl bg-gradient-to-r from-navy via-navy-mid to-navy text-white p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 shadow-lg">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-teal-light text-xs font-semibold">
              <ClipboardCheck className="w-4 h-4 text-teal" aria-hidden="true" />
              <span>{t('diagnosis.badge')}</span>
            </div>
            <h2 className="font-heading font-bold text-xl sm:text-2xl">
              {t('diagnosis.title')}
            </h2>
            <p className="text-sm text-slate-200 leading-relaxed">
              {t('diagnosis.subtitle')}
            </p>
          </div>
          <Link to="/diagnosa" className="btn-gold whitespace-nowrap shrink-0">
            <span>{t('nav.free_diagnosis')}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}

