import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen bg-cream flex items-center justify-center px-4 pt-16">
      <div className="text-center max-w-md bg-white rounded-2xl border border-slate-200/80 shadow-sm p-8 sm:p-10">
        <div className="font-heading font-extrabold text-7xl sm:text-8xl text-navy/15 mb-3 select-none">404</div>
        <h1 className="font-heading font-bold text-2xl text-navy mb-2.5">{t('common.not_found')}</h1>
        <p className="text-slate-600 text-sm mb-8 leading-relaxed">{t('common.not_found_desc')}</p>
        <Link to="/" className="btn-primary px-7 py-3">
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('common.back_home')}</span>
        </Link>
      </div>
    </div>
  );
}
