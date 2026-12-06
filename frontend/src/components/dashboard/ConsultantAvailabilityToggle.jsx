import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { auth as authApi, ApiError } from '../../lib/api';

export default function ConsultantAvailabilityToggle() {
  const { t } = useTranslation();
  const { user, updateUser } = useAuth();
  const toast = useToast();

  const [isAvailable, setIsAvailable] = useState(
    user?.is_available !== undefined ? Boolean(user.is_available) : true
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user?.is_available !== undefined) {
      setIsAvailable(Boolean(user.is_available));
    }
  }, [user?.is_available]);

  async function handleToggle() {
    const nextVal = !isAvailable;
    setSaving(true);
    try {
      const res = await authApi.updateProfile({ is_available: nextVal });
      setIsAvailable(nextVal);
      if (res.user) updateUser(res.user);
      toast.success(t('consultant_schedule.toggle_success'));
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200/80 shadow-sm">
      <span className="text-xs font-semibold text-slate-600 hidden sm:inline">
        {t('consultant.availability_title')}:
      </span>
      <button
        type="button"
        disabled={saving}
        onClick={handleToggle}
        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all shadow-sm disabled:opacity-60 ${
          isAvailable
            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
            : 'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100'
        }`}
        title={t('consultant_schedule.availability_desc')}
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
