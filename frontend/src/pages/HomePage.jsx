import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookMarked,
  BookOpen,
  BookOpenCheck,
  CalendarDays,
  ChevronDown,
  ClipboardCheck,
  Compass,
  FileCheck2,
  FilePenLine,
  FileSearch,
  FileUp,
  GraduationCap,
  Mail,
  MapPin,
  MessageSquareQuote,
  MessageSquareText,
  Phone,
  Search,
  SearchCheck,
  Send,
  ShieldCheck,
  Star,
  Target,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { publicApi, services as servicesApi } from '../lib/api';
import { ErrorBox } from '../components/ui';
import {
  BatchListSkeleton,
  ReferenceListSkeleton,
  ServicesSkeleton,
} from '../components/Skeletons';
import BatchCard from '../components/BatchCard';
import ReferenceCard from '../components/ReferenceCard';
import CountUp from '../components/CountUp';
import Reveal from '../components/Reveal';
import { SITE } from '../config/site';

function formatIDR(amount) {
  if (!amount || Number(amount) === 0) return null;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(Number(amount));
}

// ─── Gambar Visual Hero ──────────────────────────────────────────────────────
function HeroIllustration({ subtitle }) {
  return (
    <div className="relative w-full">
      <div
        className="absolute -inset-3 rounded-3xl bg-teal/20 blur-2xl opacity-60 pointer-events-none"
        aria-hidden="true"
      />
      <figure className="relative rounded-2xl border border-white/20 bg-white/[0.06] backdrop-blur-sm p-3 sm:p-4 shadow-2xl overflow-hidden">
        {/* Garis aksen atas */}
        <div
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-teal via-teal-light to-gold/80"
          aria-hidden="true"
        />

        {/* Gambar Hero */}
        <div className="rounded-xl overflow-hidden border border-white/15 bg-navy-dark">
          <img
            src="/hero-illustration.jpg"
            alt={subtitle}
            width="1024"
            height="768"
            className="w-full h-auto aspect-[4/3] object-cover object-center block"
          />
        </div>

        {/* Keterangan ringkas */}
        <figcaption className="mt-3 px-1 flex items-center gap-2 text-xs text-teal-light">
          <BookOpenCheck className="w-4 h-4 text-teal shrink-0" aria-hidden="true" />
          <span className="font-medium leading-snug">{subtitle}</span>
        </figcaption>
      </figure>
    </div>
  );
}

