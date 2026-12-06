import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Building2,
  ClipboardCheck,
  Eye,
  Mail,
  MessageCircle,
  Pencil,
  Search,
  Target,
  UserCheck,
  Users,
} from 'lucide-react';
import { admin as adminApi, ApiError } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import {
  Button,
  EmptyState,
  ErrorBox,
  Input,
  Modal,
  Select,
  Spinner,
  Textarea,
} from '../ui';
import { AdminTableSkeleton } from '../Skeletons';
import ExportCsvButton from './ExportCsvButton';

const LEAD_STATUSES = ['new', 'contacted', 'negotiation', 'converted', 'archived'];

function LeadStatusBadge({ status }) {
  const { t } = useTranslation();
  const styles = {
    new:         'bg-gold-light text-navy border-gold/60',
    contacted:   'bg-sky-50 text-sky-800 border-sky-200',
    negotiation: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    converted:   'bg-emerald-50 text-emerald-800 border-emerald-200',
    archived:    'bg-slate-100 text-slate-600 border-slate-200',
  };
  return (
    <span
      className={`inline-flex items-center text-xs font-bold px-2.5 py-1 rounded-full border ${
        styles[status] || styles.new
      }`}
    >
      {t(`admin_leads.status_${status}`, { defaultValue: status })}
    </span>
  );
}

function buildDirectWaLink(phone, leadCode, name) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('0')) {
    digits = `62${digits.slice(1)}`;
  }
  const msg = `Halo ${name}, kami dari tim Scientia Advantage menindaklanjuti formulir diagnosa Anda (${leadCode}).`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
}

