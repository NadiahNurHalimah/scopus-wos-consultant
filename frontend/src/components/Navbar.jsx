import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ChevronDown,
  Crown,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Shield,
  User,
  UserCircle,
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
  const [mobileSvcOpen, setMobileSvcOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen]   = useState(false);
  const [serviceList, setServiceList]     = useState([]);
  const [activeKey, setActiveKey]         = useState('home');
  const [scrolled, setScrolled]           = useState(false);

  const servicesRef = useRef(null);
  const userMenuRef = useRef(null);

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

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (servicesRef.current && !servicesRef.current.contains(e.target)) {
        setServicesOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Scroll spy for active menu on home page
  useEffect(() => {
    if (location.pathname !== '/') {
      setActiveKey('');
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

  const consultHref = user ? '/dashboard' : '/masuk';
  const isDashboard = location.pathname.startsWith('/dashboard') || location.pathname.startsWith('/profil');

  const navItemClass = (key) =>
    `inline-flex items-center gap-1 py-1.5 text-sm font-medium transition-colors duration-150 border-b-[2.5px] ${
      activeKey === key
        ? 'text-navy font-bold border-teal'
        : 'text-slate-700 hover:text-navy border-transparent hover:border-teal/50'
    }`;

  const mobileNavItemClass = (key) =>
    `inline-block px-3 py-2 text-sm font-medium transition-colors duration-150 border-b-[2.5px] ${
      activeKey === key
        ? 'text-navy font-bold border-teal'
        : 'text-slate-700 hover:text-navy border-transparent'
    }`;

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
<<<<<<< Updated upstream
          {/* Logo & Beranda (ketika di dashboard, Beranda berada langsung di kanan logo) */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <Link
              to="/"
              className="flex items-center gap-2 min-h-[44px] shrink-0"
              onClick={() => goToSection('home', 'beranda')}
=======
          {/* Logo */}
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

          {/* Desktop nav: Beranda, Layanan (dropdown), Cara Kerja, FAQ, Kontak */}
          <div className="hidden md:flex items-center gap-5 lg:gap-7">
            <a
              href="/#beranda"
              onClick={(e) => { e.preventDefault(); goToSection('home', 'beranda'); }}
              className={navItemClass('home')}
>>>>>>> Stashed changes
            >
              <img
                src="/logo.png"
                alt={SITE.name}
                className="h-9 w-9 sm:h-10 sm:w-10 rounded-lg bg-white p-1 object-contain shadow-sm"
              />
              <span className="font-heading font-bold text-white text-sm leading-tight hidden lg:block">
                Scientia<br />
                <span className="text-gold text-xs font-normal">Advantage</span>
              </span>
            </Link>

            {/* Menu Beranda dengan ikon rumah di kanan logo saat di dashboard */}
            {isDashboard && (
              <Link
                to="/"
                onClick={() => goToSection('home', 'beranda')}
                className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-lg text-sm font-medium text-white/90 hover:text-gold hover:bg-white/5 transition-colors border border-white/15"
              >
                <svg
                  className="w-4 h-4 text-gold shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
<<<<<<< Updated upstream
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                  />
                </svg>
                <span>{t('nav.home')}</span>
              </Link>
            )}

            {/* Navigasi khusus role PEMBIMBING di samping Beranda */}
            {isDashboard && user?.role === 'consultant' && (
              <div className="hidden md:flex items-center gap-1 sm:gap-2 ml-1">
                <Link
                  to="/dashboard"
                  className={`inline-flex items-center gap-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors ${
                    location.pathname === '/dashboard' || location.pathname.startsWith('/dashboard/konsultasi')
                      ? 'bg-gold/20 text-gold border border-gold/40'
                      : 'text-white/80 hover:text-gold hover:bg-white/5'
                  }`}
                >
                  <span>📋</span>
                  <span>{t('nav.consultations')}</span>
                </Link>
                <Link
                  to="/dashboard/pesan"
                  className={`inline-flex items-center gap-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors ${
                    location.pathname === '/dashboard/pesan'
                      ? 'bg-gold/20 text-gold border border-gold/40'
                      : 'text-white/80 hover:text-gold hover:bg-white/5'
                  }`}
                >
                  <span>💬</span>
                  <span>{t('nav.messages')}</span>
                </Link>
                <Link
                  to="/dashboard/jadwal"
                  className={`inline-flex items-center gap-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors ${
                    location.pathname === '/dashboard/jadwal'
                      ? 'bg-gold/20 text-gold border border-gold/40'
                      : 'text-white/80 hover:text-gold hover:bg-white/5'
                  }`}
                >
                  <span>🗓️</span>
                  <span>{t('nav.schedule')}</span>
                </Link>
                <Link
                  to="/dashboard/pendapatan"
                  className={`inline-flex items-center gap-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors ${
                    location.pathname === '/dashboard/pendapatan'
                      ? 'bg-gold/20 text-gold border border-gold/40'
                      : 'text-white/80 hover:text-gold hover:bg-white/5'
                  }`}
                >
                  <span>💰</span>
                  <span>{t('nav.earnings')}</span>
                </Link>
              </div>
            )}
          </div>

          {/* Desktop nav: hanya tampil saat di landing page (bukan dashboard) */}
          {!isDashboard && (
            <div className="hidden md:flex items-center gap-5 lg:gap-7">
              <a
                href="/#beranda"
                onClick={(e) => { e.preventDefault(); goToSection('home', 'beranda'); }}
                className={navItemClass('home')}
              >
                <svg
                  className="w-4 h-4 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                  />
                </svg>
                <span>{t('nav.home')}</span>
              </a>

              {/* Layanan with dropdown */}
              <div
                ref={servicesRef}
                className="relative"
                onMouseEnter={() => setServicesOpen(true)}
                onMouseLeave={() => setServicesOpen(false)}
              >
                <div className="flex items-center">
                  <a
                    href="/#layanan"
=======
                  <span>{t('nav.services')}</span>
                  <ChevronDown
>>>>>>> Stashed changes
                    onClick={(e) => {
                      e.preventDefault();
                      goToSection('services', 'layanan');
                    }}
<<<<<<< Updated upstream
                    className={navItemClass('services')}
                  >
                    <span>{t('nav.services')}</span>
                    <svg
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setServicesOpen((v) => !v);
                      }}
                      className={`w-4 h-4 transition-transform duration-200 ${servicesOpen ? 'rotate-180' : ''}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </a>
                </div>

                {servicesOpen && (
                  <div className="absolute left-0 top-full pt-2 w-64 z-50">
                    <div className="bg-white rounded-xl shadow-xl border border-gray-100 py-2 overflow-hidden">
                      {serviceList.length > 0 ? (
                        serviceList.slice(0, 6).map((svc) => (
                          <a
                            key={svc.id}
                            href="/#layanan"
                            onClick={(e) => {
                              e.preventDefault();
                              goToSection('services', 'layanan');
                            }}
                            className="block px-4 py-2.5 text-xs sm:text-sm text-navy hover:bg-cream hover:text-gold transition-colors"
                          >
                            {lang === 'en' ? svc.name_en : svc.name_id}
                          </a>
                        ))
                      ) : (
=======
                    className={`w-4 h-4 text-teal-dark transition-transform duration-150 ${servicesOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </a>
              </div>

              {servicesOpen && (
                <div className="absolute left-0 top-full pt-2 w-64 z-50">
                  <div className="bg-white rounded-xl shadow-xl border border-slate-200/80 py-1.5 overflow-hidden animate-fade-in">
                    {serviceList.length > 0 ? (
                      serviceList.slice(0, 6).map((svc) => (
>>>>>>> Stashed changes
                        <a
                          href="/#layanan"
                          onClick={(e) => {
                            e.preventDefault();
                            goToSection('services', 'layanan');
                          }}
<<<<<<< Updated upstream
                          className="block px-4 py-2.5 text-sm text-navy hover:bg-cream hover:text-gold transition-colors"
=======
                          className="block px-4 py-2.5 text-xs sm:text-sm text-navy font-medium hover:bg-teal-light/60 hover:text-teal-dark transition-colors duration-150"
>>>>>>> Stashed changes
                        >
                          {t('nav.all_services')}
                        </a>
<<<<<<< Updated upstream
                      )}
                    </div>
=======
                      ))
                    ) : (
                      <a
                        href="/#layanan"
                        onClick={(e) => {
                          e.preventDefault();
                          goToSection('services', 'layanan');
                        }}
                        className="block px-4 py-2.5 text-sm text-navy font-medium hover:bg-teal-light/60 hover:text-teal-dark transition-colors duration-150"
                      >
                        {t('nav.all_services')}
                      </a>
                    )}
>>>>>>> Stashed changes
                  </div>
                )}
              </div>

              <a
                href="/#cara-kerja"
                onClick={(e) => { e.preventDefault(); goToSection('how', 'cara-kerja'); }}
                className={navItemClass('how')}
              >
                {t('nav.how')}
              </a>

              <a
                href="/#faq"
                onClick={(e) => { e.preventDefault(); goToSection('faq', 'faq'); }}
                className={navItemClass('faq')}
              >
                {t('nav.faq')}
              </a>

              <a
                href="/#kontak"
                onClick={(e) => { e.preventDefault(); goToSection('contact', 'kontak'); }}
                className={navItemClass('contact')}
              >
                {t('nav.contact')}
              </a>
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

<<<<<<< Updated upstream
            {/* Primary CTA: Konsultasi Sekarang (disembunyikan di dashboard) */}
            {!isDashboard && (
              <Link
                to={consultHref}
                className="btn-gold !py-2 !px-3 sm:!px-4 !text-xs !min-h-[38px] whitespace-nowrap shrink-0"
              >
                {t('nav.consult_now')}
              </Link>
            )}
=======
            {/* Tombol akses cepat Konsultasi Sekarang (navy tegas di navbar putih; tidak menyaingi tombol emas Hero) */}
            <Link
              to={consultHref}
              className="btn-primary !py-2 !px-3 sm:!px-4 !text-xs !min-h-[38px] whitespace-nowrap shrink-0"
            >
              {t('nav.consult_now')}
            </Link>
>>>>>>> Stashed changes

            {/* Mobile hamburger */}
            <button
              type="button"
              onClick={() => setOpen(!open)}
              className="md:hidden text-navy p-2 rounded-lg min-h-[40px] min-w-[40px] flex flex-col gap-1.5 items-center justify-center shrink-0 hover:bg-slate-100 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal"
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
          <div className="md:hidden border-t border-slate-200 py-4 space-y-1 animate-fade-in bg-white">
            <div>
              <a
                href="/#beranda"
                onClick={(e) => { e.preventDefault(); goToSection('home', 'beranda'); }}
                className={`${mobileNavItemClass('home')} inline-flex items-center gap-2`}
              >
                <svg
                  className="w-4 h-4 text-gold shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                  />
                </svg>
                <span>{t('nav.home')}</span>
              </a>
            </div>

<<<<<<< Updated upstream
            {/* Menu landing page disembunyikan di dashboard */}
            {isDashboard && user?.role === 'consultant' && (
              <div className="space-y-1 py-1 px-3 border-b border-white/10 mb-2">
                <p className="text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1">
                  Menu Pembimbing
                </p>
                <Link
                  to="/dashboard"
                  onClick={() => setOpen(false)}
                  className={`block px-3 py-2 rounded-lg text-sm font-medium ${
                    location.pathname === '/dashboard' || location.pathname.startsWith('/dashboard/konsultasi')
                      ? 'text-gold bg-white/10 font-bold'
                      : 'text-white/80 hover:text-gold'
                  }`}
                >
                  📋 {t('nav.consultations')}
                </Link>
                <Link
                  to="/dashboard/pesan"
                  onClick={() => setOpen(false)}
                  className={`block px-3 py-2 rounded-lg text-sm font-medium ${
                    location.pathname === '/dashboard/pesan'
                      ? 'text-gold bg-white/10 font-bold'
                      : 'text-white/80 hover:text-gold'
                  }`}
                >
                  💬 {t('nav.messages')}
                </Link>
                <Link
                  to="/dashboard/jadwal"
                  onClick={() => setOpen(false)}
                  className={`block px-3 py-2 rounded-lg text-sm font-medium ${
                    location.pathname === '/dashboard/jadwal'
                      ? 'text-gold bg-white/10 font-bold'
                      : 'text-white/80 hover:text-gold'
                  }`}
                >
                  🗓️ {t('nav.schedule')}
                </Link>
                <Link
                  to="/dashboard/pendapatan"
                  onClick={() => setOpen(false)}
                  className={`block px-3 py-2 rounded-lg text-sm font-medium ${
                    location.pathname === '/dashboard/pendapatan'
                      ? 'text-gold bg-white/10 font-bold'
                      : 'text-white/80 hover:text-gold'
                  }`}
                >
                  💰 {t('nav.earnings')}
                </Link>
              </div>
            )}

            {!isDashboard && (
              <>
                {/* Mobile Layanan dropdown */}
                <div>
                  <div className="flex items-center justify-between pr-3">
=======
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
>>>>>>> Stashed changes
                    <a
                      href="/#layanan"
                      onClick={(e) => { e.preventDefault(); goToSection('services', 'layanan'); }}
<<<<<<< Updated upstream
                      className={mobileNavItemClass('services')}
=======
                      className="block py-2 text-xs text-slate-700 hover:text-teal-dark font-medium transition-colors duration-150"
>>>>>>> Stashed changes
                    >
                      {t('nav.services')}
                    </a>
                    <button
                      type="button"
                      onClick={() => setMobileSvcOpen((v) => !v)}
                      className="p-2 text-white/70 hover:text-gold"
                      aria-label={t('nav.services')}
                    >
                      <svg
                        className={`w-4 h-4 transition-transform duration-200 ${mobileSvcOpen ? 'rotate-180' : ''}`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>
                  {mobileSvcOpen && serviceList.length > 0 && (
                    <div className="pl-6 pr-3 py-1 space-y-1 border-l border-white/10 ml-3">
                      {serviceList.slice(0, 6).map((svc) => (
                        <a
                          key={svc.id}
                          href="/#layanan"
                          onClick={(e) => { e.preventDefault(); goToSection('services', 'layanan'); }}
                          className="block py-2 text-xs text-white/70 hover:text-gold transition-colors"
                        >
                          {lang === 'en' ? svc.name_en : svc.name_id}
                        </a>
                      ))}
                    </div>
                  )}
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
