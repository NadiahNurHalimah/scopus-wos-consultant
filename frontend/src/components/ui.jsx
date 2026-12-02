import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileEdit,
  RotateCcw,
  Search,
  Send,
  X,
  XCircle,
} from 'lucide-react';

// Spinner loading indicator (untuk aksi tombol / fallback Suspense)
export function Spinner({ size = 'md', className = '' }) {
  const sizes = {
    sm: 'h-4 w-4 border-2',
    md: 'h-8 w-8 border-[3px]',
    lg: 'h-10 w-10 border-4',
  };
  return (
    <span
      className={`inline-block animate-spin rounded-full border-slate-400/35 border-t-current shrink-0 ${sizes[size] || sizes.md} ${className}`}
      role="status"
      aria-label="Memuat"
    />
  );
}

// Full-page loading (hanya dipakai untuk guard auth & Suspense route)
export function PageSpinner() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-cream text-navy">
      <Spinner size="lg" />
    </div>
  );
}

// Empty state
export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 px-6 text-center bg-white rounded-2xl border border-slate-200/80 shadow-sm">
      {icon && (
        <div className="w-14 h-14 rounded-2xl bg-teal-light text-teal-dark flex items-center justify-center mb-4">
          {icon}
        </div>
      )}
      <h3 className="font-heading font-bold text-lg text-navy mb-1.5">{title}</h3>
      {description && <p className="text-slate-600 text-sm max-w-sm mb-6 leading-relaxed">{description}</p>}
      {action}
    </div>
  );
}

// Error box
export function ErrorBox({ message, onRetry }) {
  const { t } = useTranslation();
  return (
    <div
      role="alert"
      className="rounded-xl bg-red-50 border border-red-200 p-4 sm:p-5 flex flex-col sm:flex-row items-start gap-3"
    >
      <span className="p-1.5 rounded-lg bg-red-100 text-red-700 shrink-0">
        <AlertTriangle className="w-5 h-5" aria-hidden="true" />
      </span>
      <div className="flex-1">
        <p className="text-red-800 text-sm font-medium">{message}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 text-sm font-semibold text-red-700 underline underline-offset-2 hover:text-red-900 transition-colors duration-150"
          >
            {t('common.retry')}
          </button>
        )}
      </div>
    </div>
  );
}

// Status badge konsultasi (warna semantik + ikon kecil, kontras >= 4.5:1)
const STATUS_CONFIG = {
  submitted: {
    classes: 'bg-sky-50 text-sky-800 border-sky-200',
    Icon: Send,
  },
  awaiting_payment: {
    classes: 'bg-amber-50 text-amber-900 border-amber-300',
    Icon: Clock,
  },
  in_review: {
    classes: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    Icon: Search,
  },
  in_progress: {
    classes: 'bg-teal-light text-teal-dark border-teal/40',
    Icon: FileEdit,
  },
  revision: {
    classes: 'bg-orange-50 text-orange-900 border-orange-300',
    Icon: RotateCcw,
  },
  completed: {
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    Icon: CheckCircle2,
  },
  cancelled: {
    classes: 'bg-red-50 text-red-800 border-red-200',
    Icon: XCircle,
  },
};

export function StatusBadge({ status, label }) {
  const cfg = STATUS_CONFIG[status] || {
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    Icon: Clock,
  };
  const IconComp = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${cfg.classes}`}
    >
      <IconComp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label || status}</span>
    </span>
  );
}

const PAYMENT_CONFIG = {
  pending: {
    classes: 'bg-amber-50 text-amber-900 border-amber-300',
    Icon: Clock,
  },
  paid: {
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    Icon: CheckCircle2,
  },
  rejected: {
    classes: 'bg-red-50 text-red-800 border-red-200',
    Icon: XCircle,
  },
};

export function PaymentStatusBadge({ status, label }) {
  const cfg = PAYMENT_CONFIG[status] || {
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    Icon: Clock,
  };
  const IconComp = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${cfg.classes}`}
    >
      <IconComp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label || status}</span>
    </span>
  );
}

// Card component
export function Card({ children, className = '' }) {
  return (
    <div className={`card ${className}`}>
      {children}
    </div>
  );
}