export default function AdminLeadsTab({ isOwner = false }) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const lang = i18n.language?.slice(0, 2) || 'id';

  const [leads, setLeads] = useState([]);
  const [summary, setSummary] = useState({ total: 0, new: 0, contacted: 0, negotiation: 0, converted: 0, archived: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal follow-up lead
  const [editTarget, setEditTarget] = useState(null);
  const [nextStatus, setNextStatus] = useState('contacted');
  const [nextNotes, setNextNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState('');

  const loadLeads = useCallback(() => {
    setLoading(true);
    adminApi.leads
      .list({ status: statusFilter, lead_type: typeFilter, q: searchQuery })
      .then((res) => {
        setLeads(res.data || []);
        if (res.summary) setSummary(res.summary);
        setError('');
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : t('common.error')))
      .finally(() => setLoading(false));
  }, [statusFilter, typeFilter, searchQuery, t]);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  function openEditModal(lead) {
    setEditTarget(lead);
    setNextStatus(lead.status || 'contacted');
    setNextNotes(lead.notes || '');
    setSaveErr('');
  }

  async function handleSaveLead(e) {
    e.preventDefault();
    if (!editTarget) return;
    setSaving(true);
    setSaveErr('');
    try {
      await adminApi.leads.update(editTarget.id, {
        status: nextStatus,
        notes: nextNotes,
      });
      toast.success(t('admin_leads.updated_success'));
      setEditTarget(null);
      loadLeads();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common.error');
      setSaveErr(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  function formatDate(d) {
    if (!d) return '-';
    return new Date(d).toLocaleDateString(lang === 'en' ? 'en-US' : 'id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }

  return (
    <div className="space-y-4">
      {/* Header & Summary Filter Pills */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-heading font-bold text-navy text-base sm:text-lg">
              {t('admin_leads.title')}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">{t('admin_leads.subtitle')}</p>
          </div>
          <ExportCsvButton type="leads" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter('')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              statusFilter === ''
                ? 'bg-navy text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-teal-light hover:text-teal-dark'
            }`}
          >
            {t('dashboard.filter_all')} ({summary.total || 0})
          </button>
          {LEAD_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                statusFilter === st
                  ? 'bg-navy text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-teal-light hover:text-teal-dark'
              }`}
            >
              {t(`admin_leads.status_${st}`)} ({summary[st] || 0})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label={t('admin_leads.filter_all_types')}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="input !w-auto !py-2 !text-xs min-w-[180px]"
          >
            <option value="">{t('admin_leads.filter_all_types')}</option>
            <option value="individual_diagnosis">{t('admin_leads.type_individual_diagnosis')}</option>
            <option value="institution_mou">{t('admin_leads.type_institution_mou')}</option>
            <option value="contact_message">{t('admin_leads.type_contact_message')}</option>
          </select>

          <div className="w-full sm:w-72 sm:ml-auto">
            <Input
              id="leads_search"
              type="text"
              placeholder={t('admin_leads.search_placeholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="!py-2 text-xs"
              rightElement={<Search className="w-4 h-4 text-slate-500 pointer-events-none" aria-hidden="true" />}
            />
          </div>
        </div>
      </div>

      {error && <ErrorBox message={error} onRetry={loadLeads} />}

      {loading ? (
        <AdminTableSkeleton count={4} />
      ) : leads.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="w-7 h-7" aria-hidden="true" />}
          title={t('admin_leads.no_leads')}
        />
      ) : (
        <div className="space-y-3">
          {leads.map((lead) => (
            <div key={lead.id} className="card space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-teal-dark">
                      {lead.lead_code}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-teal-light text-teal-dark">
                      {lead.lead_type === 'institution_mou' ? (
                        <Building2 className="w-3 h-3" aria-hidden="true" />
                      ) : (
                        <UserCheck className="w-3 h-3" aria-hidden="true" />
                      )}
                      <span>{t(`admin_leads.type_${lead.lead_type}`)}</span>
                    </span>
                    <span className="text-xs text-slate-500">{formatDate(lead.created_at)}</span>
                  </div>
                  <h3 className="font-heading font-bold text-navy text-sm sm:text-base">
                    {lead.full_name}
                  </h3>
                  <p className="text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="inline-flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-teal-dark" aria-hidden="true" />
                      <span>{lead.email}</span>
                    </span>
                    <span>WA: {lead.whatsapp}</span>
                    {lead.affiliation && <span>• {lead.affiliation}</span>}
                  </p>
                </div>
                <LeadStatusBadge status={lead.status} />
              </div>

              {/* Detail Diagnosa */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-700 bg-cream rounded-xl px-3.5 py-2.5 border border-cream-dark">
                {lead.subject_area && (
                  <span>
                    <strong>{t('diagnosis.subject_area')}:</strong> {lead.subject_area}
                  </span>
                )}
                {lead.target_index && (
                  <span className="inline-flex items-center gap-1">
                    <Target className="w-3.5 h-3.5 text-teal-dark" aria-hidden="true" />
                    <strong>{lead.target_index}</strong>
                  </span>
                )}
                {lead.draft_condition && (
                  <span>
                    <strong>{t('diagnosis.draft_condition')}:</strong> {lead.draft_condition}
                  </span>
                )}
                {lead.participant_estimate && (
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-teal-dark" aria-hidden="true" />
                    <span>{t('admin_leads.participants', { count: lead.participant_estimate })}</span>
                  </span>
                )}
              </div>

              {lead.notes && (
                <p className="text-xs text-slate-700 whitespace-pre-wrap bg-slate-50 border border-slate-200/80 rounded-lg p-3">
                  {lead.notes}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <div className="text-xs text-slate-500">
                  {lead.handler_name && (
                    <span>
                      {t('admin_leads.handled_by')}:{' '}
                      <strong className="text-navy">{lead.handler_name}</strong>
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={buildDirectWaLink(lead.whatsapp, lead.lead_code, lead.full_name)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary !py-1.5 !px-3 !text-xs !min-h-[36px]"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-teal-dark" aria-hidden="true" />
                    <span>{t('admin_leads.open_whatsapp')}</span>
                  </a>

                  {isOwner ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-amber-900 bg-amber-50 border border-amber-300 px-2.5 py-1 rounded-full font-semibold">
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('owner.badge')}</span>
                    </span>
                  ) : (
                    <Button
                      variant="primary"
                      className="!py-1.5 !px-3 !text-xs !min-h-[36px]"
                      onClick={() => openEditModal(lead)}
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('admin_leads.update_lead')}</span>
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL: UPDATE LEAD STATUS & NOTES (ADMIN ONLY) */}
      <Modal
        open={Boolean(editTarget) && !isOwner}
        title={t('admin_leads.update_modal_title')}
        onClose={() => setEditTarget(null)}
      >
        <form onSubmit={handleSaveLead} className="space-y-4">
          <div className="text-xs text-slate-600 bg-cream p-3 rounded-xl border border-cream-dark">
            <p className="font-mono font-bold text-teal-dark">{editTarget?.lead_code}</p>
            <p className="font-bold text-navy mt-0.5">{editTarget?.full_name}</p>
          </div>

          <Select
            id="lead_status_select"
            label={t('admin_leads.status_label')}
            value={nextStatus}
            onChange={(e) => setNextStatus(e.target.value)}
          >
            {LEAD_STATUSES.map((st) => (
              <option key={st} value={st}>
                {t(`admin_leads.status_${st}`)}
              </option>
            ))}
          </Select>

          <Textarea
            id="lead_notes_textarea"
            label={t('admin_leads.notes_label')}
            placeholder={t('admin_leads.notes_placeholder')}
            rows={4}
            value={nextNotes}
            onChange={(e) => setNextNotes(e.target.value)}
          />

          {saveErr && (
            <p role="alert" className="text-red-700 text-xs font-medium">
              {saveErr}
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
              onClick={() => setEditTarget(null)}
            >
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="primary" className="flex-1" disabled={saving}>
              {saving ? <Spinner size="sm" /> : t('admin_leads.save_lead')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

