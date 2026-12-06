import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  BookOpenCheck,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  FileSignature,
  GraduationCap,
  MessageCircle,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { publicApi } from '../lib/api';
import { useToast } from '../context/ToastContext';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const TARGET_OUTPUT_OPTIONS = [
  'Scopus Q1 / Q2',
  'Scopus Q3 / Q4',
  'Web of Science (SCIE / SSCI / ESCI)',
  'Scopus & Web of Science (Campuran)',
  'Klinik Manuskrip & Pelatihan Penulisan',
];

const INITIAL_FORM = {
  full_name: '',
  email: '',
  whatsapp: '',
  affiliation: '',
  subject_area: '',
  target_index: '',
  participant_estimate: '30',
  notes: '',
  website: '', // honeypot anti-bot
};

export default function InstitutionInquiryPage() {
  const { t } = useTranslation();
  const toast = useToast();

  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState(null);
  const [copied, setCopied] = useState(false);

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  function validate() {
    const next = {};
    if (form.full_name.trim().length < 2) next.full_name = t('diagnosis.validation_name');
    if (!EMAIL_RE.test(form.email.trim())) next.email = t('diagnosis.validation_email');
    if (form.whatsapp.replace(/\D/g, '').length < 8) next.whatsapp = t('diagnosis.validation_whatsapp');
    if (form.affiliation.trim().length < 3) next.affiliation = t('institution.validation_affiliation');
    const est = parseInt(form.participant_estimate, 10);
    if (Number.isNaN(est) || est < 1 || est > 10000) {
      next.participant_estimate = t('institution.validation_participants');
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await publicApi.leads.create({
        lead_type: 'institution_mou',
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        whatsapp: form.whatsapp.trim(),
        affiliation: form.affiliation.trim(),
        subject_area: form.subject_area.trim() || undefined,
        target_index: form.target_index || undefined,
        participant_estimate: Number(form.participant_estimate),
        notes: form.notes.trim() || undefined,
        website: form.website,
      });
      setSubmittedResult(res.data);
      toast.success(t('institution.success_badge'));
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

  const benefits = [
    { Icon: GraduationCap, title: t('institution.benefit_1_title'), desc: t('institution.benefit_1_desc') },
    { Icon: BookOpenCheck, title: t('institution.benefit_2_title'), desc: t('institution.benefit_2_desc') },
    { Icon: FileSignature, title: t('institution.benefit_3_title'), desc: t('institution.benefit_3_desc') },
  ];

  return (
    <div className="min-h-screen bg-cream">
      {/* Header Band */}
      <section className="bg-gradient-to-br from-navy via-navy-mid to-navy text-white pt-28 pb-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 text-teal-light text-xs font-semibold px-3.5 py-1.5 rounded-full mb-4">
            <Building2 className="w-3.5 h-3.5 text-teal" aria-hidden="true" />
            <span>{t('institution.badge')}</span>
          </div>
          <h1 className="font-heading font-extrabold text-3xl sm:text-4xl tracking-tight">
            {t('institution.title')}
          </h1>
          <p className="text-slate-200 text-sm sm:text-base mt-3 max-w-2xl mx-auto leading-relaxed">
            {t('institution.subtitle')}
          </p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 -mt-8 pb-20 space-y-8">
        {/* 3 Keunggulan Kemitraan */}
        <div className="grid md:grid-cols-3 gap-5">
          {benefits.map(({ Icon, title, desc }) => (
            <div key={title} className="card space-y-3 border-t-4 border-t-teal shadow-sm">
              <div className="w-11 h-11 rounded-xl bg-teal-light text-teal-dark flex items-center justify-center">
                <Icon className="w-5 h-5" aria-hidden="true" />
              </div>
              <h2 className="font-heading font-bold text-base text-navy">{title}</h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>

        {/* Form Pengajuan MoU / Pelatihan Institusi */}
        <div className="max-w-3xl mx-auto">
          {submittedResult ? (
            <div className="card text-center py-10 px-6 sm:px-10 space-y-6">
              <div className="w-16 h-16 rounded-2xl bg-teal-light text-teal-dark mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9" aria-hidden="true" />
              </div>
              <div>
                <span className="inline-block text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                  {t('institution.success_badge')}
                </span>
                <h2 className="font-heading font-bold text-2xl text-navy mt-3">
                  {t('institution.success_title', { name: submittedResult.full_name })}
                </h2>
                <p className="text-sm text-slate-600 mt-2 max-w-lg mx-auto leading-relaxed">
                  {t('institution.success_desc')}
                </p>
              </div>

              <div className="bg-cream rounded-2xl border border-cream-dark p-5 max-w-md mx-auto space-y-2.5">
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
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg bg-white border border-slate-300 text-navy hover:border-teal min-h-[38px]"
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

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <a
                  href={submittedResult.whatsapp_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold w-full sm:w-auto"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>{t('institution.whatsapp_btn')}</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedResult(null);
                    setForm(INITIAL_FORM);
                  }}
                  className="btn-secondary w-full sm:w-auto"
                >
                  {t('institution.reset_btn')}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="card sm:p-8 space-y-5" noValidate>
              <div className="border-b border-slate-100 pb-4">
                <h2 className="font-heading font-bold text-xl text-navy">
                  {t('institution.form_title')}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                  {t('institution.form_desc')}
                </p>
              </div>

              {/* Honeypot */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="inst-hp-website">Website</label>
                <input
                  id="inst-hp-website"
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={(e) => handleChange('website', e.target.value)}
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="inst-name" className="label">
                    {t('institution.pic_name')} <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="inst-name"
                    type="text"
                    required
                    value={form.full_name}
                    onChange={(e) => handleChange('full_name', e.target.value)}
                    placeholder={t('institution.pic_name_placeholder')}
                    className={`input ${errors.full_name ? 'border-red-500' : ''}`}
                  />
                  {errors.full_name && <p className="text-xs text-red-600 mt-1">{errors.full_name}</p>}
                </div>

                <div>
                  <label htmlFor="inst-affiliation" className="label">
                    {t('institution.affiliation')} <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="inst-affiliation"
                    type="text"
                    required
                    value={form.affiliation}
                    onChange={(e) => handleChange('affiliation', e.target.value)}
                    placeholder={t('institution.affiliation_placeholder')}
                    className={`input ${errors.affiliation ? 'border-red-500' : ''}`}
                  />
                  {errors.affiliation && (
                    <p className="text-xs text-red-600 mt-1">{errors.affiliation}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="inst-email" className="label">
                    {t('institution.email')} <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="inst-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    placeholder={t('institution.email_placeholder')}
                    className={`input ${errors.email ? 'border-red-500' : ''}`}
                  />
                  {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
                </div>

                <div>
                  <label htmlFor="inst-whatsapp" className="label">
                    {t('institution.whatsapp')} <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="inst-whatsapp"
                    type="tel"
                    required
                    value={form.whatsapp}
                    onChange={(e) => handleChange('whatsapp', e.target.value)}
                    placeholder={t('institution.whatsapp_placeholder')}
                    className={`input ${errors.whatsapp ? 'border-red-500' : ''}`}
                  />
                  {errors.whatsapp && <p className="text-xs text-red-600 mt-1">{errors.whatsapp}</p>}
                </div>

                <div>
                  <label htmlFor="inst-subject" className="label">
                    {t('institution.subject_area')}
                  </label>
                  <input
                    id="inst-subject"
                    type="text"
                    value={form.subject_area}
                    onChange={(e) => handleChange('subject_area', e.target.value)}
                    placeholder={t('institution.subject_area_placeholder')}
                    className="input"
                  />
                </div>

                <div>
                  <label htmlFor="inst-participants" className="label">
                    {t('institution.participant_estimate')} <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <Users
                      className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="inst-participants"
                      type="number"
                      min="1"
                      max="10000"
                      required
                      value={form.participant_estimate}
                      onChange={(e) => handleChange('participant_estimate', e.target.value)}
                      placeholder={t('institution.participant_estimate_placeholder')}
                      className={`input !pl-10 ${errors.participant_estimate ? 'border-red-500' : ''}`}
                    />
                  </div>
                  {errors.participant_estimate && (
                    <p className="text-xs text-red-600 mt-1">{errors.participant_estimate}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="inst-target" className="label">
                  {t('institution.target_index')}
                </label>
                <select
                  id="inst-target"
                  value={form.target_index}
                  onChange={(e) => handleChange('target_index', e.target.value)}
                  className="input"
                >
                  <option value="">{t('diagnosis.target_index_placeholder')}</option>
                  {TARGET_OUTPUT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="inst-notes" className="label">
                  {t('institution.notes')}
                </label>
                <textarea
                  id="inst-notes"
                  rows={4}
                  maxLength={2000}
                  value={form.notes}
                  onChange={(e) => handleChange('notes', e.target.value)}
                  placeholder={t('institution.notes_placeholder')}
                  className="input resize-y"
                />
              </div>

              <div className="flex items-start gap-2.5 text-xs text-slate-600 bg-cream p-3.5 rounded-xl border border-cream-dark">
                <ShieldCheck className="w-4 h-4 text-teal-dark shrink-0 mt-0.5" aria-hidden="true" />
                <span>{t('diagnosis.privacy_reassurance')}</span>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3">
                <button type="submit" disabled={submitting} className="btn-gold w-full sm:flex-1">
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>{submitting ? t('institution.submitting') : t('institution.submit_btn')}</span>
                </button>
                <Link to="/program" className="btn-secondary w-full sm:w-auto">
                  {t('programs.view_all')}
                </Link>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}