// ─── Hero ─────────────────────────────────────────────────────────────────────
function Hero() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const consultHref = user ? '/dashboard' : '/masuk';

  const heroBadges = [
    { key: 'indexed', label: t('hero.pill_indexed'), Icon: BookOpenCheck },
    { key: 'confidential', label: t('hero.pill_confidential'), Icon: ShieldCheck },
    { key: 'transparent', label: t('hero.pill_transparent'), Icon: ClipboardCheck },
  ];

  return (
    <section
      id="beranda"
      className="relative bg-gradient-to-br from-navy via-navy to-navy-mid min-h-[calc(100vh-1rem)] flex items-center overflow-hidden pt-16"
    >
      {/* Background decorations */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute -top-24 right-0 w-[28rem] h-[28rem] bg-teal/15 rounded-full blur-3xl" />
        <div className="absolute bottom-10 -left-16 w-80 h-80 bg-navy-mid/60 rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24 w-full">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left: Eyebrow badge, judul besar, deskripsi, dua tombol, dan tiga lencana */}
          <div className="lg:col-span-7 animate-slide-up">
            <div className="inline-flex items-center gap-2 bg-white/10 border border-teal/40 rounded-full px-4 py-1.5 mb-6">
              <Award className="w-4 h-4 text-teal" aria-hidden="true" />
              <span className="text-teal-light text-xs font-semibold tracking-wide">
                {t('hero.badge')}
              </span>
            </div>

            <h1 className="font-heading font-extrabold text-3xl sm:text-4xl lg:text-5xl text-white leading-[1.15] tracking-tight mb-5">
              {t('hero.title')}
            </h1>

            <p className="text-white/85 text-base sm:text-lg leading-relaxed mb-8 max-w-xl">
              {t('hero.desc')}
            </p>

            {/* Dua tombol: Emas terisi (HANYA satu tombol ajakan utama di layar) & Putih berkontur */}
            <div className="flex flex-wrap gap-3.5 mb-8">
              <Link to={consultHref} className="btn-gold w-full sm:w-auto text-base px-7 py-3.5">
                <span>{t('hero.cta')}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <a href="#layanan" className="btn-outline-white w-full sm:w-auto text-base px-7 py-3.5">
                {t('hero.cta2')}
              </a>
            </div>

            {/* Tiga lencana ringkas */}
            <div className="flex flex-wrap gap-2.5">
              {heroBadges.map(({ key, label, Icon }) => (
                <span
                  key={key}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3.5 py-1.5 text-xs font-medium text-teal-light"
                >
                  <Icon className="w-3.5 h-3.5 text-teal shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Right: Visual Hero */}
          <div className="lg:col-span-5 w-full animate-fade-in">
            <HeroIllustration subtitle={t('hero.image_sub')} />
          </div>
        </div>
      </div>

      {/* Wave divider */}
      <div className="absolute bottom-0 left-0 right-0 pointer-events-none" aria-hidden="true">
        <svg viewBox="0 0 1200 80" preserveAspectRatio="none" className="w-full h-10 text-cream block" fill="currentColor">
          <path d="M0,80 C300,0 900,80 1200,0 L1200,80 Z" />
        </svg>
      </div>
    </section>
  );
}

// ─── Mini-Widget Cek ID Paper (Tepat di bawah Hero) ──────────────────────────
function PaperTrackingMiniWidget() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [code, setCode] = useState('');

  function handleTrack(e) {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    navigate(cleaned ? `/cek-paper?code=${encodeURIComponent(cleaned)}` : '/cek-paper');
  }

  return (
    <section aria-label={t('tracking.title')} className="bg-cream pt-8 pb-4">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-md shadow-navy/5 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 border-l-4 border-l-teal">
          <div className="flex items-start gap-3.5 max-w-xl">
            <div className="w-11 h-11 rounded-xl bg-teal-light text-teal-dark flex items-center justify-center shrink-0 mt-0.5">
              <FileSearch className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-heading font-bold text-navy text-base sm:text-lg leading-snug">
                {t('tracking.widget_title')}
              </h2>
              <p className="text-slate-600 text-xs sm:text-sm mt-1 leading-relaxed">
                {t('tracking.widget_desc')}
              </p>
            </div>
          </div>

          <form onSubmit={handleTrack} className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto lg:min-w-[360px]">
            <label htmlFor="home-paper-code" className="sr-only">
              {t('tracking.input_label')}
            </label>
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="home-paper-code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder={t('tracking.input_placeholder')}
                maxLength={25}
                className="input !pl-10 !py-2.5 !text-sm font-mono uppercase tracking-wider"
              />
            </div>
            <button type="submit" className="btn-primary !py-2.5 !px-5 whitespace-nowrap shrink-0">
              <span>{t('tracking.widget_btn')}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

// ─── Live Counter Statistik Beranda (dari /api/public/stats) ─────────────────
function LiveStatsSection() {
  const { t } = useTranslation();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    publicApi.stats
      .get()
      .then((res) => setStats(res.data || null))
      .catch(() => setStats(null));
  }, []);

  if (!stats) return null;

  const hasRating = Number(stats.total_ratings) > 0 && stats.avg_rating !== null;

  const cards = [
    {
      key: 'papers',
      Icon: FileCheck2,
      value: Number(stats.published_papers) || 0,
      suffix: '+',
      label: t('stats_home.published_papers'),
    },
    {
      key: 'clients',
      Icon: Users,
      value: Number(stats.clients_served) || 0,
      suffix: '+',
      label: t('stats_home.clients_served'),
    },
    {
      key: 'journals',
      Icon: BookMarked,
      value: Number(stats.partner_journals) || 0,
      suffix: '+',
      label: t('stats_home.partner_journals'),
    },
  ];

  return (
    <section aria-label={t('stats_home.title')} className="py-12 bg-cream">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="rounded-2xl bg-gradient-to-br from-navy via-navy-mid to-navy text-white p-6 sm:p-8 shadow-lg border border-white/10">
            <div className="text-center mb-6">
              <span className="inline-flex items-center gap-1.5 text-teal-light text-xs font-semibold uppercase tracking-wider">
                <Award className="w-3.5 h-3.5 text-teal" aria-hidden="true" />
                <span>{t('stats_home.badge')}</span>
              </span>
              <h2 className="font-heading font-bold text-xl sm:text-2xl text-white mt-1">
                {t('stats_home.title')}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {cards.map(({ key, Icon, value, suffix, label }) => (
                <div
                  key={key}
                  className="rounded-xl bg-white/[0.07] border border-white/15 p-4 flex items-center gap-3.5"
                >
                  <div className="w-11 h-11 rounded-xl bg-teal/20 text-teal-light flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-heading font-extrabold text-2xl sm:text-3xl text-white leading-none">
                      <CountUp value={value} />
                      <span className="text-gold">{suffix}</span>
                    </p>
                    <p className="text-xs text-slate-200 mt-1.5 leading-snug">{label}</p>
                  </div>
                </div>
              ))}

              {/* Kartu 4: Rata-rata Rating / Kualitas Terverifikasi */}
              <div className="rounded-xl bg-white/[0.07] border border-white/15 p-4 flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-gold/20 text-gold flex items-center justify-center shrink-0">
                  <Star className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  {hasRating ? (
                    <>
                      <p className="font-heading font-extrabold text-2xl sm:text-3xl text-white leading-none">
                        {Number(stats.avg_rating).toFixed(1)}
                        <span className="text-sm font-semibold text-gold ml-0.5">/5</span>
                      </p>
                      <p className="text-xs text-slate-200 mt-1.5 leading-snug">
                        {t('stats_home.rating_count', { count: stats.total_ratings })}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-heading font-extrabold text-base sm:text-lg text-white leading-snug">
                        Scopus &amp; WoS
                      </p>
                      <p className="text-xs text-slate-200 mt-1 leading-snug">
                        {t('stats_home.rating_verified')}
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// ─── Why Choose Us (4 short points) ───────────────────────────────────────────
function WhyChooseUs() {
  const { t } = useTranslation();
  const points = [
    { key: 'p1', Icon: Target },
    { key: 'p2', Icon: GraduationCap },
    { key: 'p3', Icon: ClipboardCheck },
    { key: 'p4', Icon: ShieldCheck },
  ];

  return (
    <section id="kenapa-kami" className="py-20 bg-cream">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal className="text-center mb-12">
          <h2 className="section-title mb-3">{t('why.title')}</h2>
          <p className="section-subtitle mx-auto">{t('why.subtitle')}</p>
        </Reveal>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {points.map(({ key, Icon }, i) => (
            <Reveal key={key} delay={i * 75} className="h-full">
              <div className="h-full bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:border-teal hover:shadow-md hover:-translate-y-1 transition-all duration-200 ease-out">
                <div className="w-12 h-12 rounded-xl bg-teal-light text-teal-dark flex items-center justify-center mb-4">
                  <Icon className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="font-heading font-bold text-navy text-base mb-2">
                  {t(`why.${key}_title`)}
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed">
                  {t(`why.${key}_desc`)}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Services ─────────────────────────────────────────────────────────────────
const SERVICE_ICONS = [BookOpen, FilePenLine, SearchCheck, Compass, FileCheck2, MessageSquareText];

function Services() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.slice(0, 2) || 'id';
  const [svcs, setSvcs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  function loadServices() {
    setLoading(true);
    setError(null);
    servicesApi.list()
      .then((d) => setSvcs(d.data || []))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadServices();
  }, []);

  return (
    <section id="layanan" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal className="text-center mb-12">
          <div className="inline-block bg-teal-light text-teal-dark text-xs font-semibold px-3.5 py-1 rounded-full mb-4 border border-teal/25">
            {t('nav.services')}
          </div>
          <h2 className="section-title mb-3">{t('services.title')}</h2>
          <p className="section-subtitle mx-auto">{t('services.subtitle')}</p>
        </Reveal>

        {loading && <ServicesSkeleton count={6} />}

        {error && !loading && (
          <div className="max-w-lg mx-auto">
            <ErrorBox message={t('common.error')} onRetry={loadServices} />
          </div>
        )}

        {!loading && !error && (
          <>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {svcs.map((svc, i) => {
                const name = lang === 'en' ? svc.name_en : svc.name_id;
                const desc = lang === 'en' ? svc.description_en : svc.description_id;
                const price = formatIDR(svc.price);
                const ServiceIcon = SERVICE_ICONS[i % SERVICE_ICONS.length];
                return (
                  <Reveal key={svc.id} delay={(i % 3) * 75} className="h-full">
                    <div
                      className="group relative h-full flex flex-col bg-cream rounded-2xl p-6 border border-cream-dark
                                 hover:bg-white hover:border-teal hover:shadow-lg hover:-translate-y-1
                                 transition-all duration-200 ease-out"
                    >
                      <div className="w-12 h-12 rounded-xl bg-teal-light text-teal-dark flex items-center justify-center mb-4
                                      group-hover:bg-teal group-hover:text-navy transition-colors duration-200">
                        <ServiceIcon className="w-6 h-6" aria-hidden="true" />
                      </div>
                      <h3 className="font-heading font-bold text-navy text-base mb-2">{name}</h3>
                      <p className="text-slate-600 text-sm leading-relaxed mb-4 line-clamp-3 flex-1">{desc}</p>
                      {price && (
                        <div className="pt-3 border-t border-slate-200/80 text-teal-dark font-bold text-sm">
                          {t('services.price_prefix')} {price}
                        </div>
                      )}
                      <div
                        className="absolute inset-x-0 bottom-0 h-1 bg-teal rounded-b-2xl transform scale-x-0 group-hover:scale-x-100 transition-transform duration-200 origin-left"
                        aria-hidden="true"
                      />
                    </div>
                  </Reveal>
                );
              })}
            </div>
            {svcs.some((s) => formatIDR(s.price)) && (
              <p className="text-center text-slate-600 text-xs mt-6">{t('services.price_note')}</p>
            )}
          </>
        )}
      </div>
    </section>
  );
}

// ─── 3 Jadwal Batch Terdekat ──────────────────────────────────────────────────
function UpcomingBatches() {
  const { t } = useTranslation();
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    publicApi.batches
      .list({ limit: 3 })
      .then((res) => setBatches(res.data || []))
      .catch(() => setBatches([]))
      .finally(() => setLoading(false));
  }, []);

  if (!loading && batches.length === 0) return null;

  return (
    <section id="program-batch" className="py-20 bg-cream border-y border-cream-dark/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-teal-light text-teal-dark text-xs font-semibold px-3.5 py-1 rounded-full mb-3 border border-teal/25">
              <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('programs.badge')}</span>
            </div>
            <h2 className="section-title">{t('programs.home_title')}</h2>
            <p className="section-subtitle">{t('programs.home_subtitle')}</p>
          </div>

          <Link to="/program" className="btn-secondary whitespace-nowrap shrink-0 self-start md:self-auto">
            <span>{t('programs.view_all')}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </Reveal>

        {loading ? (
          <BatchListSkeleton count={3} />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {batches.map((batch) => (
              <BatchCard key={batch.id} batch={batch} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

// ─── 3 Referensi Paper Terbaru ────────────────────────────────────────────────
function LatestReferencesSection() {
  const { t } = useTranslation();
  const [refs, setRefs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    publicApi.references
      .list({ limit: 3 })
      .then((res) => setRefs(res.data || []))
      .catch(() => setRefs([]))
      .finally(() => setLoading(false));
  }, []);

  if (!loading && refs.length === 0) return null;

  return (
    <section id="referensi-terbaru" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-teal-light text-teal-dark text-xs font-semibold px-3.5 py-1 rounded-full mb-3 border border-teal/25">
              <BookMarked className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('references.badge')}</span>
            </div>
            <h2 className="section-title">{t('references.home_title')}</h2>
            <p className="section-subtitle">{t('references.home_subtitle')}</p>
          </div>

          <Link to="/referensi-paper" className="btn-secondary whitespace-nowrap shrink-0 self-start md:self-auto">
            <span>{t('references.view_all')}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </Reveal>

        {loading ? (
          <ReferenceListSkeleton count={3} />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {refs.map((item) => (
              <ReferenceCard key={item.uuid} item={item} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

// ─── How it works ─────────────────────────────────────────────────────────────
function HowItWorks() {
  const { t } = useTranslation();
  const steps = [
    { n: 1, key: 'step1', Icon: UserPlus },
    { n: 2, key: 'step2', Icon: FileUp },
    { n: 3, key: 'step3', Icon: Users },
    { n: 4, key: 'step4', Icon: Send },
  ];
  return (
    <section id="cara-kerja" className="py-20 bg-cream">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal className="text-center mb-12">
          <h2 className="section-title mb-3">{t('how.title')}</h2>
          <p className="section-subtitle mx-auto">{t('how.subtitle')}</p>
        </Reveal>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map(({ n, key, Icon }, i) => (
            <Reveal key={n} delay={i * 75} className="relative text-center">
              {i < steps.length - 1 && (
                <div className="hidden lg:block absolute top-8 left-1/2 w-full h-0.5 bg-teal/30" aria-hidden="true" />
              )}
              <div className="relative inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-navy text-teal-light mb-4 mx-auto shadow-md">
                <Icon className="w-7 h-7" aria-hidden="true" />
                <span className="absolute -top-2 -right-2 w-7 h-7 bg-teal rounded-full text-navy text-xs font-extrabold flex items-center justify-center shadow-sm border-2 border-cream">
                  {n}
                </span>
              </div>
              <h3 className="font-heading font-bold text-navy text-base mb-2">
                {t(`how.${key}_title`)}
              </h3>
              <p className="text-slate-600 text-sm leading-relaxed">
                {t(`how.${key}_desc`)}
              </p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Testimonials (dinamis dari /api/public/testimonials + fallback aman) ─────
function TestimonialsSection() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.slice(0, 2) || 'id';
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    publicApi.testimonials
      .list()
      .then((res) => setItems(res.data || []))
      .catch(() => setItems([]))
      .finally(() => setLoaded(true));
  }, []);

  if (!loaded) return null;

  return (
    <section id="testimoni" className="py-20 bg-cream border-t border-cream-dark/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal className="text-center mb-12">
          <div className="inline-flex items-center gap-1.5 bg-teal-light text-teal-dark text-xs font-semibold px-3.5 py-1 rounded-full mb-3 border border-teal/25">
            <MessageSquareQuote className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('testimonials.title')}</span>
          </div>
          <h2 className="section-title mb-3">{t('testimonials.title')}</h2>
          <p className="section-subtitle mx-auto">{t('testimonials.subtitle')}</p>
        </Reveal>

        {items.length === 0 ? (
          <div className="max-w-2xl mx-auto card text-center py-8 px-6">
            <MessageSquareQuote className="w-8 h-8 text-teal-dark mx-auto mb-3" aria-hidden="true" />
            <p className="text-sm text-slate-600 leading-relaxed">{t('testimonials.empty')}</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.slice(0, 6).map((tm) => (
              <div
                key={tm.id}
                className="card flex flex-col justify-between gap-4 border-t-4 border-t-teal"
              >
                <div className="space-y-3">
                  <MessageSquareQuote className="w-6 h-6 text-teal-dark" aria-hidden="true" />
                  <p className="text-sm text-slate-700 leading-relaxed">
                    &ldquo;{lang === 'en' ? tm.body_en || tm.body_id : tm.body_id}&rdquo;
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100">
                  <p className="font-heading font-bold text-sm text-navy">{tm.name}</p>
                  {tm.institution && (
                    <p className="text-xs text-slate-600 mt-0.5">{tm.institution}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

// ─── FAQ (dinamis dari /api/public/faqs dengan fallback i18n aman) ────────────
function FAQ() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.slice(0, 2) || 'id';
  const [open, setOpen] = useState(null);
  const [dbFaqs, setDbFaqs] = useState([]);

  useEffect(() => {
    publicApi.faqs
      .list()
      .then((res) => setDbFaqs(res.data || []))
      .catch(() => setDbFaqs([]));
  }, []);

  const fallbackItems = [1, 2, 3, 4, 5, 6].map((n) => ({
    id: `fallback-${n}`,
    q: t(`faq.q${n}`),
    a: t(`faq.a${n}`),
  }));

  const items =
    dbFaqs.length > 0
      ? dbFaqs.map((f) => ({
          id: f.id,
          q: lang === 'en' ? f.question_en || f.question_id : f.question_id,
          a: lang === 'en' ? f.answer_en || f.answer_id : f.answer_id,
        }))
      : fallbackItems;

  return (
    <section id="faq" className="py-20 bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal className="text-center mb-12">
          <h2 className="section-title mb-3">{t('faq.title')}</h2>
          <p className="section-subtitle mx-auto">{t('faq.subtitle')}</p>
        </Reveal>
        <Reveal className="space-y-3">
          {items.map((item, i) => {
            const isOpen = open === i;
            return (
              <div
                key={i}
                className={`border rounded-xl overflow-hidden transition-colors duration-150 ${isOpen ? 'border-teal bg-teal-light/25' : 'border-slate-200 hover:border-teal/60 bg-white'
                  }`}
              >
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left text-navy font-semibold text-sm
                             hover:bg-teal-light/30 transition-colors duration-150 min-h-[48px]
                             focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal"
                  aria-expanded={isOpen}
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-teal-dark shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-slate-700 text-sm leading-relaxed animate-fade-in border-t border-teal/15">
                    <p className="pt-3">{item.a}</p>
                  </div>
                )}
              </div>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}

// ─── Contact ──────────────────────────────────────────────────────────────────
function Contact() {
  const { t } = useTranslation();
  const contacts = [
    {
      Icon: MapPin,
      title: t('contact.address'),
      value: `${SITE.address.street}, ${SITE.address.city}`,
      href: null,
    },
    {
      Icon: Phone,
      title: t('contact.phone'),
      value: SITE.phone,
      href: SITE.whatsappLink,
    },
    {
      Icon: Mail,
      title: t('contact.email'),
      value: SITE.email,
      href: `mailto:${SITE.email}`,
    },
  ];

  return (
    <section id="kontak" className="py-20 bg-cream">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal className="text-center mb-12">
          <h2 className="section-title mb-3">{t('contact.title')}</h2>
          <p className="section-subtitle mx-auto">{t('contact.subtitle')}</p>
        </Reveal>
        <div className="grid sm:grid-cols-3 gap-6 max-w-4xl mx-auto">
          {contacts.map(({ Icon, title, value, href }, i) => (
            <Reveal key={title} delay={i * 75} className="h-full">
              <div className="h-full text-center bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:border-teal hover:shadow-md hover:-translate-y-1 transition-all duration-200 ease-out">
                <div className="w-12 h-12 rounded-xl bg-teal-light text-teal-dark flex items-center justify-center mx-auto mb-4">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-heading font-bold text-navy text-sm mb-1.5">{title}</h3>
                {href ? (
                  <a
                    href={href}
                    className="text-teal-dark text-sm font-medium hover:underline underline-offset-2 transition-colors duration-150 break-all"
                  >
                    {value}
                  </a>
                ) : (
                  <p className="text-slate-600 text-sm leading-relaxed">{value}</p>
                )}
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal className="flex flex-wrap justify-center gap-3.5 mt-10">
          <a
            href={SITE.whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary w-full sm:w-auto px-7 py-3.5"
          >
            <Phone className="w-4 h-4" aria-hidden="true" />
            <span>{t('contact.whatsapp_cta')}</span>
          </a>
          <a href={`mailto:${SITE.email}`} className="btn-secondary w-full sm:w-auto px-7 py-3.5">
            <Mail className="w-4 h-4" aria-hidden="true" />
            <span>{t('contact.email_cta')}</span>
          </a>
        </Reveal>
      </div>
    </section>
  );
}

// ─── Bottom Call to Action (before Footer) ───────────────────────────────────
function BottomCTA() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const consultHref = user ? '/dashboard' : '/masuk';

  return (
    <section className="relative py-16 bg-gradient-to-r from-navy to-navy-mid overflow-hidden border-b border-white/10">
      <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-teal/15 blur-3xl pointer-events-none" aria-hidden="true" />
      <Reveal className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="font-heading font-bold text-2xl sm:text-3xl text-white mb-4">
          {t('cta_bottom.title')}
        </h2>
        <p className="text-white/85 text-sm sm:text-base max-w-2xl mx-auto mb-8 leading-relaxed">
          {t('cta_bottom.desc')}
        </p>
        <Link to={consultHref} className="btn-gold text-base px-8 py-4">
          <span>{t('cta_bottom.btn')}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </Reveal>
    </section>
  );
}

// ─── Home Page ────────────────────────────────────────────────────────────────
export default function HomePage() {
  return (
    <>
      <Hero />
      <PaperTrackingMiniWidget />
      <LiveStatsSection />
      <WhyChooseUs />
      <Services />
      <UpcomingBatches />
      <LatestReferencesSection />
      <HowItWorks />
      <TestimonialsSection />
      <FAQ />
      <Contact />
      <BottomCTA />
    </>
  );
}
