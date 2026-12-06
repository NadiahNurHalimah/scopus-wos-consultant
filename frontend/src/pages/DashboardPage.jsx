import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  BookMarked,
  Briefcase,
  Building2,
  CalendarDays,
  Check,
  ClipboardCheck,
  Clock,
  CreditCard,
  Crown,
  Download,
  Eye,
  FileDown,
  FileSearch,
  FileText,
  FlaskConical,
  GraduationCap,
  Info,
  MapPin,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Settings,
  Target,
  Trash2,
  User,
  Video,
  X,
  GraduationCap as ClientGraduationIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  consultations as consultApi,
  services as servicesApi,
  payments as paymentApi,
  settings as settingsApi,
  admin as adminApi,
  clientApi,
  publicApi,
  ApiError,
} from '../lib/api';
import {
  Spinner,
  EmptyState,
  ErrorBox,
  StatusBadge,
  PaymentStatusBadge,
  Button,
  Select,
  Input,
  Textarea,
  Modal,
} from '../components/ui';
import ConsultantDashboardView from '../components/dashboard/ConsultantDashboardView';
import AdminBatchesTab from '../components/dashboard/AdminBatchesTab';
import AdminLeadsTab from '../components/dashboard/AdminLeadsTab';
import AdminCmsTab from '../components/dashboard/AdminCmsTab';
import ExportCsvButton from '../components/dashboard/ExportCsvButton';
import {
  ClientArticlesSection,
  ClientEmptyConsultationShowcase,
  ExploreProgramsTab,
  MyClassesTab,
  QuickEnrollModal,
} from '../components/dashboard/ClientPortalSections';
import {
  AdminServicesSkeleton,
  ConsultationListSkeleton,
  DashboardSummarySkeleton,
  SettingsFormSkeleton,
} from '../components/Skeletons';
import CountUp from '../components/CountUp';

// ─── Status label helper ───────────────────────────────────────────────────────
function useStatusLabel() {
  const { t } = useTranslation();
  return (status) => t(`status.${status}`, { defaultValue: status });
}

