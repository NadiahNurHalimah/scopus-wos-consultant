import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Calendar,
  Check,
  Clock,
  Copy,
  Crown,
  ExternalLink,
  MapPin,
  MessageSquare,
  Pencil,
  User,
  Video,
} from 'lucide-react';
import {
  consultations as consultApi,
  settings as settingsApi,
  ApiError,
} from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { Button, Input, Modal, Select, Spinner, Textarea } from '../ui';

const SESSION_BADGE_STYLES = {
  not_needed: 'bg-slate-100 text-slate-700 border-slate-200',
  requested: 'bg-amber-50 text-amber-900 border-amber-300',
  confirmed: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  rescheduled: 'bg-sky-50 text-sky-800 border-sky-300',
  completed: 'bg-teal-light text-teal-dark border-teal/30',
};

function formatDateTime(d, lang = 'id') {
  if (!d) return null;
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return null;
  return (
    dt.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }) + ' WIB'
  );
}

function splitDateAndTime(d) {
  if (!d) return { date: '', time: '' };
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return { date: '', time: '' };
  const pad = (n) => String(n).padStart(2, '0');
  return {
    date: `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`,
    time: `${pad(dt.getHours())}:${pad(dt.getMinutes())}`,
  };
}

export default function SessionScheduleCard({
  consultation,
  currentUser,
  onSessionUpdated,
}) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const lang = i18n.language?.slice(0, 2) || 'id';

  const role = currentUser?.role;
  const isOwner = role === 'owner';
  const isAssignedConsultant =
    role === 'consultant' && consultation.consultant_id === currentUser?.id;
  const canManage =
    (role === 'admin' || isAssignedConsultant) &&
    !['completed', 'cancelled'].includes(consultation.status);

  const mode = consultation.consultation_mode || 'async';
  const sStatus = consultation.session_status || 'not_needed';

  const [copiedLink, setCopiedLink] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [defaultOfficeLoc, setDefaultOfficeLoc] = useState('');

  const [form, setForm] = useState({
    consultation_mode: mode,
    session_status: sStatus === 'not_needed' ? 'confirmed' : sStatus,
    date: '',
    time: '',
    meeting_link: '',
    meeting_location: '',
    meeting_notes: '',
  });

  useEffect(() => {
    if (!modalOpen) return;
    const baseDt = consultation.scheduled_at || consultation.requested_session_at;
    const { date, time } = splitDateAndTime(baseDt);
    setForm({
      consultation_mode: consultation.consultation_mode || 'async',
      session_status:
        consultation.session_status === 'not_needed'
          ? consultation.consultation_mode && consultation.consultation_mode !== 'async'
            ? 'confirmed'
            : 'not_needed'
          : consultation.session_status || 'confirmed',
      date,
      time,
      meeting_link: consultation.meeting_link || '',
      meeting_location: consultation.meeting_location || '',
      meeting_notes: consultation.meeting_notes || '',
    });
    setErr('');

    settingsApi
      .consultationOptions()
      .then((res) => {
        const loc = res.data?.offline_office_location || '';
        setDefaultOfficeLoc(loc);
        setForm((prev) => ({
          ...prev,
          meeting_location: prev.meeting_location || loc,
        }));
      })
      .catch(() => {});
  }, [modalOpen, consultation]);

  // Sembunyikan kartu sesi untuk diskusi async biasa bila dilihat klien atau owner
  if (mode === 'async' && !canManage) {
    return null;
  }

  async function handleCopyLink() {
    if (!consultation.meeting_link) return;
    try {
      await navigator.clipboard.writeText(consultation.meeting_link);
      setCopiedLink(true);
      toast.success(t('session.link_copied'));
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      toast.info(consultation.meeting_link);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErr('');

    const isSync = form.consultation_mode !== 'async';
    const nextStatus = isSync
      ? form.session_status === 'not_needed'
        ? 'confirmed'
        : form.session_status
      : 'not_needed';

    if (
      isSync &&
      ['confirmed', 'rescheduled'].includes(nextStatus) &&
      (!form.date || !form.time)
    ) {
      setErr(t('session.date_time_required_confirm'));
      return;
    }

    setSaving(true);
    try {
      const payload = {
        consultation_mode: form.consultation_mode,
        session_status: nextStatus,
        scheduled_at:
          form.date && form.time ? `${form.date} ${form.time}:00` : null,
        meeting_link:
          form.consultation_mode === 'zoom' ? form.meeting_link.trim() : undefined,
        meeting_location:
          form.consultation_mode === 'offline'
            ? (form.meeting_location || defaultOfficeLoc).trim()
            : undefined,
        meeting_notes: form.meeting_notes.trim(),
      };

      await consultApi.updateSession(consultation.id, payload);
      toast.success(t('session.updated_success'));
      setModalOpen(false);
      if (onSessionUpdated) onSessionUpdated();
    } catch (e2) {
      const msg = e2 instanceof ApiError ? e2.message : t('common.error');
      setErr(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  const ModeIcon = mode === 'zoom' ? Video : mode === 'offline' ? MapPin : MessageSquare;

  return (
    <div className="card !p-5 sm:!p-6 bg-white border border-slate-200/80 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-teal-light text-teal-dark flex items-center justify-center shrink-0">
            <ModeIcon className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="font-heading font-bold text-navy text-base sm:text-lg">
              {t('session.card_title')}
            </h2>
            <p className="text-xs text-slate-600">{t(`session.mode_${mode}_short`)}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${
              SESSION_BADGE_STYLES[sStatus] || SESSION_BADGE_STYLES.not_needed
            }`}
          >
            {t(`session.status_${sStatus}`)}
          </span>

          {canManage && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setModalOpen(true)}
              className="!py-1.5 !px-3 !text-xs !min-h-[36px]"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('session.manage_btn')}</span>
            </Button>
          )}
        </div>
      </div>

      {isOwner && mode !== 'async' && (
        <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex items-center gap-1.5 font-medium">
          <Crown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{t('owner.readonly_notice')}</span>
        </div>
      )}

      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs sm:text-sm">
        <div className="min-w-0 space-y-0.5">
          <dt className="text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
            {t('session.requested_at_label')}
          </dt>
          <dd className="font-medium text-navy flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
            <span>{formatDateTime(consultation.requested_session_at, lang) || '-'}</span>
          </dd>
        </div>

        <div className="min-w-0 space-y-0.5">
          <dt className="text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
            {t('session.scheduled_at_label')}
          </dt>
          <dd className="font-bold text-teal-dark flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {formatDateTime(consultation.scheduled_at, lang) || (
                <span className="text-slate-500 font-normal italic">
                  {t('session.not_confirmed_yet')}
                </span>
              )}
            </span>
          </dd>
        </div>

        <div className="min-w-0 space-y-0.5">
          <dt className="text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
            {t('session.preferred_consultant')}
          </dt>
          <dd className="font-medium text-navy flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
            <span>{consultation.preferred_consultant_name || t('session.preferred_any')}</span>
          </dd>
        </div>
      </dl>

      {mode === 'zoom' && (
        <div className="p-3.5 rounded-xl bg-teal-light/50 border border-teal/30 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-teal-dark">
              {t('session.meeting_link_label')}
            </p>
            {consultation.meeting_link ? (
              <p className="text-xs font-mono text-navy truncate">{consultation.meeting_link}</p>
            ) : (
              <p className="text-xs text-slate-600 italic">{t('session.link_pending_hint')}</p>
            )}
          </div>

          {consultation.meeting_link && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-navy hover:border-teal min-h-[36px]"
              >
                {copiedLink ? (
                  <Check className="w-3.5 h-3.5 text-teal-dark" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copiedLink ? t('payment.copied') : t('session.copy_link')}</span>
              </button>
              <a
                href={consultation.meeting_link}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary !py-1.5 !px-3.5 !text-xs !min-h-[36px]"
              >
                <span>{t('session.join_meeting')}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>
      )}

      {mode === 'offline' && (
        <div className="p-3.5 rounded-xl bg-cream border border-cream-dark flex items-start gap-2.5 text-xs">
          <MapPin className="w-4 h-4 text-teal-dark shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-teal-dark">
              {t('session.office_location_label')}
            </p>
            <p className="text-navy font-medium leading-relaxed">
              {consultation.meeting_location || t('session.office_location_tbd')}
            </p>
          </div>
        </div>
      )}

      {consultation.meeting_notes && (
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 leading-relaxed">
          <span className="font-bold text-navy">{t('session.notes_label')}: </span>
          {consultation.meeting_notes}
        </div>
      )}

      {/* Modal Atur / Konfirmasi Jadwal Sesi (Admin / Pembimbing) */}
      <Modal
        open={modalOpen}
        title={t('session.modal_title')}
        onClose={() => {
          if (!saving) setModalOpen(false);
        }}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              id="ses_mode"
              label={t('session.mode_label')}
              value={form.consultation_mode}
              onChange={(e) => {
                const next = e.target.value;
                setForm((f) => ({
                  ...f,
                  consultation_mode: next,
                  session_status:
                    next === 'async'
                      ? 'not_needed'
                      : f.session_status === 'not_needed'
                        ? 'confirmed'
                        : f.session_status,
                }));
              }}
            >
              <option value="async">{t('session.mode_async_short')}</option>
              <option value="zoom">{t('session.mode_zoom_short')}</option>
              <option value="offline">{t('session.mode_offline_short')}</option>
            </Select>

            {form.consultation_mode !== 'async' && (
              <Select
                id="ses_status"
                label={t('session.status_label')}
                value={form.session_status}
                onChange={(e) => setForm((f) => ({ ...f, session_status: e.target.value }))}
              >
                <option value="requested">{t('session.status_requested')}</option>
                <option value="confirmed">{t('session.status_confirmed')}</option>
                <option value="rescheduled">{t('session.status_rescheduled')}</option>
                <option value="completed">{t('session.status_completed')}</option>
              </Select>
            )}
          </div>

          {form.consultation_mode !== 'async' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  id="ses_date"
                  type="date"
                  label={t('session.official_date')}
                  value={form.date}
                  onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                  required={['confirmed', 'rescheduled'].includes(form.session_status)}
                />
                <Input
                  id="ses_time"
                  type="time"
                  label={t('session.official_time')}
                  value={form.time}
                  onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
                  required={['confirmed', 'rescheduled'].includes(form.session_status)}
                />
              </div>

              {form.consultation_mode === 'zoom' && (
                <Input
                  id="ses_link"
                  type="url"
                  label={t('session.meeting_link_label')}
                  value={form.meeting_link}
                  onChange={(e) => setForm((f) => ({ ...f, meeting_link: e.target.value }))}
                  placeholder="https://zoom.us/j/... atau https://meet.google.com/..."
                  required={form.session_status === 'confirmed'}
                />
              )}

              {form.consultation_mode === 'offline' && (
                <Textarea
                  id="ses_location"
                  label={t('session.office_location_label')}
                  value={form.meeting_location}
                  onChange={(e) => setForm((f) => ({ ...f, meeting_location: e.target.value }))}
                  placeholder={defaultOfficeLoc || t('admin.offline_location_placeholder')}
                  className="!min-h-[70px]"
                  required={form.session_status === 'confirmed'}
                />
              )}
            </>
          )}

          <Textarea
            id="ses_notes"
            label={`${t('session.notes_label')} (opsional)`}
            value={form.meeting_notes}
            onChange={(e) => setForm((f) => ({ ...f, meeting_notes: e.target.value }))}
            placeholder={t('session.notes_placeholder')}
            className="!min-h-[70px]"
          />

          {err && (
            <p role="alert" className="text-xs text-red-700 font-medium bg-red-50 border border-red-200 rounded-lg p-2.5">
              {err}
            </p>
          )}

          <div className="flex gap-2.5 justify-end pt-1">
            <Button
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={() => setModalOpen(false)}
              className="!py-2 !px-4 !text-xs"
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={saving}
              aria-busy={saving}
              className="!py-2 !px-4 !text-xs"
            >
              {saving ? (
                <>
                  <Spinner size="sm" />
                  <span>{t('common.loading')}</span>
                </>
              ) : (
                t('session.save_btn')
              )}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

