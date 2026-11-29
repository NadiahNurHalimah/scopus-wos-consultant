import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui';

export default function PlaceholderDashboardPage({ type = 'messages' }) {
  const { t } = useTranslation();

  const configs = {
    messages: {
      icon: '💬',
      title: t('nav.messages'),
      desc: 'Pusat percakapan langsung dan integrasi pesan real-time sedang disinkronkan dengan sistem konsultasi.',
    },
    schedule: {
      icon: '🗓️',
      title: t('nav.schedule'),
      desc: 'Fitur kalender penjadwalan sesi konsultasi dan sinkronisasi Google Calendar sedang dalam tahap pengujian.',
    },
    earnings: {
      icon: '💰',
      title: t('nav.earnings'),
      desc: 'Panel pencatatan honor, riwayat termin pembayaran, dan laporan insentif pembimbing akan segera hadir.',
    },
  };

  const current = configs[type] || configs.messages;

  return (
    <div className="min-h-screen bg-cream pt-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <div className="card !p-8 sm:!p-12 bg-white border border-gray-100 shadow-sm text-center max-w-xl mx-auto">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gold/10 text-gold flex items-center justify-center text-3xl">
            {current.icon}
          </div>

          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-navy/5 text-navy border border-navy/10 mb-3">
            {t('consultant.placeholder_page_title')}
          </span>

          <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-navy mb-2">
            {current.title}
          </h1>

          <p className="text-gray-500 text-sm leading-relaxed mb-6">
            {current.desc}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link to="/dashboard">
              <Button variant="primary">
                ← Kembali ke Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
