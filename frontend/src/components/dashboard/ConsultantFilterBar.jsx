import { useTranslation } from 'react-i18next';
import { Input, Select } from '../ui';

export default function ConsultantFilterBar({
  tabs,
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  services,
  selectedService,
  onServiceChange,
  sortBy,
  onSortChange,
}) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.slice(0, 2) || 'id';

  return (
    <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200/80 shadow-sm space-y-3">
      {/* Baris 1: Status Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-thin">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onTabChange(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                isActive
                  ? 'bg-navy text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-navy'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                  isActive
                    ? 'bg-white/25 text-white'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Baris 2: Controls (Search, Service Filter, Sorting) */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-2 border-t border-slate-200/80">
        {/* Search Input */}
        <div className="flex-1 min-w-[200px]">
          <Input
            id="consultant_search"
            type="text"
            placeholder={t('dashboard.search_placeholder')}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="!py-1.5 text-xs"
          />
        </div>

        {/* Dropdown Jenis Layanan */}
        <div className="w-full sm:w-48 shrink-0">
          <Select
            id="consultant_service_filter"
            value={selectedService}
            onChange={(e) => onServiceChange(e.target.value)}
            className="!py-1.5 text-xs"
          >
            <option value="">{t('consultant.filter_service')}</option>
            {services.map((svc) => (
              <option key={svc.id} value={svc.id}>
                {lang === 'en' ? svc.name_en || svc.name_id : svc.name_id}
              </option>
            ))}
          </Select>
        </div>

        {/* Dropdown Sorting */}
        <div className="w-full sm:w-44 shrink-0 flex items-center gap-1.5">
          <span className="text-[11px] text-slate-600 font-semibold uppercase shrink-0 hidden md:inline">
            {t('consultant.sort_label')}:
          </span>
          <Select
            id="consultant_sort_by"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            className="!py-1.5 text-xs"
          >
            <option value="newest">{t('consultant.sort_newest')}</option>
            <option value="deadline">{t('consultant.sort_deadline')}</option>
          </Select>
        </div>
      </div>
    </div>
  );
}
