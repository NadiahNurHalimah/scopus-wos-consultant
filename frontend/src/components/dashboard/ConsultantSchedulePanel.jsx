import { useTranslation } from 'react-i18next';

export default function ConsultantSchedulePanel({ schedules = [] }) {
  const { t } = useTranslation();

  return (
    <div className="card !p-4 bg-white border border-gray-100 shadow-sm">
      <div className="flex items-center justify-between mb-3.5 pb-2 border-b border-gray-100">
        <h3 className="font-heading font-bold text-sm text-navy flex items-center gap-2">
          <span>🗓️</span>
          <span>{t('consultant.upcoming_schedules')}</span>
        </h3>
        <span className="text-[10px] text-navy/70 bg-navy/5 font-semibold px-2 py-0.5 rounded">
          Sesi
        </span>
      </div>

      {/* 
        TODO (Backend Integration):
        Integrasikan dengan tabel / endpoint `schedules` saat backend endpoint sudah siap:
        GET /api/consultant/schedules
      */}
      {schedules && schedules.length > 0 ? (
        <ul className="space-y-2.5">
          {schedules.map((sc, idx) => (
            <li
              key={sc.id || idx}
              className="p-2.5 rounded-lg bg-gray-50 border border-gray-100 text-xs flex items-center justify-between"
            >
              <div>
                <p className="font-semibold text-gray-800">{sc.title}</p>
                <p className="text-gray-500 text-[11px]">{sc.client_name}</p>
              </div>
              <span className="font-mono text-[11px] text-gold font-bold">
                {sc.time}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="py-4 text-center">
          <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-navy/5 text-navy flex items-center justify-center text-lg">
            📅
          </div>
          <p className="text-xs text-gray-600 font-medium">
            {t('consultant.no_schedules')}
          </p>
          <p className="text-[11px] text-gray-400 mt-1 max-w-xs mx-auto">
            {t('consultant.schedule_todo_notice')}
          </p>
        </div>
      )}
    </div>
  );
}
