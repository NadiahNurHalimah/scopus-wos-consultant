import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function AccessDenied() {
  const { t } = useTranslation();

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl border border-gray-100 shadow-xl p-8 text-center animate-fade-in">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center text-3xl mb-4 border border-rose-100">
          🔒
        </div>
        <h2 className="font-heading font-extrabold text-2xl text-navy">
          {t('access_denied_title', 'Akses Ditolak')}
        </h2>
        <p className="text-gray-500 text-sm mt-3 leading-relaxed">
          {t(
            'access_denied_desc',
            'Anda tidak memiliki izin untuk mengakses detail konsultasi ini. Konsultasi ini telah ditugaskan kepada pembimbing lain atau bukan milik akun Anda.'
          )}
        </p>

        <div className="mt-8">
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center gap-2 w-full px-5 py-3 rounded-xl bg-navy text-white text-sm font-semibold hover:bg-navy/90 transition-colors shadow-sm"
          >
            ← {t('access_denied_back_btn', 'Kembali ke Dashboard')}
          </Link>
        </div>
      </div>
    </div>
  );
}