// Button
export function Button({ variant = 'primary', className = '', children, ...props }) {
  const variants = {
    primary:       'btn-primary',
    secondary:     'btn-secondary',
    'outline-white': 'btn-outline-white',
    gold:          'btn-gold',
    danger:        'btn-danger',
  };
  return (
    <button className={`${variants[variant] || 'btn-primary'} ${className}`} {...props}>
      {children}
    </button>
  );
}

<<<<<<< Updated upstream
// Input
export function Input({ label, id, error, className = '', rightElement, required, ...props }) {
  const isRequired = required || props.required;
=======
// Input dengan garis fokus teal & pesan error di bawah kolom
export function Input({ label, id, error, className = '', rightElement, ...props }) {
  const errorId = id ? `${id}-error` : undefined;
>>>>>>> Stashed changes
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="label flex items-center gap-1">
          <span>{label}</span>
          {isRequired && <span className="text-red-500 font-bold text-sm leading-none">*</span>}
        </label>
      )}
      <div className="relative flex items-center">
        <input
          id={id}
<<<<<<< Updated upstream
          required={isRequired}
          className={`input ${rightElement ? 'pr-11' : ''} ${error ? 'border-red-500 focus:ring-red-500' : ''} ${className}`}
=======
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error && errorId ? errorId : undefined}
          className={`input ${rightElement ? 'pr-11' : ''} ${
            error ? 'border-red-500 focus:border-red-600 focus:ring-red-500/25' : ''
          } ${className}`}
>>>>>>> Stashed changes
          {...props}
        />
        {rightElement && (
          <div className="absolute right-2.5 flex items-center">
            {rightElement}
          </div>
        )}
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

<<<<<<< Updated upstream
// Select
export function Select({ label, id, error, children, className = '', required, ...props }) {
  const isRequired = required || props.required;
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="label flex items-center gap-1">
          <span>{label}</span>
          {isRequired && <span className="text-red-500 font-bold text-sm leading-none">*</span>}
        </label>
      )}
      <select
        id={id}
        required={isRequired}
        className={`input appearance-none ${error ? 'border-red-500 focus:ring-red-500' : ''} ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
=======
// Select dengan ikon chevron & garis fokus teal
export function Select({ label, id, error, children, className = '', ...props }) {
  const errorId = id ? `${id}-error` : undefined;
  return (
    <div className="w-full">
      {label && <label htmlFor={id} className="label">{label}</label>}
      <div className="relative">
        <select
          id={id}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error && errorId ? errorId : undefined}
          className={`input appearance-none pr-10 ${
            error ? 'border-red-500 focus:border-red-600 focus:ring-red-500/25' : ''
          } ${className}`}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600"
          aria-hidden="true"
        />
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
>>>>>>> Stashed changes
    </div>
  );
}

<<<<<<< Updated upstream
// Textarea
export function Textarea({ label, id, error, className = '', required, ...props }) {
  const isRequired = required || props.required;
=======
// Textarea dengan garis fokus teal & pesan error di bawah kolom
export function Textarea({ label, id, error, className = '', ...props }) {
  const errorId = id ? `${id}-error` : undefined;
>>>>>>> Stashed changes
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="label flex items-center gap-1">
          <span>{label}</span>
          {isRequired && <span className="text-red-500 font-bold text-sm leading-none">*</span>}
        </label>
      )}
      <textarea
        id={id}
<<<<<<< Updated upstream
        required={isRequired}
        className={`input resize-y min-h-[90px] ${error ? 'border-red-500 focus:ring-red-500' : ''} ${className}`}
=======
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error && errorId ? errorId : undefined}
        className={`input resize-y min-h-[90px] ${
          error ? 'border-red-500 focus:border-red-600 focus:ring-red-500/25' : ''
        } ${className}`}
>>>>>>> Stashed changes
        {...props}
      />
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

// Modal dialog
export function Modal({ open, title, children, onClose, maxWidth = 'max-w-md' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-navy/60 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative bg-white rounded-2xl shadow-2xl border border-slate-200/80 w-full ${maxWidth} p-6 animate-fade-in max-h-[90vh] overflow-y-auto`}>
        <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
          <h2 className="font-heading font-bold text-lg text-navy">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="text-slate-500 hover:text-navy hover:bg-slate-100 rounded-lg transition-colors duration-150 min-h-[40px] min-w-[40px] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
