import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { consultations as consultApi, ApiError } from '../lib/api';
import { PageSpinner, ErrorBox, StatusBadge } from '../components/ui';

// Modular consultation components
import CancellationBanner from '../components/consultation/CancellationBanner';
import StatusTracker from '../components/consultation/StatusTracker';
import ActionButtonsBar from '../components/consultation/ActionButtonsBar';
import ConsultationDetailCard from '../components/consultation/ConsultationDetailCard';
import PaymentCard from '../components/consultation/PaymentCard';
import ManuscriptPanel from '../components/consultation/ManuscriptPanel';
import ReviewPanel from '../components/consultation/ReviewPanel';
import FinalDeliverablePanel from '../components/consultation/FinalDeliverablePanel';
import RatingReviewPanel from '../components/consultation/RatingReviewPanel';
import ChatPanel from '../components/consultation/ChatPanel';
import StatusLogsPanel from '../components/consultation/StatusLogsPanel';
import AccessDenied from '../components/consultation/AccessDenied';

export default function ConsultationDetailPage() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { user } = useAuth();

  const [consultation, setConsultation] = useState(null);
  const [manuscripts, setManuscripts] = useState([]);
  const [statusLogs, setStatusLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isForbidden, setIsForbidden] = useState(false);

  const loadData = useCallback(() => {
    setLoading(true);
    setIsForbidden(false);
    setError('');

    consultApi
      .get(id)
      .then((d) => {
        setConsultation(d.data);
        setManuscripts(d.data.manuscripts || []);
        setStatusLogs(d.data.status_logs || []);
        setError('');
      })
      .catch((e) => {
        if (e instanceof ApiError && e.status === 403) {
          setIsForbidden(true);
        } else {
          setError(e instanceof ApiError ? e.message : t('common.error'));
        }
      })
      .finally(() => setLoading(false));
  }, [id, t]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <PageSpinner />;

  // Bug 3: Jika konsultan / user tidak memiliki akses (403), tampilkan halaman AccessDenied
  if (isForbidden) {
    return (
      <div className="min-h-screen bg-cream pt-20">
        <AccessDenied />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream pt-20">
      {/* Bug 5: Lebar container diperluas dari max-w-4xl ke max-w-6xl untuk tampilan desktop yang leluasa */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tombol Kembali ke Dashboard */}
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-navy hover:text-gold text-sm font-semibold mb-6 transition-colors min-h-[44px]"
        >
          ← {t('consultation.back', 'Kembali ke Dashboard')}
        </Link>

        {error && <ErrorBox message={error} onRetry={loadData} />}

        {!error && consultation && (
          <div className="space-y-6 animate-fade-in">
            {/* Bug 4: Banner Alasan Pembatalan (tampil mencolok di atas jika status cancelled) */}
            <CancellationBanner
              consultation={consultation}
              statusLogs={statusLogs}
            />

            {/* Header & Status Tracker Card */}
            <div className="bg-white rounded-3xl border border-gray-100 p-5 sm:p-7 shadow-sm space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs font-bold text-gold uppercase tracking-wider bg-gold/10 px-2.5 py-0.5 rounded-md">
                      {consultation.code}
                    </span>
                    <span className="text-xs text-gray-400">
                      Target Jurnal: {consultation.target_index || 'Scopus/WoS'} ({consultation.target_quartile || '-'})
                    </span>
                  </div>
                  <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-navy">
                    {consultation.manuscript_title}
                  </h1>
                </div>

                <StatusBadge
                  status={consultation.status}
                  label={t(`status.${consultation.status}`)}
                />
              </div>

              {/* Bug 2: 5 Tahap Status Tracker (submitted -> in_review -> awaiting_payment -> in_progress -> completed) */}
              <StatusTracker
                currentStatus={consultation.status}
                statusLogs={statusLogs}
              />

              {/* Bilah Tombol Aksi Sesuai Peran & Status */}
              <ActionButtonsBar
                consultation={consultation}
                currentUser={user}
                onStatusUpdated={loadData}
                onAssignUpdated={loadData}
              />
            </div>

            {/* Grid 2 Kolom untuk Info & Pembayaran (Responsif) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Detail Konsultasi (Layanan, Paket, Deadline, Bidang Ilmu, Catatan) */}
              <ConsultationDetailCard consultation={consultation} />

              {/* Informasi Pembayaran: Klien melihat rincian & bukti; Konsultan hanya status Lunas/Belum Lunas */}
              <PaymentCard
                consultation={consultation}
                currentUserRole={user?.role}
                onPaymentUpdated={loadData}
              />
            </div>

            {/* Panel Naskah & Riwayat Versi (Upload aktif hanya saat in_progress bagi klien) */}
            <ManuscriptPanel
              manuscripts={manuscripts}
              consultationId={id}
              consultationStatus={consultation.status}
              currentUserRole={user?.role}
              onUploaded={(newMs) => setManuscripts((prev) => [newMs, ...prev])}
            />

            {/* Panel Review & Evaluasi Terstruktur */}
            <ReviewPanel
              reviews={consultation.reviews || []}
              manuscripts={manuscripts}
              consultationId={id}
              consultationStatus={consultation.status}
              currentUserRole={user?.role}
              onReviewSubmitted={loadData}
            />

            {/* Hasil Akhir Konsultasi (Final Deliverable) */}
            <FinalDeliverablePanel
              manuscripts={manuscripts}
              consultationId={id}
              consultationStatus={consultation.status}
              currentUserRole={user?.role}
              onUploaded={(newMs) => setManuscripts((prev) => [newMs, ...prev])}
            />

            {/* Panel Rating & Ulasan (Klien dapat mengulas saat Selesai) */}
            <RatingReviewPanel
              consultation={consultation}
              currentUserRole={user?.role}
              onRatingSubmitted={loadData}
            />

            {/* Panel Diskusi & Chat (Bug 1: Read-only jika Dibatalkan atau Selesai) */}
            <ChatPanel
              consultationId={id}
              consultationStatus={consultation.status}
              currentUser={user}
            />

            {/* Riwayat Perubahan Status & Alasan */}
            <StatusLogsPanel logs={statusLogs} />
          </div>
        )}
      </div>
    </div>
  );
}
