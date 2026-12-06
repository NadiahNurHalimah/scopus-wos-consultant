import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Building2,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  FileText,
  MessageCircle,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  UserCheck,
} from 'lucide-react';
import { publicApi } from '../lib/api';
import { useToast } from '../context/ToastContext';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const TARGET_INDEX_OPTIONS = [
  'Scopus Q1',
  'Scopus Q2',
  'Scopus Q3',
  'Scopus Q4',
  'Web of Science (SCIE / SSCI / ESCI)',
  'SINTA 1 / SINTA 2',
  'Belum yakin (minta rekomendasi)',
];

const INITIAL_FORM = {
  lead_type: 'individual_diagnosis',
  full_name: '',
  email: '',
  whatsapp: '',
  affiliation: '',
  subject_area: '',
  target_index: '',
  draft_condition: '',
  participant_estimate: '',
  notes: '',
  website: '', // honeypot tersembunyi anti-bot
};

export default function DiagnosisLeadPage() {
  const { t } = useTranslation();
  const toast = useToast();

  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [submittedResult, setSubmittedResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const leadTypes = [
    {
      value: 'individual_diagnosis',
      title: t('diagnosis.type_individual'),
      desc: t('diagnosis.type_individual_desc'),
      Icon: UserCheck,
    },
    {
      value: 'institution_mou',
      title: t('diagnosis.type_institution'),
      desc: t('diagnosis.type_institution_desc'),
      Icon: Building2,
    },
    {
      value: 'contact_message',
      title: t('diagnosis.type_contact'),
      desc: t('diagnosis.type_contact_desc'),
      Icon: MessageSquare,
    },
  ];

  const draftConditions = [
    t('diagnosis.draft_idea'),
    t('diagnosis.draft_data'),
    t('diagnosis.draft_id'),
    t('diagnosis.draft_en'),
    t('diagnosis.draft_revision'),
  ];

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  function validate() {
    const nextErrors = {};
    if (form.full_name.trim().length < 2) {
      nextErrors.full_name = t('diagnosis.validation_name');
    }
    if (!EMAIL_RE.test(form.email.trim())) {
      nextErrors.email = t('diagnosis.validation_email');
    }
    if (form.whatsapp.replace(/\D/g, '').length < 8) {
      nextErrors.whatsapp = t('diagnosis.validation_whatsapp');
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        lead_type: form.lead_type,
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        whatsapp: form.whatsapp.trim(),
        affiliation: form.affiliation.trim() || undefined,
        subject_area: form.subject_area.trim() || undefined,
        target_index: form.target_index || undefined,
        draft_condition: form.draft_condition || undefined,
        participant_estimate:
          form.lead_type === 'institution_mou' && form.participant_estimate
            ? Number(form.participant_estimate)
            : undefined,
        notes: form.notes.trim() || undefined,
        website: form.website, // honeypot
      };

      const res = await publicApi.leads.create(payload);
      setSubmittedResult(res.data);
      toast.success(t('diagnosis.success_badge'));
    } catch (err) {
      toast.error(err.message || t('common.error'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyCode() {
    if (!submittedResult?.lead_code) return;
    try {
      await navigator.clipboard.writeText(submittedResult.lead_code);
      setCopied(true);
      toast.success(t('diagnosis.copied_code'));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.info(submittedResult.lead_code);
    }
  }

  function handleReset() {
    setSubmittedResult(null);
    setForm(INITIAL_FORM);
    setErrors({});
  }

  const benefits = [
    { Icon: Sparkles, title: t('diagnosis.benefit_1_title'), desc: t('diagnosis.benefit_1_desc') },
    { Icon: Target,   title: t('diagnosis.benefit_2_title'), desc: t('diagnosis.benefit_2_desc') },
    { Icon: MessageCircle, title: t('diagnosis.benefit_3_title'), desc: t('diagnosis.benefit_3_desc') },
  ];

  return (
    <div className="min-h-screen bg-cream">
      {/* Header Band */}
      <section className="bg-gradient-to-br from-navy via-navy-mid to-navy text-white pt-28 pb-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 text-teal-light text-xs font-semibold px-3.5 py-1.5 rounded-full mb-4">
            <ClipboardCheck className="w-3.5 h-3.5 text-teal" aria-hidden="true" />
            <span>{t('diagnosis.badge')}</span>
          </div>
          <h1 className="font-heading font-extrabold text-3xl sm:text-4xl tracking-tight">
            {t('diagnosis.title')}
          </h1>
          <p className="text-slate-200 text-sm sm:text-base mt-3 max-w-2xl mx-auto leading-relaxed">
            {t('diagnosis.subtitle')}
          </p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 -mt-8 pb-20">
        <div className="grid lg:grid-cols-3 gap-6 items-start">
          {/* Kolom Utama: Form atau Kartu Sukses */}
          <div className="lg:col-span-2">
            {submittedResult ? (
              <div className="card space-y-6 text-center py-8 sm:px-8">
                <div className="w-16 h-16 rounded-2xl bg-teal-light text-teal-dark mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-9 h-9" aria-hidden="true" />
                </div>

                <div>
                  <span className="inline-block text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                    {t('diagnosis.success_badge')}
                  </span>
                  <h2 className="font-heading font-bold text-2xl text-navy mt-3">
                    {t('diagnosis.success_title', { name: submittedResult.full_name })}
                  </h2>
                  <p className="text-sm text-slate-600 mt-2 max-w-lg mx-auto leading-relaxed">
                    {t('diagnosis.success_desc')}
                  </p>
                </div>

                {/* Kotak Kode Diagnosa */}
                <div className="bg-cream rounded-2xl border border-cream-dark p-5 max-w-md mx-auto space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {t('diagnosis.lead_code_label')}
                  </p>
                  <div className="flex items-center justify-center gap-3">
                    <span className="font-mono font-extrabold text-2xl text-navy tracking-widest">
                      {submittedResult.lead_code}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg bg-white border border-slate-300 text-navy hover:border-teal hover:text-teal-dark transition-colors min-h-[38px]"
                    >
                      {copied ? (
                        <Check className="w-3.5 h-3.5 text-teal-dark" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{copied ? t('payment.copied') : t('diagnosis.copy_code')}</span>
                    </button>
                  </div>
                </div>

                {/* Ringkasan */}
                <div className="bg-slate-50 rounded-xl p-4 text-left text-xs sm:text-sm space-y-1.5 max-w-md mx-auto border border-slate-200/80">
                  {submittedResult.affiliation && (
                    <p>
                      <span className="text-slate-500">{t('diagnosis.affiliation')}: </span>
                      <span className="font-semibold text-navy">{submittedResult.affiliation}</span>
                    </p>
                  )}
                  {submittedResult.subject_area && (
                    <p>
                      <span className="text-slate-500">{t('diagnosis.subject_area')}: </span>
                      <span className="font-semibold text-navy">{submittedResult.subject_area}</span>
                    </p>
                  )}
                  {submittedResult.target_index && (
                    <p>
                      <span className="text-slate-500">{t('diagnosis.target_index')}: </span>
                      <span className="font-semibold text-navy">{submittedResult.target_index}</span>
                    </p>
                  )}
                  {submittedResult.draft_condition && (
                    <p>
                      <span className="text-slate-500">{t('diagnosis.draft_condition')}: </span>
                      <span className="font-semibold text-navy">{submittedResult.draft_condition}</span>
                    </p>
                  )}
                </div>

                {/* CTA Utama WhatsApp Admin */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <a
                    href={submittedResult.whatsapp_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-gold w-full sm:w-auto"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>{t('diagnosis.whatsapp_btn')}</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="btn-secondary w-full sm:w-auto"
                  >
                    {t('diagnosis.new_diagnosis_btn')}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="card space-y-6" noValidate>
                {/* Honeypot anti-bot tersembunyi */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="hp-website">Website</label>
                  <input
                    id="hp-website"
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.website}
                    onChange={(e) => handleChange('website', e.target.value)}
                  />
                </div>

                {/* Pilihan Jenis Kebutuhan */}
                <div>
                  <span className="label">{t('diagnosis.type_label')}</span>
                  <div className="grid sm:grid-cols-3 gap-3 mt-1">
                    {leadTypes.map(({ value, title, desc, Icon }) => {
                      const active = form.lead_type === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          onClick={() => handleChange('lead_type', value)}
                          className={`text-left p-3.5 rounded-xl border-2 transition-all min-h-[86px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal ${
                            active
                              ? 'border-teal bg-teal-light/50 shadow-sm'
                              : 'border-slate-200 bg-white hover:border-teal/50'
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <Icon
                              className={`w-4 h-4 shrink-0 ${active ? 'text-teal-dark' : 'text-navy-mid'}`}
                              aria-hidden="true"
                            />
                            <span className="text-xs font-bold text-navy leading-snug">{title}</span>
                          </div>
                          <p className="text-[11px] text-slate-600 leading-relaxed">{desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Identitas Kontak */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="diag-full-name" className="label">
                      {t('diagnosis.full_name')} <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="diag-full-name"
                      type="text"
                      required
                      value={form.full_name}
                      onChange={(e) => handleChange('full_name', e.target.value)}
                      placeholder={t('diagnosis.full_name_placeholder')}
                      className={`input ${errors.full_name ? 'border-red-500' : ''}`}
                    />
                    {errors.full_name && (
                      <p className="text-xs text-red-600 mt-1">{errors.full_name}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="diag-email" className="label">
                      {t('diagnosis.email')} <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="diag-email"
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => handleChange('email', e.target.value)}
                      placeholder={t('diagnosis.email_placeholder')}
                      className={`input ${errors.email ? 'border-red-500' : ''}`}
                    />
                    {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
                  </div>

                  <div>
                    <label htmlFor="diag-whatsapp" className="label">
                      {t('diagnosis.whatsapp')} <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="diag-whatsapp"
                      type="tel"
                      required
                      value={form.whatsapp}
                      onChange={(e) => handleChange('whatsapp', e.target.value)}
                      placeholder={t('diagnosis.whatsapp_placeholder')}
                      className={`input ${errors.whatsapp ? 'border-red-500' : ''}`}
                    />
                    {errors.whatsapp && (
                      <p className="text-xs text-red-600 mt-1">{errors.whatsapp}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="diag-affiliation" className="label">
                      {t('diagnosis.affiliation')}
                    </label>
                    <input
                      id="diag-affiliation"
                      type="text"
                      value={form.affiliation}
                      onChange={(e) => handleChange('affiliation', e.target.value)}
                      placeholder={t('diagnosis.affiliation_placeholder')}
                      className="input"
                    />
                  </div>
                </div>

                {/* Detail Riset & Kondisi Naskah */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="diag-subject" className="label">
                      {t('diagnosis.subject_area')}
                    </label>
                    <input
                      id="diag-subject"
                      type="text"
                      value={form.subject_area}
                      onChange={(e) => handleChange('subject_area', e.target.value)}
                      placeholder={t('diagnosis.subject_area_placeholder')}
                      className="input"
                    />
                  </div>

                  <div>
                    <label htmlFor="diag-target" className="label">
                      {t('diagnosis.target_index')}
                    </label>
                    <select
                      id="diag-target"
                      value={form.target_index}
                      onChange={(e) => handleChange('target_index', e.target.value)}
                      className="input"
                    >
                      <option value="">{t('diagnosis.target_index_placeholder')}</option>
                      {TARGET_INDEX_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {form.lead_type === 'institution_mou' ? (
                  <div>
                    <label htmlFor="diag-participants" className="label">
                      {t('diagnosis.participant_estimate')}
                    </label>
                    <input
                      id="diag-participants"
                      type="number"
                      min="1"
                      max="10000"
                      value={form.participant_estimate}
                      onChange={(e) => handleChange('participant_estimate', e.target.value)}
                      placeholder={t('diagnosis.participant_estimate_placeholder')}
                      className="input"
                    />
                  </div>
                ) : (
                  <div>
                    <label htmlFor="diag-draft" className="label">
                      {t('diagnosis.draft_condition')}
                    </label>
                    <select
                      id="diag-draft"
                      value={form.draft_condition}
                      onChange={(e) => handleChange('draft_condition', e.target.value)}
                      className="input"
                    >
                      <option value="">{t('diagnosis.draft_condition_placeholder')}</option>
                      {draftConditions.map((cond) => (
                        <option key={cond} value={cond}>
                          {cond}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label htmlFor="diag-notes" className="label">
                    {t('diagnosis.notes')}
                  </label>
                  <textarea
                    id="diag-notes"
                    rows={4}
                    maxLength={2000}
                    value={form.notes}
                    onChange={(e) => handleChange('notes', e.target.value)}
                    placeholder={t('diagnosis.notes_placeholder')}
                    className="input resize-y"
                  />
                </div>

                <div className="flex items-start gap-2.5 text-xs text-slate-600 bg-cream p-3.5 rounded-xl border border-cream-dark">
                  <ShieldCheck className="w-4 h-4 text-teal-dark shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{t('diagnosis.privacy_reassurance')}</span>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-gold w-full"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>{submitting ? t('diagnosis.submitting') : t('diagnosis.submit_btn')}</span>
                </button>
              </form>
            )}
          </div>

          {/* Kolom Samping: Keunggulan & Tautan Cepat */}
          <aside className="space-y-5">
            <div className="card space-y-5">
              {benefits.map(({ Icon, title, desc }, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-light text-teal-dark flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-sm text-navy">{title}</h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="card bg-navy text-white border-navy space-y-3">
              <div className="flex items-center gap-2 text-teal-light text-xs font-semibold">
                <FileText className="w-4 h-4 text-teal" aria-hidden="true" />
                <span>{t('nav.track_paper')}</span>
              </div>
              <p className="text-sm font-semibold leading-snug">{t('tracking.widget_title')}</p>
              <p className="text-xs text-slate-300 leading-relaxed">{t('tracking.widget_desc')}</p>
              <Link
                to="/cek-paper"
                className="btn-outline-white w-full !text-xs !py-2.5"
              >
                {t('tracking.widget_btn')}
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}

