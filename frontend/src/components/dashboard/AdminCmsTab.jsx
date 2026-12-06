import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BookMarked,
  BookOpenText,
  Eye,
  HelpCircle,
  MessageSquareQuote,
  Pencil,
  Plus,
  Search,
  Trash2,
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
import { IndexTypeBadge, QuartileBadge } from '../ReferenceCard';

const EMPTY_REF = {
  entry_type: 'paper_review',
  title: '',
  journal_name: '',
  publisher: '',
  issn: '',
  index_type: 'Scopus',
  quartile_edition: 'Q1',
  subject_area: 'Informatika',
  access_model: 'Hybrid',
  review_duration_est: '',
  doi_or_url: '',
  published_date: '',
  is_published: true,
  background: '',
  objective: '',
  methods: '',
  results: '',
};

const EMPTY_ART = {
  category: 'Strategi Publikasi',
  title_id: '',
  title_en: '',
  slug: '',
  excerpt_id: '',
  excerpt_en: '',
  content_id: '',
  content_en: '',
  is_published: true,
};

const EMPTY_FAQ = {
  question_id: '',
  question_en: '',
  answer_id: '',
  answer_en: '',
  sort_order: '0',
};

const EMPTY_TESTI = {
  name: '',
  institution: '',
  body_id: '',
  body_en: '',
  is_approved: true,
};

