import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Lock } from 'lucide-react';

export default function AccessDenied() {
  const { t } = useTranslation();

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200/80 shadow-xl p-8 text-center animate-fade-in">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-50 text-rose-700 flex items-center justify-center mb-4 border border-rose-200">
          <Lock className="w-7 h-7" aria-hidden="true" />
        </div>
        <h2 className="font-heading font-extrabold text-2xl text-navy">
          {t('consultation.access_denied_title', 'Akses Ditolak')}
        </h2>
        <p className="text-slate-600 text-sm mt-3 leading-relaxed">
          {t(
            'consultation.access_denied_desc',
            'Anda tidak memiliki izin untuk mengakses detail konsultasi ini. Konsultasi ini telah ditugaskan kepada pembimbing lain atau bukan milik akun Anda.'
          )}
        </p>

        <div className="mt-8">
          <Link
            to="/dashboard"
            className="btn-primary w-full"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('access_denied_back_btn', 'Kembali ke Dashboard')}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
