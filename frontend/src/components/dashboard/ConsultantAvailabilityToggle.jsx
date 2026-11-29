import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

export default function ConsultantAvailabilityToggle() {
  const { t } = useTranslation();
  
  // Baca status awal dari localStorage (fallback: available)
  const [isAvailable, setIsAvailable] = useState(() => {
    const saved = localStorage.getItem('sa_consultant_availability');
    return saved !== null ? saved === 'true' : true;
  });

  useEffect(() => {
    localStorage.setItem('sa_consultant_availability', String(isAvailable));
    /*
      TODO (Backend Integration):
      Kirim perubahan ketersediaan konsultan ke backend ketika endpoint tersedia:
      PATCH /api/users/availability { is_available: isAvailable }
    */
  }, [isAvailable]);

  return (
    <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-gray-200/80 shadow-sm">
      <span className="text-xs font-semibold text-gray-500 hidden sm:inline">
        {t('consultant.availability_title')}:
      </span>
      <button
        type="button"
        onClick={() => setIsAvailable((prev) => !prev)}
        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all shadow-sm ${
          isAvailable
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
            : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
        }`}
        title="Klik untuk mengubah status ketersediaan konsultasi"
      >
        <span
          className={`w-2 h-2 rounded-full ${
            isAvailable ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
          }`}
        />
        <span>
          {isAvailable
            ? t('consultant.status_available')
            : t('consultant.status_busy')}
        </span>
      </button>
    </div>
  );
}
