import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  BookMarked,
  BookOpenText,
  Building2,
  Calendar,
  CalendarDays,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  Crown,
  FileSearch,
  GraduationCap,
  Home,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Shield,
  User,
  UserCircle,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { services as servicesApi } from '../lib/api';
import i18n from '../lib/i18n';
import { SITE } from '../config/site';

const SECTION_MAP = [
  { key: 'home',     id: 'beranda' },
  { key: 'services', id: 'layanan' },
  { key: 'how',      id: 'cara-kerja' },
  { key: 'faq',      id: 'faq' },
  { key: 'contact',  id: 'kontak' },
];

function RoleIcon({ role, className = 'w-3.5 h-3.5' }) {
  if (role === 'owner') return <Crown className={className} aria-hidden="true" />;
  if (role === 'admin') return <Shield className={className} aria-hidden="true" />;
  if (role === 'consultant') return <GraduationCap className={className} aria-hidden="true" />;
  return <User className={className} aria-hidden="true" />;
}

export default function Navbar() {
  const { t }            = useTranslation();
  const { user, logout } = useAuth();
  const location         = useLocation();
  const navigate         = useNavigate();

  const [open, setOpen]                   = useState(false);
  const [servicesOpen, setServicesOpen]   = useState(false);
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const [mobileSvcOpen, setMobileSvcOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen]   = useState(false);
  const [serviceList, setServiceList]     = useState([]);
  const [activeKey, setActiveKey]         = useState('home');
  const [scrolled, setScrolled]           = useState(false);

  const servicesRef  = useRef(null);
  const resourcesRef = useRef(null);
  const userMenuRef  = useRef(null);

  const lang = i18n.language?.slice(0, 2) || 'id';

  useEffect(() => {
    servicesApi.list()
      .then((d) => setServiceList(d.data || []))
      .catch(() => {});
  }, []);

  // Deteksi scroll untuk menampilkan bayangan tipis di navbar menempel
  useEffect(() => {
    function handleScrollShadow() {
      setScrolled(window.scrollY > 12);
    }
    handleScrollShadow();
    window.addEventListener('scroll', handleScrollShadow, { passive: true });
    return () => window.removeEventListener('scroll', handleScrollShadow);
  }, []);

  // Close dropdowns on outside click or Escape key
  useEffect(() => {
    function handleClickOutside(e) {
      if (servicesRef.current && !servicesRef.current.contains(e.target)) {
        setServicesOpen(false);
      }
      if (resourcesRef.current && !resourcesRef.current.contains(e.target)) {
        setResourcesOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setServicesOpen(false);
        setResourcesOpen(false);
        setUserMenuOpen(false);
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Scroll spy for active menu on home page & route-aware active key
  useEffect(() => {
    setServicesOpen(false);
    setResourcesOpen(false);
    setUserMenuOpen(false);

    if (location.pathname !== '/') {
      if (location.pathname.startsWith('/program')) {
        setActiveKey('programs');
      } else if (location.pathname.startsWith('/referensi-paper')) {
        setActiveKey('references');
      } else if (location.pathname.startsWith('/artikel')) {
        setActiveKey('articles');
      } else if (location.pathname.startsWith('/kerjasama-kampus')) {
        setActiveKey('institution_mou');
      } else if (location.pathname.startsWith('/cek-paper')) {
        setActiveKey('track_paper');
      } else if (location.pathname.startsWith('/diagnosa')) {
        setActiveKey('diagnosis');
      } else {
        setActiveKey('');
      }
      return;
    }

    function onScroll() {
      const scrollPos = window.scrollY + 120;
      let current = 'home';
      for (const s of SECTION_MAP) {
        const el = document.getElementById(s.id);
        if (el && el.offsetTop <= scrollPos) {
          current = s.key;
        }
      }
      setActiveKey(current);
    }

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  function toggleLang() {
    const next = lang === 'id' ? 'en' : 'id';
    i18n.changeLanguage(next);
  }

  function handleLogout() {
    logout();
    setUserMenuOpen(false);
    setOpen(false);
    navigate('/');
  }

  function goToSection(key, sectionId) {
    setActiveKey(key);
    setOpen(false);
    setServicesOpen(false);
    setResourcesOpen(false);
    setMobileSvcOpen(false);
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scrollBehavior = reduced ? 'auto' : 'smooth';

    if (location.pathname !== '/') {
      navigate(`/#${sectionId}`);
    } else {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: scrollBehavior });
      } else if (sectionId === 'beranda') {
        window.scrollTo({ top: 0, behavior: scrollBehavior });
      }
    }
  }

  const isDashboard = location.pathname.startsWith('/dashboard') || location.pathname.startsWith('/profil');

  const navItemClass = (keyOrMatch) => {
    const isActive =
      typeof keyOrMatch === 'function' ? keyOrMatch(activeKey) : activeKey === keyOrMatch;
    return `inline-flex items-center gap-1 py-1.5 text-[13.5px] xl:text-sm font-medium whitespace-nowrap transition-colors duration-150 border-b-[2.5px] ${
      isActive
        ? 'text-navy font-bold border-teal'
        : 'text-slate-700 hover:text-navy border-transparent hover:border-teal/50'
    }`;
  };

  const mobileNavItemClass = (key) =>
    `inline-flex items-center gap-2 px-3 py-2 text-sm font-medium transition-colors duration-150 border-b-[2.5px] ${
      activeKey === key
        ? 'text-navy font-bold border-teal'
        : 'text-slate-700 hover:text-navy border-transparent'
    }`;

  const consultantNavItems = [
    {
      to: '/dashboard',
      label: t('nav.consultations'),
      Icon: ClipboardList,
      active: location.pathname === '/dashboard' || location.pathname.startsWith('/dashboard/konsultasi'),
    },
    {
      to: '/dashboard/pesan',
      label: t('nav.messages'),
      Icon: MessageSquare,
      active: location.pathname === '/dashboard/pesan',
    },
    {
      to: '/dashboard/jadwal',
      label: t('nav.schedule'),
      Icon: Calendar,
      active: location.pathname === '/dashboard/jadwal',
    },
    {
      to: '/dashboard/pendapatan',
      label: t('nav.earnings'),
      Icon: Wallet,
      active: location.pathname === '/dashboard/pendapatan',
    },
  ];

  const roleLabel =
    user?.role === 'owner'
      ? t('role.owner')
      : user?.role === 'admin'
      ? t('role.admin')
      : user?.role === 'consultant'
      ? t('role.consultant')
      : t('role.client');

  return (
    <nav
      className={`fixed top-0 inset-x-0 z-40 transition-all duration-200 border-b ${
        scrolled
          ? 'bg-white/95 backdrop-blur-md shadow-md shadow-navy/10 border-slate-200'
          : 'bg-white border-slate-200/80 shadow-none'
      }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-2">
          {/* Logo & Beranda (ketika di dashboard, Beranda berada langsung di kanan logo) */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <Link
              to="/"
              className="flex items-center gap-2.5 min-h-[44px] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal rounded-lg"
              onClick={() => goToSection('home', 'beranda')}
            >
              <img
                src="/logo.png"
                alt={SITE.name}
                className="h-9 w-9 sm:h-10 sm:w-10 rounded-lg object-contain"
              />
              <span className="font-heading font-bold text-navy text-sm leading-tight hidden lg:block">
                Scientia
                <br />
                <span className="text-teal-dark text-xs font-semibold tracking-wide">Advantage</span>
              </span>
            </Link>

            {/* Menu Beranda dengan ikon rumah di kanan logo saat di dashboard */}
            {isDashboard && (
              <Link
                to="/"
                onClick={() => goToSection('home', 'beranda')}
                className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-lg text-sm font-semibold text-navy hover:text-teal-dark hover:bg-teal-light/50 transition-colors duration-150 border border-slate-200"
              >
                <Home className="w-4 h-4 text-teal-dark shrink-0" aria-hidden="true" />
                <span>{t('nav.home')}</span>
              </Link>
            )}

            {/* Navigasi khusus role PEMBIMBING di samping Beranda */}
            {isDashboard && user?.role === 'consultant' && (
              <div className="hidden md:flex items-center gap-1 sm:gap-1.5 ml-1">
                {consultantNavItems.map(({ to, label, Icon, active }) => (
                  <Link
                    key={to}
                    to={to}
                    className={`inline-flex items-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors duration-150 border ${
                      active
                        ? 'bg-teal-light text-teal-dark border-teal/40'
                        : 'text-slate-700 border-transparent hover:text-navy hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Desktop nav: 5 item ringkas & lega saat di halaman publik */}
          {!isDashboard && (
            <div className="hidden lg:flex items-center lg:gap-5 xl:gap-6">
              <a
                href="/#beranda"
                onClick={(e) => { e.preventDefault(); goToSection('home', 'beranda'); }}
                className={navItemClass('home')}
              >
                {t('nav.home')}
              </a>

              {/* Layanan + Kerja Sama Kampus dropdown */}
              <div
                ref={servicesRef}
                className="relative"
                onMouseEnter={() => setServicesOpen(true)}
                onMouseLeave={() => setServicesOpen(false)}
              >
                <div className="flex items-center">
                  <a
                    href="/#layanan"
                    onClick={(e) => {
                      e.preventDefault();
                      goToSection('services', 'layanan');
                    }}
                    className={navItemClass((k) => k === 'services' || k === 'institution_mou')}
                  >
                    <span>{t('nav.services')}</span>
                    <ChevronDown
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setServicesOpen((v) => !v);
                      }}
                      className={`w-4 h-4 text-teal-dark transition-transform duration-150 ${servicesOpen ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </a>
                </div>

                {servicesOpen && (
                  <div className="absolute left-0 top-full pt-2 w-72 z-50">
                    <div className="bg-white rounded-xl shadow-xl border border-slate-200/80 py-1.5 overflow-hidden animate-fade-in">
                      {serviceList.length > 0 ? (
                        serviceList.slice(0, 6).map((svc) => (
                          <a
                            key={svc.id}
                            href="/#layanan"
                            onClick={(e) => {
                              e.preventDefault();
                              goToSection('services', 'layanan');
                            }}
                            className="block px-4 py-2 text-xs sm:text-sm text-navy font-medium hover:bg-teal-light/60 hover:text-teal-dark transition-colors duration-150"
                          >
                            {lang === 'en' ? svc.name_en : svc.name_id}
                          </a>
                        ))
                      ) : (
                        <a
                          href="/#layanan"
                          onClick={(e) => {
                            e.preventDefault();
                            goToSection('services', 'layanan');
                          }}
                          className="block px-4 py-2 text-sm text-navy font-medium hover:bg-teal-light/60 hover:text-teal-dark transition-colors duration-150"
                        >
                          {t('nav.all_services')}
                        </a>
                      )}

                      <div className="border-t border-slate-100 my-1.5" />

                      <Link
                        to="/kerjasama-kampus"
                        onClick={() => {
                          setServicesOpen(false);
                          setOpen(false);
                        }}
                        className="flex items-start gap-2.5 px-4 py-2.5 hover:bg-teal-light/60 transition-colors duration-150 group"
                      >
                        <span className="w-7 h-7 rounded-lg bg-teal-light text-teal-dark flex items-center justify-center shrink-0 mt-0.5">
                          <Building2 className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-navy group-hover:text-teal-dark leading-tight">
                            {t('nav.institution_mou')}
                          </span>
                          <span className="block text-[11px] text-slate-600 mt-0.5 leading-snug">
                            {t('nav.institution_mou_desc')}
                          </span>
                        </span>
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <Link
                to="/program"
                onClick={() => setOpen(false)}
                className={navItemClass('programs')}
              >
                {t('nav.programs')}
              </Link>

              {/* Edukasi dropdown (Referensi Paper & Artikel) */}
              <div
                ref={resourcesRef}
                className="relative"
                onMouseEnter={() => setResourcesOpen(true)}
                onMouseLeave={() => setResourcesOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setResourcesOpen((v) => !v)}
                  aria-expanded={resourcesOpen}
                  className={navItemClass((k) => k === 'references' || k === 'articles')}
                >
                  <span>{t('nav.resources')}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-teal-dark transition-transform duration-150 ${resourcesOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>

                {resourcesOpen && (
                  <div className="absolute left-0 top-full pt-2 w-72 z-50">
                    <div className="bg-white rounded-xl shadow-xl border border-slate-200/80 py-2 overflow-hidden animate-fade-in">
                      <Link
                        to="/referensi-paper"
                        onClick={() => {
                          setResourcesOpen(false);
                          setOpen(false);
                        }}
                        className="flex items-start gap-2.5 px-4 py-2.5 hover:bg-teal-light/60 transition-colors duration-150 group"
                      >
                        <span className="w-7 h-7 rounded-lg bg-teal-light text-teal-dark flex items-center justify-center shrink-0 mt-0.5">
                          <BookMarked className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-navy group-hover:text-teal-dark leading-tight">
                            {t('nav.references')}
                          </span>
                          <span className="block text-[11px] text-slate-600 mt-0.5 leading-snug">
                            {t('nav.resources_references_desc')}
                          </span>
                        </span>
                      </Link>

                      <Link
                        to="/artikel"
                        onClick={() => {
                          setResourcesOpen(false);
                          setOpen(false);
                        }}
                        className="flex items-start gap-2.5 px-4 py-2.5 hover:bg-teal-light/60 transition-colors duration-150 group"
                      >
                        <span className="w-7 h-7 rounded-lg bg-teal-light text-teal-dark flex items-center justify-center shrink-0 mt-0.5">
                          <BookOpenText className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-navy group-hover:text-teal-dark leading-tight">
                            {t('nav.articles')}
                          </span>
                          <span className="block text-[11px] text-slate-600 mt-0.5 leading-snug">
                            {t('nav.resources_articles_desc')}
                          </span>
                        </span>
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <Link
                to="/cek-paper"
                onClick={() => setOpen(false)}
                className={navItemClass('track_paper')}
              >
                {t('nav.track_paper')}
              </Link>
            </div>
          )}

          {/* Right actions: Language switcher, Masuk / User Dropdown, Konsultasi Sekarang, Mobile Hamburger */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Language switcher ID/EN */}
            <button
              type="button"
              onClick={toggleLang}
              className="text-slate-600 hover:text-navy hover:border-teal bg-cream/70 text-xs font-semibold border border-slate-300
                         rounded-lg px-2.5 py-1 min-h-[38px] transition-colors duration-150 shrink-0
                         focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal"
              aria-label={t('nav.lang_aria')}
            >
              <span className={lang === 'id' ? 'text-teal-dark font-bold' : 'text-slate-600'}>ID</span>
              <span className="mx-1 text-slate-400">/</span>
              <span className={lang === 'en' ? 'text-teal-dark font-bold' : 'text-slate-600'}>EN</span>
            </button>

            {/* Masuk or User dropdown (desktop) */}
            {user ? (
              <div ref={userMenuRef} className="relative hidden md:block">
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((v) => !v)}
                  className={`inline-flex items-center gap-1.5 text-navy hover:text-teal-dark text-sm font-semibold
                             px-2.5 py-1.5 rounded-lg hover:bg-teal-light/50 transition-colors duration-150 min-h-[40px]
                             border-b-[2.5px] ${
                               location.pathname.startsWith('/dashboard') || location.pathname === '/profil'
                                 ? 'border-teal'
                                 : 'border-transparent'
                             }`}
                >
                  <span className="max-w-[120px] truncate">{user.name}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-teal-dark transition-transform duration-150 ${userMenuOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-xl border border-slate-200/80 py-1.5 z-50 animate-fade-in">
                    <div className="px-4 py-2.5 border-b border-slate-100">
                      <p className="text-xs font-bold text-navy truncate">{user.name}</p>
                      <span className="inline-flex items-center gap-1 mt-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-teal-light text-teal-dark">
                        <RoleIcon role={user.role} className="w-3 h-3" />
                        <span>{roleLabel}</span>
                      </span>
                    </div>
                    <Link
                      to="/dashboard"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-sm text-navy font-medium hover:bg-teal-light/60 hover:text-teal-dark transition-colors duration-150"
                    >
                      <LayoutDashboard className="w-4 h-4 text-teal-dark" aria-hidden="true" />
                      <span>{t('nav.dashboard')}</span>
                    </Link>
                    <Link
                      to="/profil"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-sm text-navy font-medium hover:bg-teal-light/60 hover:text-teal-dark transition-colors duration-150"
                    >
                      <UserCircle className="w-4 h-4 text-teal-dark" aria-hidden="true" />
                      <span>{t('nav.profile')}</span>
                    </Link>
                    <div className="border-t border-slate-100 my-1" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 text-left px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 transition-colors duration-150"
                    >
                      <LogOut className="w-4 h-4" aria-hidden="true" />
                      <span>{t('nav.logout')}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/masuk"
                className={`hidden md:inline-flex items-center text-navy hover:text-teal-dark text-sm font-semibold min-h-[40px] px-2.5 transition-colors duration-150 border-b-[2.5px] ${
                  location.pathname === '/masuk' ? 'border-teal' : 'border-transparent hover:border-teal/50'
                }`}
              >
                {t('nav.login')}
              </Link>
            )}

            {/* CTA Diagnosa Gratis (navy agar tidak menyaingi 1 tombol emas Hero) */}
            {!isDashboard && (
              <Link
                to="/diagnosa"
                className="btn-primary !py-2 !px-3 sm:!px-4 !text-xs !min-h-[38px] whitespace-nowrap shrink-0"
              >
                <ClipboardCheck className="w-3.5 h-3.5 shrink-0 hidden sm:inline" aria-hidden="true" />
                <span>{t('nav.free_diagnosis')}</span>
              </Link>
            )}

            {/* Mobile hamburger */}
            <button
              type="button"
              onClick={() => setOpen(!open)}
              className="lg:hidden text-navy p-2 rounded-lg min-h-[40px] min-w-[40px] flex flex-col gap-1.5 items-center justify-center shrink-0 hover:bg-slate-100 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal"
              aria-label={t('nav.menu_aria')}
              aria-expanded={open}
            >
              <span className={`block h-0.5 w-5 bg-navy transition-all duration-200 ${open ? 'rotate-45 translate-y-2' : ''}`} />
              <span className={`block h-0.5 w-5 bg-navy transition-all duration-200 ${open ? 'opacity-0' : ''}`} />
              <span className={`block h-0.5 w-5 bg-navy transition-all duration-200 ${open ? '-rotate-45 -translate-y-2' : ''}`} />
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {open && (
          <div className="lg:hidden border-t border-slate-200 py-4 space-y-1 animate-fade-in bg-white max-h-[calc(100vh-4rem)] overflow-y-auto">
            {!isDashboard && (
              <div>
                <a
                  href="/#beranda"
                  onClick={(e) => { e.preventDefault(); goToSection('home', 'beranda'); }}
                  className={mobileNavItemClass('home')}
                >
                  <Home className="w-4 h-4 text-teal-dark shrink-0" aria-hidden="true" />
                  <span>{t('nav.home')}</span>
                </a>
              </div>
            )}

            {/* Menu khusus pembimbing saat di dashboard */}
            {isDashboard && user?.role === 'consultant' && (
              <div className="space-y-1 py-2 px-3 border-b border-slate-200 mb-2">
                <p className="text-[11px] uppercase font-bold text-slate-600 tracking-wider mb-1">
                  Menu Pembimbing
                </p>
                {consultantNavItems.map(({ to, label, Icon, active }) => (
                  <Link
                    key={to}
                    to={to}
                    onClick={() => setOpen(false)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                      active
                        ? 'bg-teal-light text-teal-dark font-bold'
                        : 'text-navy hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </Link>
                ))}
              </div>
            )}

            {/* Menu landing page disembunyikan saat di dashboard */}
            {!isDashboard && (
              <>
                {/* Mobile Layanan dropdown */}
                <div>
                  <div className="flex items-center justify-between pr-2">
                    <a
                      href="/#layanan"
                      onClick={(e) => { e.preventDefault(); goToSection('services', 'layanan'); }}
                      className={mobileNavItemClass('services')}
                    >
                      {t('nav.services')}
                    </a>
                    <button
                      type="button"
                      onClick={() => setMobileSvcOpen((v) => !v)}
                      className="p-2 text-slate-600 hover:text-teal-dark transition-colors duration-150 min-h-[40px] min-w-[40px] flex items-center justify-center"
                      aria-label={t('nav.services')}
                      aria-expanded={mobileSvcOpen}
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-150 ${mobileSvcOpen ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                  {mobileSvcOpen && serviceList.length > 0 && (
                    <div className="pl-5 pr-3 py-1 space-y-1 border-l-2 border-teal/50 ml-3">
                      {serviceList.slice(0, 6).map((svc) => (
                        <a
                          key={svc.id}
                          href="/#layanan"
                          onClick={(e) => { e.preventDefault(); goToSection('services', 'layanan'); }}
                          className="block py-2 text-xs text-slate-700 hover:text-teal-dark font-medium transition-colors duration-150"
                        >
                          {lang === 'en' ? svc.name_en : svc.name_id}
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <Link
                    to="/kerjasama-kampus"
                    onClick={() => setOpen(false)}
                    className={mobileNavItemClass('institution_mou')}
                  >
                    <Building2 className="w-4 h-4 text-teal-dark shrink-0" aria-hidden="true" />
                    <span>{t('nav.institution_mou')}</span>
                  </Link>
                </div>

                <div>
                  <Link
                    to="/program"
                    onClick={() => setOpen(false)}
                    className={mobileNavItemClass('programs')}
                  >
                    <CalendarDays className="w-4 h-4 text-teal-dark shrink-0" aria-hidden="true" />
                    <span>{t('nav.programs')}</span>
                  </Link>
                </div>

                <div className="pt-2">
                  <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {t('nav.resources')}
                  </p>
                  <div>
                    <Link
                      to="/referensi-paper"
                      onClick={() => setOpen(false)}
                      className={mobileNavItemClass('references')}
                    >
                      <BookMarked className="w-4 h-4 text-teal-dark shrink-0" aria-hidden="true" />
                      <span>{t('nav.references')}</span>
                    </Link>
                  </div>
                  <div>
                    <Link
                      to="/artikel"
                      onClick={() => setOpen(false)}
                      className={mobileNavItemClass('articles')}
                    >
                      <BookOpenText className="w-4 h-4 text-teal-dark shrink-0" aria-hidden="true" />
                      <span>{t('nav.articles')}</span>
                    </Link>
                  </div>
                </div>

                <div>
                  <Link
                    to="/cek-paper"
                    onClick={() => setOpen(false)}
                    className={mobileNavItemClass('track_paper')}
                  >
                    <FileSearch className="w-4 h-4 text-teal-dark shrink-0" aria-hidden="true" />
                    <span>{t('nav.track_paper')}</span>
                  </Link>
                </div>

                <div>
                  <Link
                    to="/diagnosa"
                    onClick={() => setOpen(false)}
                    className={mobileNavItemClass('diagnosis')}
                  >
                    <ClipboardCheck className="w-4 h-4 text-teal-dark shrink-0" aria-hidden="true" />
                    <span>{t('nav.free_diagnosis')}</span>
                  </Link>
                </div>

                <div>
                  <a
                    href="/#cara-kerja"
                    onClick={(e) => { e.preventDefault(); goToSection('how', 'cara-kerja'); }}
                    className={mobileNavItemClass('how')}
                  >
                    {t('nav.how')}
                  </a>
                </div>

                <div>
                  <a
                    href="/#faq"
                    onClick={(e) => { e.preventDefault(); goToSection('faq', 'faq'); }}
                    className={mobileNavItemClass('faq')}
                  >
                    {t('nav.faq')}
                  </a>
                </div>

                <div>
                  <a
                    href="/#kontak"
                    onClick={(e) => { e.preventDefault(); goToSection('contact', 'kontak'); }}
                    className={mobileNavItemClass('contact')}
                  >
                    {t('nav.contact')}
                  </a>
                </div>
              </>
            )}

            <div className="border-t border-slate-200 pt-3 mt-3 px-3 space-y-2">
              {user ? (
                <div className="space-y-1">
                  <div className="flex items-center justify-between pb-1.5">
                    <span className="text-xs font-bold text-navy uppercase tracking-wider truncate pr-2">{user.name}</span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-teal-light text-teal-dark border border-teal/30 shrink-0">
                      <RoleIcon role={user.role} className="w-3 h-3" />
                      <span>{roleLabel}</span>
                    </span>
                  </div>
                  <Link
                    to="/dashboard"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 py-2 text-navy hover:text-teal-dark text-sm font-medium transition-colors duration-150"
                  >
                    <LayoutDashboard className="w-4 h-4 text-teal-dark" aria-hidden="true" />
                    <span>{t('nav.dashboard')}</span>
                  </Link>
                  <Link
                    to="/profil"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 py-2 text-navy hover:text-teal-dark text-sm font-medium transition-colors duration-150"
                  >
                    <UserCircle className="w-4 h-4 text-teal-dark" aria-hidden="true" />
                    <span>{t('nav.profile')}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-2 w-full text-left py-2 text-red-700 hover:text-red-900 text-sm font-medium transition-colors duration-150"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    <span>{t('nav.logout')}</span>
                  </button>
                </div>
              ) : (
                <Link
                  to="/masuk"
                  onClick={() => setOpen(false)}
                  className="btn-secondary w-full !text-center"
                >
                  {t('nav.login')}
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