function formatDate(d) {
  if (!d) return '-';
  return new Date(d).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatCurrency(num) {
  if (num === null || num === undefined) return '-';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(num);
}

// ─── New Consultation Modal (Client) ──────────────────────────────────────────
function NewConsultationModal({ open, onClose, onCreated }) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const toast = useToast();
  const lang = i18n.language?.slice(0, 2) || 'id';

  const [services, setServices] = useState([]);
  const [consultOptions, setConsultOptions] = useState({
    offline_office_location: '',
    session_hours: '',
    session_duration: '',
    consultants: [],
  });
  const [form, setForm] = useState({
    service_id: '',
    manuscript_title: '',
    field: '',
    target_index: '',
    target_quartile: '',
    target_journal: '',
    consultation_mode: 'async',
    preferred_consultant_id: '',
    session_date: '',
    session_time: '',
    mask_title_public: true,
    notes: '',
  });
  const [errors, setErrors] = useState({});
  const [apiErr, setApiErr] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      servicesApi
        .list()
        .then((d) => setServices(d.data || []))
        .catch(() => { });

      settingsApi
        .consultationOptions()
        .then((res) => {
          if (res.data) setConsultOptions(res.data);
        })
        .catch(() => { });

      // Auto pre-fill dari profil pengguna
      if (user) {
        setForm((f) => ({
          ...f,
          field: f.field || user.research_field || '',
        }));
      }
    }
  }, [open, user]);

  function change(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((er) => {
      const c = { ...er };
      delete c[name];
      return c;
    });
    setApiErr('');
  }

  function validate() {
    const errs = {};
    if (!form.service_id) errs.service_id = t('consultation.service_required');
    if (!form.manuscript_title.trim()) errs.manuscript_title = t('consultation.title_required');
    else if (form.manuscript_title.trim().length < 5)
      errs.manuscript_title = t('consultation.title_min');
    if (form.consultation_mode !== 'async') {
      if (!form.session_date) errs.session_date = t('session.date_required');
      if (!form.session_time) errs.session_time = t('session.time_required');
    }
    return errs;
  }

  async function submit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }

    setLoading(true);
    try {
      const isSync = form.consultation_mode !== 'async';
      const payload = {
        service_id: Number(form.service_id),
        manuscript_title: form.manuscript_title.trim(),
        field: form.field || undefined,
        target_index: form.target_index || undefined,
        target_quartile: form.target_quartile || undefined,
        target_journal: form.target_journal.trim() || undefined,
        consultation_mode: form.consultation_mode,
        preferred_consultant_id:
          isSync && form.preferred_consultant_id
            ? Number(form.preferred_consultant_id)
            : undefined,
        requested_session_at:
          isSync && form.session_date && form.session_time
            ? `${form.session_date} ${form.session_time}:00`
            : undefined,
        mask_title_public: form.mask_title_public,
        notes: form.notes || undefined,
      };
      const data = await consultApi.create(payload);
      toast.success(t('consultation.success'));
      onCreated(data.data);
      onClose();
      setForm({
        service_id: '',
        manuscript_title: '',
        field: '',
        target_index: '',
        target_quartile: '',
        target_journal: '',
        consultation_mode: 'async',
        preferred_consultant_id: '',
        session_date: '',
        session_time: '',
        mask_title_public: true,
        notes: '',
      });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common.error');
      setApiErr(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  const selectedService = services.find((s) => s.id === Number(form.service_id));

  return (
    <Modal open={open} title={t('consultation.title')} onClose={onClose} maxWidth="max-w-lg">
      {apiErr && (
        <div role="alert" className="mb-3 bg-red-50 border border-red-200 text-red-800 rounded-lg px-3.5 py-2.5 text-sm font-medium">
          {apiErr}
        </div>
      )}

      {/* Profile info preview */}
      {user && (
        <div className="bg-cream border border-slate-200 rounded-xl p-3.5 text-xs text-navy space-y-1.5 mb-4">
          <p className="font-semibold text-navy flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-teal-dark" aria-hidden="true" />
            <span>Data Pengusul (Profil Anda):</span>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-slate-600 pt-1">
            <p><span className="text-slate-600">Nama:</span> <span className="font-semibold text-navy">{user.name}</span></p>
            <p><span className="text-slate-600">WhatsApp:</span> <span className="font-semibold text-navy">{user.whatsapp || '-'}</span></p>
            <p className="sm:col-span-2"><span className="text-slate-600">Institusi:</span> <span className="font-semibold text-navy">{user.institution || '-'}</span></p>
          </div>
        </div>
      )}

      <form onSubmit={submit} noValidate className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
        <Select
          id="service_id"
          name="service_id"
          label={t('consultation.service')}
          value={form.service_id}
          onChange={change}
          error={errors.service_id}
          required
        >
          <option value="">{t('consultation.service_placeholder')}</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {lang === 'en' ? s.name_en : s.name_id}
            </option>
          ))}
        </Select>

        {/* Selected Service Price & Summary */}
        {selectedService && (
          <div className="bg-teal-light/70 border border-teal/35 rounded-xl p-3.5 space-y-1.5 animate-fade-in">
            <div className="flex items-center justify-between gap-2">
              <p className="font-heading font-bold text-navy text-sm">
                {lang === 'en' ? selectedService.name_en : selectedService.name_id}
              </p>
              <p className="font-extrabold text-teal-dark text-base shrink-0">
                {formatCurrency(selectedService.price)}
              </p>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              {lang === 'en' ? selectedService.description_en : selectedService.description_id}
            </p>
            <p className="text-[11px] text-slate-700 pt-1.5 border-t border-teal/20 flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 text-teal-dark shrink-0 mt-0.5" aria-hidden="true" />
              <span>{t('consultation.payment_note')}</span>
            </p>
          </div>
        )}

        <Input
          id="manuscript_title"
          name="manuscript_title"
          type="text"
          label={t('consultation.manuscript_title')}
          value={form.manuscript_title}
          onChange={change}
          placeholder={t('consultation.manuscript_title_placeholder')}
          error={errors.manuscript_title}
          required
        />

        <Input
          id="field"
          name="field"
          type="text"
          label={`${t('consultation.field')} (opsional)`}
          value={form.field}
          onChange={change}
          placeholder={t('consultation.field_placeholder')}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            id="target_index"
            name="target_index"
            label={t('consultation.target_index')}
            value={form.target_index}
            onChange={change}
          >
            <option value="">{t('consultation.target_index_placeholder')}</option>
            <option value="Scopus">Scopus</option>
            <option value="WoS">Web of Science</option>
            <option value="Scopus & WoS">Scopus & WoS</option>
          </Select>

          <Select
            id="target_quartile"
            name="target_quartile"
            label={t('consultation.target_quartile')}
            value={form.target_quartile}
            onChange={change}
          >
            <option value="">{t('consultation.target_quartile_placeholder')}</option>
            {['Q1', 'Q2', 'Q3', 'Q4'].map((q) => (
              <option key={q} value={q}>
                {q}
              </option>
            ))}
          </Select>
        </div>

        <Input
          id="target_journal"
          name="target_journal"
          type="text"
          label={t('consultation.target_journal')}
          value={form.target_journal}
          onChange={change}
          placeholder={t('consultation.target_journal_placeholder')}
        />

        {/* Mode Konsultasi (Chat, Zoom, Tatap Muka Offline) */}
        <div className="space-y-2">
          <span className="label">{t('session.mode_label')}</span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              { key: 'async', label: t('session.mode_async_short'), desc: t('session.mode_async_hint'), Icon: MessageSquare },
              { key: 'zoom', label: t('session.mode_zoom_short'), desc: t('session.mode_zoom_hint'), Icon: Video },
              { key: 'offline', label: t('session.mode_offline_short'), desc: t('session.mode_offline_hint'), Icon: MapPin },
            ].map(({ key, label, desc, Icon: ModeIcon }) => {
              const active = form.consultation_mode === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setForm((f) => ({ ...f, consultation_mode: key }));
                    setErrors((er) => {
                      const c = { ...er };
                      delete c.session_date;
                      delete c.session_time;
                      return c;
                    });
                  }}
                  aria-pressed={active}
                  className={`text-left p-2.5 rounded-xl border transition-all duration-150 ${
                    active
                      ? 'border-teal bg-teal-light/60 ring-1 ring-teal'
                      : 'border-slate-200 bg-white hover:border-teal/50'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-heading font-bold text-xs text-navy">
                    <ModeIcon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-teal-dark' : 'text-slate-500'}`} aria-hidden="true" />
                    <span>{label}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">{desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {form.consultation_mode !== 'async' && (
          <div className="p-3.5 rounded-xl bg-teal-light/35 border border-teal/30 space-y-3 animate-fade-in">
            <div className="text-xs text-navy space-y-1">
              {consultOptions.session_hours && (
                <p className="flex items-start gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-teal-dark shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong className="font-semibold">{t('session.hours_label')}:</strong>{' '}
                    {consultOptions.session_hours}
                    {consultOptions.session_duration ? ` (${consultOptions.session_duration})` : ''}
                  </span>
                </p>
              )}
              {form.consultation_mode === 'offline' && (
                <p className="flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-teal-dark shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong className="font-semibold">{t('session.office_location_label')}:</strong>{' '}
                    {consultOptions.offline_office_location || t('session.office_location_tbd')}
                  </span>
                </p>
              )}
            </div>

            <Select
              id="preferred_consultant_id"
              name="preferred_consultant_id"
              label={`${t('session.preferred_consultant')} (opsional)`}
              value={form.preferred_consultant_id}
              onChange={change}
            >
              <option value="">{t('session.preferred_any')}</option>
              {(consultOptions.consultants || []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}{c.research_field ? ` — ${c.research_field}` : ''}
                </option>
              ))}
            </Select>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                id="session_date"
                name="session_date"
                type="date"
                min={new Date().toISOString().split('T')[0]}
                label={t('session.requested_date')}
                value={form.session_date}
                onChange={change}
                error={errors.session_date}
                required
              />
              <Input
                id="session_time"
                name="session_time"
                type="time"
                label={t('session.requested_time')}
                value={form.session_time}
                onChange={change}
                error={errors.session_time}
                required
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-600 font-medium">{t('session.quick_times')}:</span>
              {['09:00', '11:00', '14:00', '16:00', '19:30'].map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => {
                    setForm((f) => ({ ...f, session_time: slot }));
                    setErrors((er) => {
                      const c = { ...er };
                      delete c.session_time;
                      return c;
                    });
                  }}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold border transition-colors ${
                    form.session_time === slot
                      ? 'bg-navy text-white border-navy'
                      : 'bg-white text-navy border-slate-300 hover:border-teal'
                  }`}
                >
                  {slot} WIB
                </button>
              ))}
            </div>

            <p className="text-[11px] text-slate-600 leading-relaxed">
              {t('session.request_note')}
            </p>
          </div>
        )}

        <label className="flex items-start gap-2.5 p-3 rounded-xl bg-cream border border-cream-dark cursor-pointer">
          <input
            type="checkbox"
            checked={form.mask_title_public}
            onChange={(e) => setForm((f) => ({ ...f, mask_title_public: e.target.checked }))}
            className="mt-0.5 rounded border-slate-300 text-teal focus:ring-teal"
          />
          <span className="text-xs text-navy leading-snug">
            <span className="font-semibold block">{t('consultation.mask_title_public')}</span>
            <span className="text-slate-600">{t('consultation.mask_title_public_hint')}</span>
          </span>
        </label>

        <Textarea
          id="notes"
          name="notes"
          label={`${t('consultation.notes')} (opsional)`}
          value={form.notes}
          onChange={change}
          placeholder={t('consultation.notes_placeholder')}
        />

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="primary" className="flex-1" disabled={loading} aria-busy={loading}>
            {loading ? (
              <>
                <Spinner size="sm" />
                <span>{t('consultation.submitting')}</span>
              </>
            ) : (
              t('consultation.submit')
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// ─── Consultation Card ────────────────────────────────────────────────────────
function ConsultationCard({ c, currentUserRole }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.slice(0, 2) || 'id';
  const statusLabel = useStatusLabel();
  const svcName = lang === 'en' ? c.service_name_en : c.service_name_id;

  return (
    <Link
      to={`/dashboard/konsultasi/${c.id}`}
      className="group block card hover:border-teal hover:shadow-md transition-all duration-200 ease-out hover:-translate-y-0.5
                 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-heading font-bold text-navy group-hover:text-teal-dark transition-colors duration-150 text-sm sm:text-base truncate">
              {c.manuscript_title}
            </p>
            {Number(c.unread_count) > 0 && (
              <span className="inline-flex items-center gap-1 bg-gold-light text-navy border border-gold/60 text-[11px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 motion-safe:animate-pulse">
                <MessageSquare className="w-3 h-3 text-navy" aria-hidden="true" />
                <span>{c.unread_count} baru</span>
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-0.5">
            <p className="text-slate-600 font-mono text-xs">{c.code}</p>
            {c.tracking_code && (
              <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-light text-teal-dark border border-teal/25">
                <FileSearch className="w-3 h-3" aria-hidden="true" />
                <span>{c.tracking_code}</span>
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 justify-end shrink-0">
          {c.status === 'awaiting_payment' &&
            Number(c.has_payment_proof) === 1 &&
            c.latest_payment_status === 'pending' && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border bg-sky-50 text-sky-800 border-sky-300 whitespace-nowrap">
                {t('payment.status_awaiting')}
              </span>
            )}
          <StatusBadge status={c.status} label={statusLabel(c.status)} />
        </div>
      </div>

      <div className="mt-3.5 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <Briefcase className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
          <span>{svcName}</span>
        </span>
        {currentUserRole !== 'client' && c.client_name && (
          <span className="inline-flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
            <span>{t('dashboard.client')}: {c.client_name}</span>
          </span>
        )}
        {c.consultant_name && (
          <span className="inline-flex items-center gap-1.5">
            <GraduationCap className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
            <span>{c.consultant_name}</span>
          </span>
        )}
        {c.field && (
          <span className="inline-flex items-center gap-1.5">
            <FlaskConical className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
            <span>{c.field}</span>
          </span>
        )}
        {c.target_index && (
          <span className="inline-flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
            <span>{c.target_index}</span>
          </span>
        )}
        {c.consultation_mode && c.consultation_mode !== 'async' && (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-teal-light/70 text-teal-dark border border-teal/25">
            {c.consultation_mode === 'zoom' ? (
              <Video className="w-3 h-3 shrink-0" aria-hidden="true" />
            ) : (
              <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
            )}
            <span>
              {c.consultation_mode === 'zoom' ? 'Zoom' : 'Offline'}
              {c.scheduled_at || c.requested_session_at
                ? ` · ${formatDate(c.scheduled_at || c.requested_session_at)}`
                : ''}
            </span>
          </span>
        )}
        <span className="ml-auto font-medium text-slate-600">{formatDate(c.created_at)}</span>
      </div>
    </Link>
  );
}

// ─── TAB: Admin Payments Verification ─────────────────────────────────────────
function AdminPaymentsTab({ isOwner = false }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [paymentsList, setPaymentsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [approveTarget, setApproveTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectNote, setRejectNote] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionErr, setActionErr] = useState('');
  const [downloadingId, setDownloadingId] = useState(null);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState(null);

  const loadPayments = useCallback(() => {
    setLoading(true);
    paymentApi
      .list({ status: statusFilter, q: searchQuery })
      .then((res) => {
        setPaymentsList(res.data || []);
        setError('');
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : t('common.error')))
      .finally(() => setLoading(false));
  }, [statusFilter, searchQuery, t]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  async function downloadProof(pId, code) {
    setDownloadingId(pId);
    try {
      const blob = await paymentApi.downloadProof(pId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bukti_transfer_${code || pId}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setDownloadingId(null);
    }
  }

  async function downloadInvoice(pId, code) {
    setDownloadingInvoiceId(pId);
    try {
      const blob = await paymentApi.downloadInvoice(pId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice_${code || pId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(t('docs.invoice_downloaded'));
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setDownloadingInvoiceId(null);
    }
  }

  async function handleApprove() {
    if (!approveTarget) return;
    setActionLoading(true);
    setActionErr('');
    try {
      await paymentApi.update(approveTarget.id, { status: 'paid' });
      toast.success(t('payment.approve_success'));
      setApproveTarget(null);
      loadPayments();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common.error');
      setActionErr(msg);
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleReject(e) {
    e.preventDefault();
    if (!rejectTarget || !rejectNote.trim()) return;
    setActionLoading(true);
    setActionErr('');
    try {
      await paymentApi.update(rejectTarget.id, { status: 'rejected', reject_note: rejectNote.trim() });
      toast.success(t('payment.reject_success'));
      setRejectTarget(null);
      setRejectNote('');
      loadPayments();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common.error');
      setActionErr(msg);
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm">
        <div className="flex flex-wrap gap-1.5">
          {['', 'pending', 'paid', 'rejected'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150 ${statusFilter === st
                  ? 'bg-navy text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-teal-light hover:text-teal-dark'
                }`}
            >
              {st === '' ? t('dashboard.filter_all') : t(`payment.status_${st}`)}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="flex-1 sm:w-64">
            <Input
              id="p_search"
              type="text"
              placeholder={t('dashboard.search_placeholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="!py-2 text-xs"
              rightElement={<Search className="w-4 h-4 text-slate-500 pointer-events-none" aria-hidden="true" />}
            />
          </div>
          <ExportCsvButton type="payments" />
        </div>
      </div>

      {error && <ErrorBox message={error} onRetry={loadPayments} />}

      {loading ? (
        <ConsultationListSkeleton count={4} />
      ) : paymentsList.length === 0 ? (
        <EmptyState
          icon={<CreditCard className="w-7 h-7" aria-hidden="true" />}
          title={t('payment.no_payments')}
        />
      ) : (
        <div className="space-y-3">
          {paymentsList.map((p) => {
            const pDisplayStatus = p.status === 'pending' && p.proof_path ? 'awaiting' : p.status;
            return (
            <div key={p.id} className="card hover:border-teal transition-all duration-200">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-2">
                <div>
                  <span className="font-mono text-xs text-teal-dark font-bold">{p.code}</span>
                  <h3 className="font-heading font-bold text-navy text-sm mt-0.5">{p.manuscript_title}</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {p.client_name} ({p.client_email})
                  </p>
                </div>
                <PaymentStatusBadge status={pDisplayStatus} label={t(`payment.status_${pDisplayStatus}`)} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
                <div>
                  <span className="text-slate-600">{t('payment.total_amount')}: </span>
                  <span className="font-extrabold text-navy text-sm">{formatCurrency(p.amount)}</span>
                  {p.unique_code > 0 && <span className="text-teal-dark font-semibold ml-1 text-xs">(+{p.unique_code})</span>}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => downloadInvoice(p.id, p.consultation_code || p.code)}
                    disabled={downloadingInvoiceId === p.id}
                    className="btn-secondary !py-1.5 !px-3 !text-xs !min-h-[36px]"
                  >
                    {downloadingInvoiceId === p.id ? (
                      <>
                        <Spinner size="sm" />
                        <span>{t('docs.downloading_invoice')}</span>
                      </>
                    ) : (
                      <>
                        <FileDown className="w-3.5 h-3.5 text-teal-dark" aria-hidden="true" />
                        <span>{t('docs.download_invoice')}</span>
                      </>
                    )}
                  </button>

                  {p.proof_path && (
                    <button
                      type="button"
                      onClick={() => downloadProof(p.id, p.code)}
                      disabled={downloadingId === p.id}
                      className="btn-secondary !py-1.5 !px-3 !text-xs !min-h-[36px]"
                    >
                      {downloadingId === p.id ? (
                        <Spinner size="sm" />
                      ) : (
                        <>
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t('payment.download_proof')}</span>
                        </>
                      )}
                    </button>
                  )}

                  {p.status === 'pending' && (
                    isOwner ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-amber-900 bg-amber-50 border border-amber-300 px-2.5 py-1 rounded-full font-semibold">
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t('owner.badge')}</span>
                      </span>
                    ) : (
                      <>
                        <Button
                          variant="primary"
                          className="!py-1.5 !px-3 !text-xs !min-h-[36px]"
                          onClick={() => setApproveTarget(p)}
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t('payment.approve_btn')}</span>
                        </Button>
                        <Button
                          variant="danger"
                          className="!py-1.5 !px-3 !text-xs !min-h-[36px]"
                          onClick={() => { setRejectTarget(p); setRejectNote(''); }}
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t('payment.reject_btn')}</span>
                        </Button>
                      </>
                    )
                  )}
                </div>
              </div>

              {p.reject_note && (
                <p className="mt-2.5 text-xs text-red-800 bg-red-50 border border-red-200 p-2.5 rounded-lg">
                  <span className="font-semibold">{t('payment.reject_reason')}</span> {p.reject_note}
                </p>
              )}
            </div>
            );
          })}
        </div>
      )}

      {/* Modal Confirm Approve */}
      <Modal
        open={Boolean(approveTarget)}
        title={t('payment.verify_title')}
        onClose={() => setApproveTarget(null)}
      >
        <p className="text-slate-600 text-sm mb-4">{t('payment.confirm_approve')}</p>
        {actionErr && <p role="alert" className="text-red-700 text-xs font-medium mb-3">{actionErr}</p>}
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={() => setApproveTarget(null)}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" className="flex-1" onClick={handleApprove} disabled={actionLoading} aria-busy={actionLoading}>
            {actionLoading ? <><Spinner size="sm" /><span>{t('common.loading')}</span></> : t('payment.approve_btn')}
          </Button>
        </div>
      </Modal>

      {/* Modal Reject Prompt */}
      <Modal
        open={Boolean(rejectTarget)}
        title={t('payment.reject_btn')}
        onClose={() => setRejectTarget(null)}
      >
        <form onSubmit={handleReject} className="space-y-4">
          <p className="text-slate-600 text-sm">{t('payment.confirm_reject')}</p>
          <Textarea
            id="reject_note"
            label={t('payment.reject_note_label')}
            value={rejectNote}
            onChange={(e) => setRejectNote(e.target.value)}
            placeholder={t('payment.reject_note_placeholder')}
            error={actionErr}
            required
          />
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => setRejectTarget(null)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="danger" className="flex-1" disabled={!rejectNote.trim() || actionLoading} aria-busy={actionLoading}>
              {actionLoading ? <><Spinner size="sm" /><span>{t('common.loading')}</span></> : t('payment.reject_btn')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ─── TAB: Admin Settings (Rekening Transfer & Sesi Konsultasi) ─────────────────
function AdminSettingsTab({ isOwner = false }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [bank, setBank] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [offlineLocation, setOfflineLocation] = useState('');
  const [sessionHours, setSessionHours] = useState('');
  const [sessionDuration, setSessionDuration] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    settingsApi
      .adminGet()
      .then((res) => {
        const s = res.settings || {};
        setBank(s.payment_bank || '');
        setAccountNumber(s.payment_account_number || '');
        setAccountName(s.payment_account_name || '');
        setOfflineLocation(s.offline_office_location || '');
        setSessionHours(s.consultation_session_hours || '');
        setSessionDuration(s.consultation_session_duration || '');
      })
      .catch((e) => setErr(e instanceof ApiError ? e.message : t('common.error')))
      .finally(() => setLoading(false));
  }, [t]);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setErr('');
    try {
      await settingsApi.adminUpdate({
        payment_bank: bank.trim(),
        payment_account_number: accountNumber.trim(),
        payment_account_name: accountName.trim(),
        offline_office_location: offlineLocation.trim(),
        consultation_session_hours: sessionHours.trim(),
        consultation_session_duration: sessionDuration.trim(),
      });
      setMsg(t('admin.settings_saved'));
      toast.success(t('admin.settings_saved'));
    } catch (e) {
      const m = e instanceof ApiError ? e.message : t('common.error');
      setErr(m);
      toast.error(m);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <SettingsFormSkeleton />;

  return (
    <div className="card max-w-xl mx-auto space-y-5">
      <div>
        <h2 className="font-heading font-bold text-navy text-lg">{t('admin.settings_title')}</h2>
        <p className="text-slate-600 text-xs mt-1">{t('admin.settings_desc')}</p>
      </div>

      {msg && (
        <p className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-3 rounded-lg font-medium">
          {msg}
        </p>
      )}
      {err && (
        <p role="alert" className="bg-red-50 border border-red-200 text-red-800 text-xs p-3 rounded-lg font-medium">
          {err}
        </p>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        <Input
          id="p_bank"
          label={t('admin.bank_name')}
          value={bank}
          onChange={(e) => setBank(e.target.value)}
          placeholder={t('admin.bank_placeholder')}
          disabled={isOwner}
          required
        />
        <Input
          id="p_acc_no"
          label={t('admin.account_number')}
          value={accountNumber}
          onChange={(e) => setAccountNumber(e.target.value)}
          placeholder={t('admin.account_number_placeholder')}
          disabled={isOwner}
          required
        />
        <Input
          id="p_acc_name"
          label={t('admin.account_name')}
          value={accountName}
          onChange={(e) => setAccountName(e.target.value)}
          placeholder={t('admin.account_name_placeholder')}
          disabled={isOwner}
          required
        />

        <div className="pt-4 border-t border-slate-200 space-y-4">
          <div>
            <h3 className="font-heading font-bold text-navy text-base flex items-center gap-2">
              <MapPin className="w-4 h-4 text-teal-dark shrink-0" aria-hidden="true" />
              <span>{t('admin.session_settings_title')}</span>
            </h3>
            <p className="text-slate-600 text-xs mt-0.5">{t('admin.session_settings_desc')}</p>
          </div>

          <Textarea
            id="s_offline_loc"
            label={t('admin.offline_location_label')}
            value={offlineLocation}
            onChange={(e) => setOfflineLocation(e.target.value)}
            placeholder={t('admin.offline_location_placeholder')}
            disabled={isOwner}
            className="!min-h-[76px]"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              id="s_hours"
              label={t('admin.session_hours_label')}
              value={sessionHours}
              onChange={(e) => setSessionHours(e.target.value)}
              placeholder={t('admin.session_hours_placeholder')}
              disabled={isOwner}
            />
            <Input
              id="s_duration"
              label={t('admin.session_duration_label')}
              value={sessionDuration}
              onChange={(e) => setSessionDuration(e.target.value)}
              placeholder={t('admin.session_duration_placeholder')}
              disabled={isOwner}
            />
          </div>
        </div>
        {isOwner ? (
          <p className="flex items-center justify-center gap-1.5 text-xs text-amber-900 bg-amber-50 p-2.5 rounded-lg border border-amber-200 font-medium">
            <Crown className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('owner.readonly_notice')}</span>
          </p>
        ) : (
          <Button type="submit" variant="primary" disabled={saving} aria-busy={saving} className="w-full !py-2.5">
            {saving ? <><Spinner size="sm" /><span>{t('common.loading')}</span></> : t('admin.save_settings')}
          </Button>
        )}
      </form>
    </div>
  );
}

// ─── TAB: Admin Manage Services ───────────────────────────────────────────────
function AdminServicesTab({ isOwner = false }) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const lang = i18n.language?.slice(0, 2) || 'id';

  const [servicesList, setServicesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [form, setForm] = useState({
    name_id: '',
    name_en: '',
    description_id: '',
    description_en: '',
    price: '',
    is_active: 1,
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formErr, setFormErr] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const loadServices = useCallback(() => {
    setLoading(true);
    adminApi.services
      .list()
      .then((res) => {
        setServicesList(res.data || []);
        setError('');
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : t('common.error')))
      .finally(() => setLoading(false));
  }, [t]);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  function openCreate() {
    setEditingService(null);
    setForm({
      name_id: '',
      name_en: '',
      description_id: '',
      description_en: '',
      price: '',
      is_active: 1,
    });
    setFormErr('');
    setEditModalOpen(true);
  }

  function openEdit(s) {
    setEditingService(s);
    setForm({
      name_id: s.name_id || '',
      name_en: s.name_en || '',
      description_id: s.description_id || '',
      description_en: s.description_en || '',
      price: s.price || '',
      is_active: s.is_active !== undefined ? s.is_active : 1,
    });
    setFormErr('');
    setEditModalOpen(true);
  }

  async function handleSaveService(e) {
    e.preventDefault();
    setFormLoading(true);
    setFormErr('');

    try {
      const payload = {
        name_id: form.name_id.trim(),
        name_en: form.name_en.trim(),
        description_id: form.description_id.trim(),
        description_en: form.description_en.trim(),
        price: Number(form.price),
        is_active: Number(form.is_active),
      };

      if (editingService) {
        await adminApi.services.update(editingService.id, payload);
      } else {
        await adminApi.services.create(payload);
      }
      toast.success(t('admin.service_saved'));
      setEditModalOpen(false);
      loadServices();
    } catch (e) {
      const m = e instanceof ApiError ? e.message : t('common.error');
      setFormErr(m);
      toast.error(m);
    } finally {
      setFormLoading(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await adminApi.services.delete(deleteTarget.id);
      toast.success(t('admin.service_deleted'));
      setDeleteTarget(null);
      loadServices();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setDeleteLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm">
        <div>
          <h2 className="font-heading font-bold text-navy text-base">{t('admin.services_title')}</h2>
          <p className="text-slate-600 text-xs mt-0.5">{t('admin.services_desc')}</p>
        </div>
        {!isOwner && (
          <Button variant="gold" onClick={openCreate} className="!py-2 !px-3.5 !text-xs !min-h-[38px]">
            {t('admin.add_service')}
          </Button>
        )}
      </div>

      {error && <ErrorBox message={error} onRetry={loadServices} />}

      {loading ? (
        <AdminServicesSkeleton count={4} />
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {servicesList.map((s) => (
            <div
              key={s.id}
              className="card flex flex-col justify-between hover:border-teal hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="font-heading font-bold text-navy text-sm">
                    {lang === 'en' ? s.name_en : s.name_id}
                  </h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${s.is_active
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                  >
                    {s.is_active ? t('admin.service_active') : t('admin.service_inactive')}
                  </span>
                </div>
                <p className="text-xs text-slate-600 line-clamp-3 mb-3 leading-relaxed">
                  {lang === 'en' ? s.description_en : s.description_id}
                </p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                <span className="font-extrabold text-teal-dark text-sm">{formatCurrency(s.price)}</span>
                {!isOwner ? (
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => openEdit(s)}
                      className="inline-flex items-center gap-1 text-xs text-navy font-semibold hover:text-teal-dark transition-colors duration-150"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('admin.edit_service')}</span>
                    </button>
                    {s.is_active === 1 && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(s)}
                        className="inline-flex items-center gap-1 text-xs text-red-700 font-semibold hover:text-red-900 transition-colors duration-150"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t('admin.delete_service')}</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] text-amber-900 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full font-semibold">
                    <Eye className="w-3 h-3" aria-hidden="true" />
                    <span>{t('owner.badge')}</span>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Add / Edit Service */}
      <Modal
        open={editModalOpen}
        title={editingService ? t('admin.edit_service') : t('admin.add_service')}
        onClose={() => setEditModalOpen(false)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveService} className="space-y-3">
          <Input
            id="s_name_id"
            label={t('admin.service_name_id')}
            value={form.name_id}
            onChange={(e) => setForm({ ...form, name_id: e.target.value })}
            required
          />
          <Input
            id="s_name_en"
            label={t('admin.service_name_en')}
            value={form.name_en}
            onChange={(e) => setForm({ ...form, name_en: e.target.value })}
            required
          />
          <Textarea
            id="s_desc_id"
            label={t('admin.service_desc_id')}
            value={form.description_id}
            onChange={(e) => setForm({ ...form, description_id: e.target.value })}
            required
          />
          <Textarea
            id="s_desc_en"
            label={t('admin.service_desc_en')}
            value={form.description_en}
            onChange={(e) => setForm({ ...form, description_en: e.target.value })}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              id="s_price"
              type="number"
              min="0"
              label={t('admin.service_price')}
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              required
            />
            <Select
              id="s_active"
              label={t('admin.service_status')}
              value={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: Number(e.target.value) })}
            >
              <option value="1">{t('admin.service_active')}</option>
              <option value="0">{t('admin.service_inactive')}</option>
            </Select>
          </div>

          {formErr && <p role="alert" className="text-red-700 text-xs font-medium">{formErr}</p>}

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => setEditModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="primary" className="flex-1" disabled={formLoading} aria-busy={formLoading}>
              {formLoading ? <><Spinner size="sm" /><span>{t('common.loading')}</span></> : t('common.save')}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Confirm Delete */}
      <Modal
        open={Boolean(deleteTarget)}
        title={t('admin.delete_service')}
        onClose={() => setDeleteTarget(null)}
      >
        <p className="text-slate-600 text-sm mb-4">{t('admin.confirm_delete_service')}</p>
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={() => setDeleteTarget(null)}>
            {t('common.cancel')}
          </Button>
          <Button variant="danger" className="flex-1" onClick={handleDelete} disabled={deleteLoading} aria-busy={deleteLoading}>
            {deleteLoading ? <><Spinner size="sm" /><span>{t('common.loading')}</span></> : t('admin.delete_service')}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

// ─── Dashboard Main Page ──────────────────────────────────────────────────────
export default function DashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const role = user?.role || 'client';

  // Admin active top tab
  const [activeAdminTab, setActiveAdminTab] = useState('consultations');

  // Client portal active tab & data
  const [clientTab, setClientTab] = useState('consultations');
  const [batches, setBatches] = useState([]);
  const [batchesLoading, setBatchesLoading] = useState(false);
  const [batchesErr, setBatchesErr] = useState('');
  const [enrollments, setEnrollments] = useState([]);
  const [enrollPaymentInfo, setEnrollPaymentInfo] = useState(null);
  const [enrollmentsLoading, setEnrollmentsLoading] = useState(false);
  const [enrollmentsErr, setEnrollmentsErr] = useState('');
  const [articles, setArticles] = useState([]);
  const [articlesLoading, setArticlesLoading] = useState(false);
  const [articlesErr, setArticlesErr] = useState('');
  const [quickEnrollBatch, setQuickEnrollBatch] = useState(null);

  // Consultations state
  const [allConsultations, setAllConsultations] = useState([]);
  const [summary, setSummary] = useState(null);
  const [statusTab, setStatusTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showNewModal, setShowNewModal] = useState(false);

  const loadConsultations = useCallback(() => {
    setLoading(true);
    Promise.all([
      consultApi.list({ q: searchQuery }),
      consultApi.summary().catch(() => ({ data: null })),
    ])
      .then(([listRes, sumRes]) => {
        setAllConsultations(listRes.data || []);
        if (sumRes.data) setSummary(sumRes.data);
        setError('');
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : t('common.error')))
      .finally(() => setLoading(false));
  }, [searchQuery, t]);

  useEffect(() => {
    if (activeAdminTab === 'consultations') {
      loadConsultations();
    }
  }, [activeAdminTab, loadConsultations]);

  const loadBatches = useCallback(() => {
    setBatchesLoading(true);
    setBatchesErr('');
    publicApi.batches
      .list({ limit: 12 })
      .then((res) => setBatches(res.data || []))
      .catch((err) => setBatchesErr(err instanceof ApiError ? err.message : t('common.error')))
      .finally(() => setBatchesLoading(false));
  }, [t]);

  const loadEnrollments = useCallback(() => {
    setEnrollmentsLoading(true);
    setEnrollmentsErr('');
    clientApi
      .enrollments()
      .then((res) => {
        setEnrollments(res.data || []);
        if (res.payment_info) setEnrollPaymentInfo(res.payment_info);
      })
      .catch((err) => setEnrollmentsErr(err instanceof ApiError ? err.message : t('common.error')))
      .finally(() => setEnrollmentsLoading(false));
  }, [t]);

  const loadArticles = useCallback(() => {
    setArticlesLoading(true);
    setArticlesErr('');
    publicApi.articles
      .list({ limit: 4 })
      .then((res) => setArticles(res.data || []))
      .catch((err) => setArticlesErr(err instanceof ApiError ? err.message : t('common.error')))
      .finally(() => setArticlesLoading(false));
  }, [t]);

  useEffect(() => {
    if (role !== 'client') return;
    loadBatches();
    loadEnrollments();
    loadArticles();
  }, [role, loadBatches, loadEnrollments, loadArticles]);

  // Tab definitions: Semua, Menunggu pembayaran, Berjalan, Selesai, Dibatalkan
  const STATUS_TABS = useMemo(() => {
    const totalCount = summary?.total || allConsultations.length;
    const waitingPaymentCount =
      (summary?.awaiting_payment || 0) + (summary?.submitted || 0);
    const inProgressCount =
      (summary?.in_progress || 0) +
      (summary?.in_review || 0) +
      (summary?.revision || 0);
    const completedCount = summary?.completed || 0;
    const cancelledCount = summary?.cancelled || 0;

    return [
      { key: 'all', label: t('dashboard.filter_all'), count: totalCount },
      { key: 'waiting_payment', label: t('dashboard.tab_waiting_payment'), count: waitingPaymentCount },
      { key: 'in_progress', label: t('dashboard.tab_in_progress'), count: inProgressCount },
      { key: 'completed', label: t('dashboard.tab_completed'), count: completedCount },
      { key: 'cancelled', label: t('dashboard.tab_cancelled'), count: cancelledCount },
    ];
  }, [summary, allConsultations.length, t]);

  // Filtered consultations based on active statusTab
  const filteredConsultations = useMemo(() => {
    return allConsultations.filter((c) => {
      if (statusTab === 'all') return true;
      if (statusTab === 'waiting_payment') {
        return c.status === 'awaiting_payment' || c.status === 'submitted';
      }
      if (statusTab === 'in_progress') {
        return (
          c.status === 'in_progress' ||
          c.status === 'in_review' ||
          c.status === 'revision'
        );
      }
      if (statusTab === 'completed') return c.status === 'completed';
      if (statusTab === 'cancelled') return c.status === 'cancelled';
      return true;
    });
  }, [allConsultations, statusTab]);

  // 4 Kartu Ringkasan Dashboard Klien (Target K)
  const clientMetrics = useMemo(() => {
    const activeCount = allConsultations.filter(
      (c) => c.status !== 'completed' && c.status !== 'cancelled'
    ).length;

    const unreadMessagesCount = allConsultations.reduce(
      (acc, curr) => acc + Number(curr.unread_count || 0),
      0
    );

    const pendingBillsCount = allConsultations.filter(
      (c) => c.status === 'awaiting_payment' || c.status === 'submitted'
    ).length;

    const latestConsultation =
      allConsultations.length > 0 ? allConsultations[0] : null;

    return {
      activeCount,
      unreadMessagesCount,
      pendingBillsCount,
      latestConsultation,
    };
  }, [allConsultations]);

  // Render Khusus Role PEMBIMBING / KONSULTAN AKADEMIK
  if (role === 'consultant') {
    return (
      <div className="min-h-screen bg-cream pt-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <ConsultantDashboardView user={user} />
        </div>
      </div>
    );
  }

  const adminTabs = [
    { id: 'consultations', label: t('dashboard.tab_consultations'), Icon: FileText },
    { id: 'payments', label: t('dashboard.tab_payments'), Icon: CreditCard },
    { id: 'batches', label: t('dashboard.tab_batches'), Icon: CalendarDays },
    { id: 'leads', label: t('dashboard.tab_leads'), Icon: ClipboardCheck },
    { id: 'cms', label: t('dashboard.tab_cms'), Icon: BookMarked },
    { id: 'settings', label: t('dashboard.tab_settings'), Icon: Building2 },
    { id: 'services', label: t('dashboard.tab_services'), Icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-cream pt-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-heading font-bold text-2xl sm:text-3xl text-navy tracking-tight">
              {t('dashboard.welcome', { name: user?.name?.split(' ')[0] || '' })}
            </h1>
            <p className="text-slate-600 text-sm mt-1">
              {role === 'admin'
                ? 'Portal Manajemen Admin Scientia Advantage'
                : role === 'consultant'
                  ? 'Portal Konsultan Akademik'
                  : role === 'owner'
                    ? t('owner.portal_subtitle')
                    : t('client_portal.subtitle')}
            </p>
          </div>

          {role === 'client' && (
            <Button variant="gold" onClick={() => setShowNewModal(true)}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{t('dashboard.new_consultation')}</span>
            </Button>
          )}
        </div>

        {/* Banner Khusus Mode Pemantauan Owner */}
        {role === 'owner' && (
          <div className="mb-6 rounded-2xl bg-amber-50 border border-amber-300 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center shrink-0">
                <Crown className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-amber-950">{t('owner.banner_title')}</h3>
                <p className="text-xs text-amber-900 mt-0.5">{t('owner.banner_desc')}</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-300 whitespace-nowrap">
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('owner.badge')}</span>
            </span>
          </div>
        )}

        {/* 4 Kartu Ringkasan (dengan ikon & warna aksen, hitung naik dari data nyata) */}
        {loading && allConsultations.length === 0 ? (
          <DashboardSummarySkeleton />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 mb-8">
            {/* Card 1: Konsultasi Aktif */}
            <div className="card !p-4 border-l-4 border-l-teal flex items-center gap-3.5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
              <div className="w-11 h-11 rounded-xl bg-teal-light text-teal-dark flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-slate-600 text-[11px] uppercase tracking-wide font-semibold truncate">
                  {t('dashboard.card_active_consultations')}
                </p>
                <p className="text-navy font-heading font-extrabold text-2xl mt-0.5 leading-none">
                  <CountUp value={clientMetrics.activeCount} />
                </p>
              </div>
            </div>

            {/* Card 2: Pesan Baru */}
            <div className="card !p-4 border-l-4 border-l-navy-mid flex items-center gap-3.5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
              <div className="w-11 h-11 rounded-xl bg-navy/10 text-navy flex items-center justify-center shrink-0">
                <MessageSquare className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-slate-600 text-[11px] uppercase tracking-wide font-semibold truncate">
                  {t('dashboard.card_new_messages')}
                </p>
                <p className="text-navy font-heading font-extrabold text-2xl mt-0.5 leading-none">
                  <CountUp value={clientMetrics.unreadMessagesCount} />
                </p>
              </div>
            </div>

            {/* Card 3: Tagihan Menunggu */}
            <div className="card !p-4 border-l-4 border-l-amber-500 flex items-center gap-3.5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
              <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center shrink-0">
                <CreditCard className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-slate-600 text-[11px] uppercase tracking-wide font-semibold truncate">
                  {t('dashboard.card_pending_bills')}
                </p>
                <p className="text-navy font-heading font-extrabold text-2xl mt-0.5 leading-none">
                  <CountUp value={clientMetrics.pendingBillsCount} />
                </p>
              </div>
            </div>

            {/* Card 4: Status Terakhir */}
            <div className="card !p-4 border-l-4 border-l-emerald-600 flex items-center gap-3.5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-slate-600 text-[11px] uppercase tracking-wide font-semibold truncate">
                  {t('dashboard.card_latest_status')}
                </p>
                {clientMetrics.latestConsultation ? (
                  <div className="mt-1.5 flex items-center">
                    <StatusBadge
                      status={clientMetrics.latestConsultation.status}
                      label={t(`status.${clientMetrics.latestConsultation.status}`)}
                    />
                  </div>
                ) : (
                  <p className="text-sm text-slate-600 mt-1 font-medium">-</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Top Tabs for Client Portal + Workspace */}
        {role === 'client' && (
          <div
            className="flex border-b border-slate-200 mb-6 gap-2 sm:gap-4 overflow-x-auto"
            role="tablist"
            aria-label={t('client_portal.subtitle')}
          >
            {[
              {
                key: 'consultations',
                label: t('client_portal.tab_consultations'),
                count: allConsultations.length,
                icon: <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />,
              },
              {
                key: 'programs',
                label: t('client_portal.tab_explore_programs'),
                count: batches.length,
                icon: <ClientGraduationIcon className="w-4 h-4 shrink-0" aria-hidden="true" />,
              },
              {
                key: 'my_classes',
                label: t('client_portal.tab_my_classes'),
                count: enrollments.length,
                icon: null,
              },
            ].map((tab) => {
              const active = clientTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setClientTab(tab.key)}
                  className={`inline-flex items-center gap-2 whitespace-nowrap px-3.5 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
                    active
                      ? 'border-navy text-navy'
                      : 'border-transparent text-slate-600 hover:text-navy'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.count > 0 && (
                    <span
                      className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-xs font-bold ${
                        active ? 'bg-navy text-white' : 'bg-slate-200/80 text-slate-700'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Top Tabs for Admin & Owner */}
        {(role === 'admin' || role === 'owner') && (
          <div className="flex border-b border-slate-200 mb-6 gap-2 sm:gap-4 overflow-x-auto">
            {adminTabs.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveAdminTab(id)}
                className={`py-3 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors duration-150 ${activeAdminTab === id
                    ? 'border-teal text-navy font-bold'
                    : 'border-transparent text-slate-600 hover:text-navy hover:border-teal/40'
                  }`}
              >
                <Icon className={`w-4 h-4 ${activeAdminTab === id ? 'text-teal-dark' : 'text-slate-500'}`} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        )}

        {/* TAB: Consultations (All roles; Client only when clientTab === 'consultations') */}
        {(role !== 'client' || clientTab === 'consultations') && activeAdminTab === 'consultations' && (
          <div className="space-y-4">
            {/* Status Filter Tabs (Target G) & Search */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200/80 shadow-sm">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {STATUS_TABS.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusTab(tab.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors duration-150 flex items-center gap-1.5 ${statusTab === tab.key
                        ? 'bg-navy text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-teal-light hover:text-teal-dark'
                      }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`text-[11px] px-1.5 py-0.5 rounded-full tabular-nums ${statusTab === tab.key
                          ? 'bg-white/20 text-white'
                          : 'bg-white text-slate-700'
                        }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto flex-shrink-0">
                <div className="flex-1 sm:w-64">
                  <Input
                    id="c_search"
                    type="text"
                    placeholder={t('dashboard.search_placeholder')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="!py-2 text-xs"
                    rightElement={<Search className="w-4 h-4 text-slate-500 pointer-events-none" aria-hidden="true" />}
                  />
                </div>
                {(role === 'admin' || role === 'owner') && <ExportCsvButton type="consultations" />}
              </div>
            </div>

            {/* List Consultations */}
            {loading && <ConsultationListSkeleton count={4} />}

            {error && !loading && (
              <ErrorBox message={error} onRetry={loadConsultations} />
            )}

            {!loading &&
              !error &&
              filteredConsultations.length === 0 &&
              (role === 'client' && statusTab === 'all' && !searchQuery && allConsultations.length === 0 ? (
                <ClientEmptyConsultationShowcase
                  batches={batches}
                  batchesLoading={batchesLoading}
                  onStartConsultation={() => setShowNewModal(true)}
                  onQuickEnroll={(batch) => setQuickEnrollBatch(batch)}
                  onExplorePrograms={() => setClientTab('programs')}
                />
              ) : (
                <EmptyState
                  icon={<FileText className="w-7 h-7" aria-hidden="true" />}
                  title={statusTab !== 'all' || searchQuery ? t('dashboard.no_results') : t('dashboard.no_consultations')}
                  description={statusTab === 'all' && !searchQuery ? t('dashboard.no_consultations_desc') : ''}
                  action={
                    role === 'client' && statusTab === 'all' && !searchQuery ? (
                      <Button variant="primary" onClick={() => setShowNewModal(true)}>
                        {t('dashboard.start_now')}
                      </Button>
                    ) : null
                  }
                />
              ))}

            {!loading && !error && filteredConsultations.length > 0 && (
              <div className="space-y-3">
                {filteredConsultations.map((c) => (
                  <ConsultationCard key={c.id} c={c} currentUserRole={role} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: Payments Verification (Admin & Owner) */}
        {(role === 'admin' || role === 'owner') && activeAdminTab === 'payments' && (
          <AdminPaymentsTab isOwner={role === 'owner'} />
        )}

        {/* TAB: Batches & Enrollments (Admin & Owner — strict read-only untuk owner) */}
        {(role === 'admin' || role === 'owner') && activeAdminTab === 'batches' && (
          <AdminBatchesTab isOwner={role === 'owner'} />
        )}

        {/* TAB: Prospective Leads (Admin & Owner — strict read-only untuk owner) */}
        {(role === 'admin' || role === 'owner') && activeAdminTab === 'leads' && (
          <AdminLeadsTab isOwner={role === 'owner'} />
        )}

        {/* TAB: Referensi & CMS (Admin & Owner — strict read-only untuk owner) */}
        {(role === 'admin' || role === 'owner') && activeAdminTab === 'cms' && (
          <AdminCmsTab isOwner={role === 'owner'} />
        )}

        {/* TAB: Transfer Settings (Admin & Owner) */}
        {(role === 'admin' || role === 'owner') && activeAdminTab === 'settings' && (
          <AdminSettingsTab isOwner={role === 'owner'} />
        )}

        {/* TAB: Manage Services (Admin & Owner) */}
        {(role === 'admin' || role === 'owner') && activeAdminTab === 'services' && (
          <AdminServicesTab isOwner={role === 'owner'} />
        )}

        {/* Client Portal Tab: Explore Programs & Bootcamps */}
        {role === 'client' && clientTab === 'programs' && (
          <ExploreProgramsTab
            batches={batches}
            loading={batchesLoading}
            error={batchesErr}
            onRetry={loadBatches}
            onQuickEnroll={(batch) => setQuickEnrollBatch(batch)}
          />
        )}

        {/* Client Portal Tab: My Classes / Enrollments */}
        {role === 'client' && clientTab === 'my_classes' && (
          <MyClassesTab
            enrollments={enrollments}
            paymentInfo={enrollPaymentInfo}
            loading={enrollmentsLoading}
            error={enrollmentsErr}
            onRetry={loadEnrollments}
            onProofUploaded={loadEnrollments}
            onExplorePrograms={() => setClientTab('programs')}
          />
        )}

        {/* Client Portal Section: Latest Articles & Education */}
        {role === 'client' && (
          <ClientArticlesSection
            articles={articles}
            loading={articlesLoading}
            error={articlesErr}
            onRetry={loadArticles}
          />
        )}
      </div>

      {/* New Consultation Modal for Client */}
      <NewConsultationModal
        open={showNewModal}
        onClose={() => setShowNewModal(false)}
        onCreated={() => loadConsultations()}
      />

      {/* Quick Batch Enrollment Modal for Client */}
      {role === 'client' && quickEnrollBatch && (
        <QuickEnrollModal
          batch={quickEnrollBatch}
          user={user}
          paymentInfo={enrollPaymentInfo}
          onClose={() => setQuickEnrollBatch(null)}
          onSuccess={() => {
            loadEnrollments();
            loadBatches();
          }}
          onGoToMyClasses={() => {
            setQuickEnrollBatch(null);
            setClientTab('my_classes');
          }}
        />
      )}
    </div>
  );
}
