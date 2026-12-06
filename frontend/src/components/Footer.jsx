import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Mail, MapPin, Phone } from 'lucide-react';
import { SITE } from '../config/site';

export default function Footer() {
  const { t } = useTranslation();
  const year  = new Date().getFullYear();

  const links = [
    { to: '/program',          label: t('nav.programs') },
    { to: '/referensi-paper',  label: t('nav.references') },
    { to: '/artikel',          label: t('nav.articles') },
    { to: '/kerjasama-kampus', label: t('nav.institution_mou') },
    { to: '/cek-paper',        label: t('nav.track_paper') },
    { to: '/diagnosa',         label: t('nav.free_diagnosis') },
    { href: '/#faq',           label: t('nav.faq') },
    { href: '/#kontak',        label: t('nav.contact') },
  ];

  return (
    <footer className="bg-navy text-white border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <img src="/logo.png" alt={SITE.name} className="h-11 w-11 rounded-lg bg-white p-1 object-contain shadow-sm" />
              <div>
                <p className="font-heading font-bold text-white">{SITE.name}</p>
                <p className="text-teal-light text-xs font-medium">{SITE.tagline}</p>
              </div>
            </div>
            <p className="text-white/80 text-sm leading-relaxed">{t('footer.tagline')}</p>
          </div>

          {/* Links */}
          <div>
            <h3 className="font-heading font-semibold text-teal-light mb-4 text-xs uppercase tracking-wider">
              {t('footer.links')}
            </h3>
            <ul className="space-y-2.5">
              {links.map((l) => (
                <li key={l.to || l.href}>
                  {l.to ? (
                    <Link
                      to={l.to}
                      className="text-white/80 hover:text-teal-light text-sm transition-colors duration-150 inline-flex items-center gap-1.5"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-teal" aria-hidden="true" />
                      <span>{l.label}</span>
                    </Link>
                  ) : (
                    <a
                      href={l.href}
                      className="text-white/80 hover:text-teal-light text-sm transition-colors duration-150 inline-flex items-center gap-1.5"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-teal" aria-hidden="true" />
                      <span>{l.label}</span>
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-heading font-semibold text-teal-light mb-4 text-xs uppercase tracking-wider">
              {t('contact.title')}
            </h3>
            <ul className="space-y-3 text-sm text-white/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-teal mt-0.5 shrink-0" aria-hidden="true" />
                <span>{SITE.address.street}, {SITE.address.city}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-teal shrink-0" aria-hidden="true" />
                <a href={SITE.whatsappLink} className="hover:text-teal-light transition-colors duration-150">
                  {SITE.phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-teal shrink-0" aria-hidden="true" />
                <a href={`mailto:${SITE.email}`} className="hover:text-teal-light transition-colors duration-150 break-all">
                  {SITE.email}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/15 mt-10 pt-6 text-center">
          <p className="text-white/75 text-xs">
            {t('footer.copyright', { year })}
          </p>
        </div>
      </div>
    </footer>
  );
}
