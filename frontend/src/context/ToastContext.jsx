import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: {
    container: 'bg-white border-emerald-300 text-navy',
    bar:       'bg-emerald-600',
    iconWrap:  'text-emerald-700 bg-emerald-50',
    Icon:      CheckCircle2,
  },
  error: {
    container: 'bg-white border-red-300 text-navy',
    bar:       'bg-red-600',
    iconWrap:  'text-red-700 bg-red-50',
    Icon:      AlertCircle,
  },
  info: {
    container: 'bg-white border-teal/50 text-navy',
    bar:       'bg-teal',
    iconWrap:  'text-teal-dark bg-teal-light',
    Icon:      Info,
  },
};

export function ToastProvider({ children }) {
  const { t } = useTranslation();
  const [items, setItems] = useState([]);
  const timersRef = useRef(new Map());

  const dismiss = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    (type, message, duration = 4200) => {
      if (!message) return;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setItems((prev) => [...prev.slice(-3), { id, type, message }]);
      const timer = setTimeout(() => {
        timersRef.current.delete(id);
        setItems((prev) => prev.filter((item) => item.id !== id));
      }, duration);
      timersRef.current.set(id, timer);
      return id;
    },
    []
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const api = useMemo(
    () => ({
      success: (msg, dur) => push('success', msg, dur),
      error:   (msg, dur) => push('error', msg, dur ?? 5200),
      info:    (msg, dur) => push('info', msg, dur),
      dismiss,
    }),
    [push, dismiss]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}

      {/* Toast stack di kanan atas di bawah navbar agar tidak menimpa tombol WhatsApp */}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="fixed top-20 right-4 sm:right-6 z-50 flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      >
        {items.map((item) => {
          const style = TOAST_STYLES[item.type] || TOAST_STYLES.info;
          const IconComponent = style.Icon;
          return (
            <div
              key={item.id}
              role={item.type === 'error' ? 'alert' : 'status'}
              className={`pointer-events-auto relative overflow-hidden flex items-start gap-3 rounded-xl border shadow-lg px-3.5 py-3 animate-toast-in ${style.container}`}
            >
              <span className={`absolute inset-y-0 left-0 w-1 ${style.bar}`} aria-hidden="true" />
              <span className={`mt-0.5 ml-1 p-1 rounded-lg shrink-0 ${style.iconWrap}`}>
                <IconComponent className="w-4 h-4" aria-hidden="true" />
              </span>
              <p className="text-sm font-medium leading-snug text-navy flex-1 break-words">
                {item.message}
              </p>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="text-slate-500 hover:text-navy p-1 -mr-1 -mt-0.5 rounded-md transition-colors duration-150 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal"
                aria-label={t('common.dismiss')}
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      success: () => {},
      error: () => {},
      info: () => {},
      dismiss: () => {},
    };
  }
  return ctx;
}

