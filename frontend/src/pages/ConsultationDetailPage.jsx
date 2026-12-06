import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { consultations as consultApi, ApiError } from '../lib/api';
import { ErrorBox, StatusBadge } from '../components/ui';
import { ConsultationDetailSkeleton } from '../components/Skeletons';

// Modular consultation components
import CancellationBanner from '../components/consultation/CancellationBanner';
import StatusTracker from '../components/consultation/StatusTracker';
import ActionButtonsBar from '../components/consultation/ActionButtonsBar';
import ConsultationDetailCard from '../components/consultation/ConsultationDetailCard';
import PaymentCard from '../components/consultation/PaymentCard';
import SessionScheduleCard from '../components/consultation/SessionScheduleCard';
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

  if (loading) return <ConsultationDetailSkeleton />;

  // Jika konsultan / user tidak memiliki akses (403), tampilkan halaman AccessDenied
  if (isForbidden) {
    return (
      <div className="min-h-screen bg-cream pt-20">
        <AccessDenied />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream pt-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tombol Kembali ke Dashboard */}
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-navy hover:text-teal-dark text-sm font-semibold mb-6 transition-colors duration-150 min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('consultation.back', 'Kembali ke Dashboard')}</span>
        </Link>

        {error && <ErrorBox message={error} onRetry={loadData} />}

        {!error && consultation && (
          <div className="space-y-6 animate-fade-in">
            {/* Banner Alasan Pembatalan (tampil mencolok di atas jika status cancelled) */}
            <CancellationBanner
              consultation={consultation}
              statusLogs={statusLogs}
            />

            {/* Header & Status Tracker Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-7 shadow-sm space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs font-bold text-teal-dark uppercase tracking-wider bg-teal-light border border-teal/30 px-2.5 py-0.5 rounded-md">
                      {consultation.code}
                    </span>
                    <span className="text-xs text-slate-600 font-medium">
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

              {/* 5 Tahap Status Tracker */}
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

              {/* Informasi Pembayaran */}
              <PaymentCard
                consultation={consultation}
                currentUserRole={user?.role}
                onPaymentUpdated={loadData}
              />
            </div>

            {/* Jadwal Sesi Zoom / Tatap Muka Offline */}
            <SessionScheduleCard
              consultation={consultation}
              currentUser={user}
              onSessionUpdated={loadData}
            />

            {/* Panel Naskah & Riwayat Versi */}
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

            {/* Panel Rating & Ulasan */}
            <RatingReviewPanel
              consultation={consultation}
              currentUserRole={user?.role}
              onRatingSubmitted={loadData}
            />

            {/* Panel Diskusi & Chat */}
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