function OwnerReadOnlyPill({ label }) {
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-amber-900 bg-amber-50 border border-amber-300 px-2.5 py-1 rounded-full font-semibold">
      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export default function AdminCmsTab({ isOwner = false }) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const lang = i18n.language?.slice(0, 2) || 'id';

  const [subTab, setSubTab] = useState('references'); // references | articles | faqs | testimonials
  const [search, setSearch] = useState('');

  // Lists & loading
  const [refsList, setRefsList] = useState([]);
  const [articlesList, setArticlesList] = useState([]);
  const [faqsList, setFaqsList] = useState([]);
  const [testisList, setTestisList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Active modal state
  const [modalType, setModalType] = useState(null); // 'ref' | 'art' | 'faq' | 'testi'
  const [editingId, setEditingId] = useState(null);
  const [refForm, setRefForm] = useState(EMPTY_REF);
  const [artForm, setArtForm] = useState(EMPTY_ART);
  const [faqForm, setFaqForm] = useState(EMPTY_FAQ);
  const [testiForm, setTestiForm] = useState(EMPTY_TESTI);
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState('');

  // Delete confirm modal
  const [deleteTarget, setDeleteTarget] = useState(null); // { type, id, label }
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (subTab === 'references') {
        const res = await adminApi.references.list({ q: search });
        setRefsList(res.data || []);
      } else if (subTab === 'articles') {
        const res = await adminApi.articles.list({ q: search });
        setArticlesList(res.data || []);
      } else if (subTab === 'faqs') {
        const res = await adminApi.faqs.list();
        setFaqsList(res.data || []);
      } else if (subTab === 'testimonials') {
        const res = await adminApi.testimonials.list();
        setTestisList(res.data || []);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setLoading(false);
    }
  }, [subTab, search, t]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ── Open Create / Edit Modals ──
  function openCreate() {
    setEditingId(null);
    setFormErr('');
    if (subTab === 'references') {
      setRefForm(EMPTY_REF);
      setModalType('ref');
    } else if (subTab === 'articles') {
      setArtForm(EMPTY_ART);
      setModalType('art');
    } else if (subTab === 'faqs') {
      setFaqForm(EMPTY_FAQ);
      setModalType('faq');
    } else {
      setTestiForm(EMPTY_TESTI);
      setModalType('testi');
    }
  }

  function openEditRef(item) {
    setEditingId(item.id);
    setFormErr('');
    const s = item.structure_json || {};
    setRefForm({
      entry_type: item.entry_type || 'paper_review',
      title: item.title || '',
      journal_name: item.journal_name || '',
      publisher: item.publisher || '',
      issn: item.issn || '',
      index_type: item.index_type || 'Scopus',
      quartile_edition: item.quartile_edition || 'Q1',
      subject_area: item.subject_area || '',
      access_model: item.access_model || 'Hybrid',
      review_duration_est: item.review_duration_est || '',
      doi_or_url: item.doi_or_url || '',
      published_date: item.published_date ? String(item.published_date).slice(0, 10) : '',
      is_published: Boolean(item.is_published),
      background: s.background || '',
      objective: s.objective || '',
      methods: s.methods || '',
      results: s.results || '',
    });
    setModalType('ref');
  }

  function openEditArt(item) {
    setEditingId(item.id);
    setFormErr('');
    setArtForm({
      category: item.category || 'Strategi Publikasi',
      title_id: item.title_id || '',
      title_en: item.title_en || '',
      slug: item.slug || '',
      excerpt_id: item.excerpt_id || '',
      excerpt_en: item.excerpt_en || '',
      content_id: item.content_id || '',
      content_en: item.content_en || '',
      is_published: Boolean(item.is_published),
    });
    setModalType('art');
  }

  function openEditFaq(item) {
    setEditingId(item.id);
    setFormErr('');
    setFaqForm({
      question_id: item.question_id || '',
      question_en: item.question_en || '',
      answer_id: item.answer_id || '',
      answer_en: item.answer_en || '',
      sort_order: String(item.sort_order ?? 0),
    });
    setModalType('faq');
  }

  function openEditTesti(item) {
    setEditingId(item.id);
    setFormErr('');
    setTestiForm({
      name: item.name || '',
      institution: item.institution || '',
      body_id: item.body_id || '',
      body_en: item.body_en || '',
      is_approved: Boolean(item.is_approved),
    });
    setModalType('testi');
  }

  // ── Submit Handlers ──
  async function handleSaveRef(e) {
    e.preventDefault();
    setSaving(true);
    setFormErr('');
    try {
      const payload = {
        entry_type: refForm.entry_type,
        title: refForm.title.trim(),
        journal_name: refForm.journal_name.trim(),
        publisher: refForm.publisher.trim() || null,
        issn: refForm.issn.trim() || null,
        index_type: refForm.index_type,
        quartile_edition: refForm.quartile_edition,
        subject_area: refForm.subject_area.trim(),
        access_model: refForm.access_model,
        review_duration_est: refForm.review_duration_est.trim() || null,
        doi_or_url: refForm.doi_or_url.trim() || null,
        published_date: refForm.published_date || null,
        is_published: refForm.is_published,
        structure_json: {
          background: refForm.background.trim(),
          objective: refForm.objective.trim(),
          methods: refForm.methods.trim(),
          results: refForm.results.trim(),
        },
      };
      if (editingId) {
        await adminApi.references.update(editingId, payload);
      } else {
        await adminApi.references.create(payload);
      }
      toast.success(t('admin_cms.saved_success'));
      setModalType(null);
      loadData();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common.error');
      setFormErr(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveArt(e) {
    e.preventDefault();
    setSaving(true);
    setFormErr('');
    try {
      const payload = {
        category: artForm.category.trim(),
        title_id: artForm.title_id.trim(),
        title_en: artForm.title_en.trim() || null,
        slug: artForm.slug.trim() || undefined,
        excerpt_id: artForm.excerpt_id.trim() || null,
        excerpt_en: artForm.excerpt_en.trim() || null,
        content_id: artForm.content_id.trim(),
        content_en: artForm.content_en.trim() || null,
        is_published: artForm.is_published,
      };
      if (editingId) {
        await adminApi.articles.update(editingId, payload);
      } else {
        await adminApi.articles.create(payload);
      }
      toast.success(t('admin_cms.saved_success'));
      setModalType(null);
      loadData();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common.error');
      setFormErr(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveFaq(e) {
    e.preventDefault();
    setSaving(true);
    setFormErr('');
    try {
      const payload = {
        question_id: faqForm.question_id.trim(),
        question_en: faqForm.question_en.trim() || faqForm.question_id.trim(),
        answer_id: faqForm.answer_id.trim(),
        answer_en: faqForm.answer_en.trim() || faqForm.answer_id.trim(),
        sort_order: parseInt(faqForm.sort_order, 10) || 0,
      };
      if (editingId) {
        await adminApi.faqs.update(editingId, payload);
      } else {
        await adminApi.faqs.create(payload);
      }
      toast.success(t('admin_cms.saved_success'));
      setModalType(null);
      loadData();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common.error');
      setFormErr(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveTesti(e) {
    e.preventDefault();
    setSaving(true);
    setFormErr('');
    try {
      const payload = {
        name: testiForm.name.trim(),
        institution: testiForm.institution.trim() || null,
        body_id: testiForm.body_id.trim(),
        body_en: testiForm.body_en.trim() || testiForm.body_id.trim(),
        is_approved: testiForm.is_approved,
      };
      if (editingId) {
        await adminApi.testimonials.update(editingId, payload);
      } else {
        await adminApi.testimonials.create(payload);
      }
      toast.success(t('admin_cms.saved_success'));
      setModalType(null);
      loadData();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common.error');
      setFormErr(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === 'ref') await adminApi.references.delete(deleteTarget.id);
      if (deleteTarget.type === 'art') await adminApi.articles.delete(deleteTarget.id);
      if (deleteTarget.type === 'faq') await adminApi.faqs.delete(deleteTarget.id);
      if (deleteTarget.type === 'testi') await adminApi.testimonials.delete(deleteTarget.id);
      toast.success(t('admin_cms.deleted_success'));
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setDeleting(false);
    }
  }

  const subTabs = [
    { key: 'references',   label: t('admin_cms.subtab_references'),   Icon: BookMarked,         addLabel: t('admin_cms.add_reference') },
    { key: 'articles',     label: t('admin_cms.subtab_articles'),     Icon: BookOpenText,       addLabel: t('admin_cms.add_article') },
    { key: 'faqs',         label: t('admin_cms.subtab_faqs'),         Icon: HelpCircle,         addLabel: t('admin_cms.add_faq') },
    { key: 'testimonials', label: t('admin_cms.subtab_testimonials'), Icon: MessageSquareQuote, addLabel: t('admin_cms.add_testimonial') },
  ];

  const activeMeta = subTabs.find((s) => s.key === subTab) || subTabs[0];

  return (
    <div className="space-y-5">
      {/* Header & Sub-Tabs */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading font-bold text-navy text-base sm:text-lg">
              {t('admin_cms.title')}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">{t('admin_cms.subtitle')}</p>
          </div>
          {!isOwner && (
            <Button variant="primary" className="!py-2 !px-3.5 !text-xs" onClick={openCreate}>
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{activeMeta.addLabel}</span>
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap rounded-lg bg-slate-100 p-1 gap-1">
            {subTabs.map(({ key, label, Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setSubTab(key);
                  setSearch('');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  subTab === key
                    ? 'bg-navy text-white shadow-sm'
                    : 'text-slate-700 hover:text-navy'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {(subTab === 'references' || subTab === 'articles') && (
            <div className="w-full sm:w-64">
              <Input
                id="cms_search"
                type="text"
                placeholder={
                  subTab === 'references'
                    ? t('references.search_placeholder')
                    : t('articles.search_placeholder')
                }
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="!py-2 text-xs"
                rightElement={
                  <Search className="w-4 h-4 text-slate-500 pointer-events-none" aria-hidden="true" />
                }
              />
            </div>
          )}
        </div>
      </div>

      {error && <ErrorBox message={error} onRetry={loadData} />}

      {loading ? (
        <AdminTableSkeleton count={4} />
      ) : (
        <>
          {/* SUB-TAB 1: REFERENSI PAPER */}
          {subTab === 'references' && (
            refsList.length === 0 ? (
              <EmptyState
                icon={<BookMarked className="w-7 h-7" aria-hidden="true" />}
                title={t('admin_cms.empty_references')}
              />
            ) : (
              <div className="space-y-3">
                {refsList.map((r) => (
                  <div key={r.id} className="card space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <IndexTypeBadge indexType={r.index_type} />
                          <QuartileBadge quartile={r.quartile_edition} />
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-cream border border-cream-dark text-navy">
                            {r.subject_area}
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                              r.is_published
                                ? 'bg-emerald-50 text-emerald-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {r.is_published ? t('admin_cms.status_published') : t('admin_cms.status_draft')}
                          </span>
                        </div>
                        <h3 className="font-heading font-bold text-sm sm:text-base text-navy">
                          {r.title}
                        </h3>
                        <p className="text-xs text-slate-600">
                          <strong className="text-teal-dark">{r.journal_name}</strong>
                          {r.publisher ? ` · ${r.publisher}` : ''}
                          {r.issn ? ` · ISSN ${r.issn}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isOwner ? (
                          <OwnerReadOnlyPill label={t('owner.badge')} />
                        ) : (
                          <>
                            <Button
                              variant="secondary"
                              className="!py-1.5 !px-3 !text-xs !min-h-[36px]"
                              onClick={() => openEditRef(r)}
                            >
                              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Edit</span>
                            </Button>
                            <Button
                              variant="danger"
                              className="!py-1.5 !px-3 !text-xs !min-h-[36px]"
                              onClick={() =>
                                setDeleteTarget({ type: 'ref', id: r.id, label: r.title })
                              }
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {/* SUB-TAB 2: ARTIKEL BLOG */}
          {subTab === 'articles' && (
            articlesList.length === 0 ? (
              <EmptyState
                icon={<BookOpenText className="w-7 h-7" aria-hidden="true" />}
                title={t('admin_cms.empty_articles')}
              />
            ) : (
              <div className="space-y-3">
                {articlesList.map((a) => (
                  <div key={a.id} className="card flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="px-2.5 py-0.5 rounded-full bg-teal-light text-teal-dark font-semibold">
                          {a.category}
                        </span>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            a.is_published
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {a.is_published ? t('admin_cms.status_published') : t('admin_cms.status_draft')}
                        </span>
                        <span className="font-mono text-slate-500">/artikel/{a.slug}</span>
                      </div>
                      <h3 className="font-heading font-bold text-sm sm:text-base text-navy">
                        {lang === 'en' ? a.title_en || a.title_id : a.title_id}
                      </h3>
                      {(a.excerpt_id || a.excerpt_en) && (
                        <p className="text-xs text-slate-600 line-clamp-2">
                          {lang === 'en' ? a.excerpt_en || a.excerpt_id : a.excerpt_id}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isOwner ? (
                        <OwnerReadOnlyPill label={t('owner.badge')} />
                      ) : (
                        <>
                          <Button
                            variant="secondary"
                            className="!py-1.5 !px-3 !text-xs !min-h-[36px]"
                            onClick={() => openEditArt(a)}
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </Button>
                          <Button
                            variant="danger"
                            className="!py-1.5 !px-3 !text-xs !min-h-[36px]"
                            onClick={() =>
                              setDeleteTarget({ type: 'art', id: a.id, label: a.title_id })
                            }
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {/* SUB-TAB 3: FAQ */}
          {subTab === 'faqs' && (
            faqsList.length === 0 ? (
              <EmptyState
                icon={<HelpCircle className="w-7 h-7" aria-hidden="true" />}
                title={t('admin_cms.empty_faqs')}
              />
            ) : (
              <div className="space-y-3">
                {faqsList.map((f) => (
                  <div key={f.id} className="card flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <span className="text-[11px] font-mono font-bold text-teal-dark">
                        #{f.sort_order}
                      </span>
                      <h3 className="font-heading font-bold text-sm text-navy">
                        {lang === 'en' ? f.question_en || f.question_id : f.question_id}
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {lang === 'en' ? f.answer_en || f.answer_id : f.answer_id}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isOwner ? (
                        <OwnerReadOnlyPill label={t('owner.badge')} />
                      ) : (
                        <>
                          <Button
                            variant="secondary"
                            className="!py-1.5 !px-3 !text-xs !min-h-[36px]"
                            onClick={() => openEditFaq(f)}
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </Button>
                          <Button
                            variant="danger"
                            className="!py-1.5 !px-3 !text-xs !min-h-[36px]"
                            onClick={() =>
                              setDeleteTarget({ type: 'faq', id: f.id, label: f.question_id })
                            }
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {/* SUB-TAB 4: TESTIMONI */}
          {subTab === 'testimonials' && (
            testisList.length === 0 ? (
              <EmptyState
                icon={<MessageSquareQuote className="w-7 h-7" aria-hidden="true" />}
                title={t('admin_cms.empty_testimonials')}
              />
            ) : (
              <div className="space-y-3">
                {testisList.map((tm) => (
                  <div key={tm.id} className="card flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-heading font-bold text-sm text-navy">{tm.name}</h3>
                        {tm.institution && (
                          <span className="text-xs text-slate-500">· {tm.institution}</span>
                        )}
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            tm.is_approved
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {tm.is_approved ? t('admin_cms.status_approved') : t('admin_cms.status_hidden')}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        &ldquo;{lang === 'en' ? tm.body_en || tm.body_id : tm.body_id}&rdquo;
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isOwner ? (
                        <OwnerReadOnlyPill label={t('owner.badge')} />
                      ) : (
                        <>
                          <Button
                            variant="secondary"
                            className="!py-1.5 !px-3 !text-xs !min-h-[36px]"
                            onClick={() => openEditTesti(tm)}
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </Button>
                          <Button
                            variant="danger"
                            className="!py-1.5 !px-3 !text-xs !min-h-[36px]"
                            onClick={() =>
                              setDeleteTarget({ type: 'testi', id: tm.id, label: tm.name })
                            }
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </>
      )}

      {/* MODAL: REFERENSI PAPER */}
      <Modal
        open={modalType === 'ref' && !isOwner}
        title={editingId ? t('admin_cms.edit_reference') : t('admin_cms.add_reference')}
        onClose={() => setModalType(null)}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveRef} className="space-y-3.5 max-h-[75vh] overflow-y-auto pr-1">
          <div className="grid sm:grid-cols-2 gap-3">
            <Select
              id="ref_type"
              label={t('admin_cms.ref_type')}
              value={refForm.entry_type}
              onChange={(e) => setRefForm({ ...refForm, entry_type: e.target.value })}
            >
              <option value="paper_review">{t('references.type_paper_review')}</option>
              <option value="target_journal">{t('references.type_target_journal')}</option>
            </Select>
            <Input
              id="ref_subject"
              label={t('admin_cms.ref_subject')}
              value={refForm.subject_area}
              onChange={(e) => setRefForm({ ...refForm, subject_area: e.target.value })}
              required
            />
          </div>

          <Input
            id="ref_title"
            label={t('admin_cms.ref_title')}
            value={refForm.title}
            onChange={(e) => setRefForm({ ...refForm, title: e.target.value })}
            required
          />

          <div className="grid sm:grid-cols-2 gap-3">
            <Input
              id="ref_journal"
              label={t('admin_cms.ref_journal')}
              value={refForm.journal_name}
              onChange={(e) => setRefForm({ ...refForm, journal_name: e.target.value })}
              required
            />
            <Input
              id="ref_publisher"
              label={t('admin_cms.ref_publisher')}
              value={refForm.publisher}
              onChange={(e) => setRefForm({ ...refForm, publisher: e.target.value })}
            />
          </div>

          <div className="grid sm:grid-cols-4 gap-3">
            <Select
              id="ref_index"
              label={t('admin_cms.ref_index')}
              value={refForm.index_type}
              onChange={(e) => setRefForm({ ...refForm, index_type: e.target.value })}
            >
              <option value="Scopus">Scopus</option>
              <option value="Web of Science">Web of Science</option>
              <option value="Both">Both</option>
            </Select>
            <Select
              id="ref_quartile"
              label={t('admin_cms.ref_quartile')}
              value={refForm.quartile_edition}
              onChange={(e) => setRefForm({ ...refForm, quartile_edition: e.target.value })}
            >
              {['Q1', 'Q2', 'Q3', 'Q4', 'SCIE', 'SSCI', 'ESCI'].map((q) => (
                <option key={q} value={q}>
                  {q}
                </option>
              ))}
            </Select>
            <Select
              id="ref_access"
              label={t('admin_cms.ref_access')}
              value={refForm.access_model}
              onChange={(e) => setRefForm({ ...refForm, access_model: e.target.value })}
            >
              <option value="Open Access">Open Access</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Subscription">Subscription</option>
            </Select>
            <Input
              id="ref_issn"
              label={t('admin_cms.ref_issn')}
              value={refForm.issn}
              onChange={(e) => setRefForm({ ...refForm, issn: e.target.value })}
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <Input
              id="ref_duration"
              label={t('admin_cms.ref_duration')}
              value={refForm.review_duration_est}
              onChange={(e) => setRefForm({ ...refForm, review_duration_est: e.target.value })}
            />
            <Input
              id="ref_date"
              type="date"
              label={t('admin_cms.ref_date')}
              value={refForm.published_date}
              onChange={(e) => setRefForm({ ...refForm, published_date: e.target.value })}
            />
            <Input
              id="ref_url"
              label={t('admin_cms.ref_url')}
              value={refForm.doi_or_url}
              onChange={(e) => setRefForm({ ...refForm, doi_or_url: e.target.value })}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3 pt-1">
            <Textarea
              id="ref_bg"
              label={t('references.struct_background')}
              rows={2}
              value={refForm.background}
              onChange={(e) => setRefForm({ ...refForm, background: e.target.value })}
            />
            <Textarea
              id="ref_obj"
              label={t('references.struct_objective')}
              rows={2}
              value={refForm.objective}
              onChange={(e) => setRefForm({ ...refForm, objective: e.target.value })}
            />
            <Textarea
              id="ref_met"
              label={t('references.struct_methods')}
              rows={2}
              value={refForm.methods}
              onChange={(e) => setRefForm({ ...refForm, methods: e.target.value })}
            />
            <Textarea
              id="ref_res"
              label={t('references.struct_results')}
              rows={2}
              value={refForm.results}
              onChange={(e) => setRefForm({ ...refForm, results: e.target.value })}
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-navy cursor-pointer">
            <input
              type="checkbox"
              checked={refForm.is_published}
              onChange={(e) => setRefForm({ ...refForm, is_published: e.target.checked })}
              className="rounded border-slate-300 text-teal focus:ring-teal"
            />
            <span>{t('admin_cms.published_status')}</span>
          </label>

          {formErr && <p role="alert" className="text-red-700 text-xs font-medium">{formErr}</p>}

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => setModalType(null)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="primary" className="flex-1" disabled={saving}>
              {saving ? <Spinner size="sm" /> : t('common.save')}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: ARTIKEL BLOG */}
      <Modal
        open={modalType === 'art' && !isOwner}
        title={editingId ? t('admin_cms.edit_article') : t('admin_cms.add_article')}
        onClose={() => setModalType(null)}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveArt} className="space-y-3.5 max-h-[75vh] overflow-y-auto pr-1">
          <div className="grid sm:grid-cols-2 gap-3">
            <Input
              id="art_cat"
              label={t('admin_cms.art_category')}
              value={artForm.category}
              onChange={(e) => setArtForm({ ...artForm, category: e.target.value })}
              required
            />
            <Input
              id="art_slug"
              label={t('admin_cms.art_slug')}
              value={artForm.slug}
              onChange={(e) => setArtForm({ ...artForm, slug: e.target.value })}
            />
          </div>
          <Input
            id="art_title_id"
            label={t('admin_cms.art_title_id')}
            value={artForm.title_id}
            onChange={(e) => setArtForm({ ...artForm, title_id: e.target.value })}
            required
          />
          <Input
            id="art_title_en"
            label={t('admin_cms.art_title_en')}
            value={artForm.title_en}
            onChange={(e) => setArtForm({ ...artForm, title_en: e.target.value })}
          />
          <div className="grid sm:grid-cols-2 gap-3">
            <Textarea
              id="art_ex_id"
              label={t('admin_cms.art_excerpt_id')}
              rows={2}
              value={artForm.excerpt_id}
              onChange={(e) => setArtForm({ ...artForm, excerpt_id: e.target.value })}
            />
            <Textarea
              id="art_ex_en"
              label={t('admin_cms.art_excerpt_en')}
              rows={2}
              value={artForm.excerpt_en}
              onChange={(e) => setArtForm({ ...artForm, excerpt_en: e.target.value })}
            />
          </div>
          <Textarea
            id="art_con_id"
            label={t('admin_cms.art_content_id')}
            rows={5}
            value={artForm.content_id}
            onChange={(e) => setArtForm({ ...artForm, content_id: e.target.value })}
            required
          />
          <Textarea
            id="art_con_en"
            label={t('admin_cms.art_content_en')}
            rows={4}
            value={artForm.content_en}
            onChange={(e) => setArtForm({ ...artForm, content_en: e.target.value })}
          />
          <label className="flex items-center gap-2 text-xs font-semibold text-navy cursor-pointer">
            <input
              type="checkbox"
              checked={artForm.is_published}
              onChange={(e) => setArtForm({ ...artForm, is_published: e.target.checked })}
              className="rounded border-slate-300 text-teal focus:ring-teal"
            />
            <span>{t('admin_cms.published_status')}</span>
          </label>
          {formErr && <p role="alert" className="text-red-700 text-xs font-medium">{formErr}</p>}
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => setModalType(null)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="primary" className="flex-1" disabled={saving}>
              {saving ? <Spinner size="sm" /> : t('common.save')}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: FAQ */}
      <Modal
        open={modalType === 'faq' && !isOwner}
        title={editingId ? t('admin_cms.edit_faq') : t('admin_cms.add_faq')}
        onClose={() => setModalType(null)}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveFaq} className="space-y-3.5 max-h-[75vh] overflow-y-auto pr-1">
          <Input
            id="faq_order"
            type="number"
            label={t('admin_cms.faq_order')}
            value={faqForm.sort_order}
            onChange={(e) => setFaqForm({ ...faqForm, sort_order: e.target.value })}
          />
          <Input
            id="faq_q_id"
            label={t('admin_cms.faq_q_id')}
            value={faqForm.question_id}
            onChange={(e) => setFaqForm({ ...faqForm, question_id: e.target.value })}
            required
          />
          <Input
            id="faq_q_en"
            label={t('admin_cms.faq_q_en')}
            value={faqForm.question_en}
            onChange={(e) => setFaqForm({ ...faqForm, question_en: e.target.value })}
          />
          <Textarea
            id="faq_a_id"
            label={t('admin_cms.faq_a_id')}
            rows={3}
            value={faqForm.answer_id}
            onChange={(e) => setFaqForm({ ...faqForm, answer_id: e.target.value })}
            required
          />
          <Textarea
            id="faq_a_en"
            label={t('admin_cms.faq_a_en')}
            rows={3}
            value={faqForm.answer_en}
            onChange={(e) => setFaqForm({ ...faqForm, answer_en: e.target.value })}
          />
          {formErr && <p role="alert" className="text-red-700 text-xs font-medium">{formErr}</p>}
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => setModalType(null)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="primary" className="flex-1" disabled={saving}>
              {saving ? <Spinner size="sm" /> : t('common.save')}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: TESTIMONI */}
      <Modal
        open={modalType === 'testi' && !isOwner}
        title={editingId ? t('admin_cms.edit_testimonial') : t('admin_cms.add_testimonial')}
        onClose={() => setModalType(null)}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveTesti} className="space-y-3.5 max-h-[75vh] overflow-y-auto pr-1">
          <div className="grid sm:grid-cols-2 gap-3">
            <Input
              id="testi_name"
              label={t('admin_cms.testi_name')}
              value={testiForm.name}
              onChange={(e) => setTestiForm({ ...testiForm, name: e.target.value })}
              required
            />
            <Input
              id="testi_inst"
              label={t('admin_cms.testi_inst')}
              value={testiForm.institution}
              onChange={(e) => setTestiForm({ ...testiForm, institution: e.target.value })}
            />
          </div>
          <Textarea
            id="testi_body_id"
            label={t('admin_cms.testi_body_id')}
            rows={3}
            value={testiForm.body_id}
            onChange={(e) => setTestiForm({ ...testiForm, body_id: e.target.value })}
            required
          />
          <Textarea
            id="testi_body_en"
            label={t('admin_cms.testi_body_en')}
            rows={3}
            value={testiForm.body_en}
            onChange={(e) => setTestiForm({ ...testiForm, body_en: e.target.value })}
          />
          <label className="flex items-center gap-2 text-xs font-semibold text-navy cursor-pointer">
            <input
              type="checkbox"
              checked={testiForm.is_approved}
              onChange={(e) => setTestiForm({ ...testiForm, is_approved: e.target.checked })}
              className="rounded border-slate-300 text-teal focus:ring-teal"
            />
            <span>{t('admin_cms.testi_approved')}</span>
          </label>
          {formErr && <p role="alert" className="text-red-700 text-xs font-medium">{formErr}</p>}
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => setModalType(null)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="primary" className="flex-1" disabled={saving}>
              {saving ? <Spinner size="sm" /> : t('common.save')}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: KONFIRMASI HAPUS */}
      <Modal
        open={Boolean(deleteTarget) && !isOwner}
        title={t('common.yes')}
        onClose={() => setDeleteTarget(null)}
      >
        <p className="text-slate-600 text-sm mb-2">{t('admin_cms.confirm_delete')}</p>
        {deleteTarget?.label && (
          <p className="text-xs font-semibold text-navy bg-cream p-2.5 rounded-lg border border-cream-dark mb-4 line-clamp-2">
            {deleteTarget.label}
          </p>
        )}
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={() => setDeleteTarget(null)}>
            {t('common.cancel')}
          </Button>
          <Button variant="danger" className="flex-1" onClick={handleConfirmDelete} disabled={deleting}>
            {deleting ? <Spinner size="sm" /> : t('common.yes')}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

