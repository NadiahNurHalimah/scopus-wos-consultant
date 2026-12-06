import { useState, useMemo, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { ClipboardList, X } from 'lucide-react';
import { consultations as consultApi, services as servicesApi, ApiError } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { Button, EmptyState, ErrorBox, Modal, Spinner } from '../ui';
import { ConsultationListSkeleton } from '../Skeletons';
import ConsultantSummaryCards from './ConsultantSummaryCards';
import ConsultantFilterBar from './ConsultantFilterBar';
import ConsultantConsultationCard from './ConsultantConsultationCard';
import ConsultantActivityPanel from './ConsultantActivityPanel';
import ConsultantSchedulePanel from './ConsultantSchedulePanel';
import ConsultantAvailabilityToggle from './ConsultantAvailabilityToggle';
import ConsultantRejectModal from './ConsultantRejectModal';

export default function ConsultantDashboardView({ user }) {
  const { t } = useTranslation();
  const toast = useToast();

  const [consultations, setConsultations] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filter & Search & Sort states
  const [statusTab, setStatusTab] = useState('all'); // all, action_needed, in_progress, completed, cancelled
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedService, setSelectedService] = useState('');
  const [sortBy, setSortBy] = useState('newest'); // newest, deadline

  // Action Modals State
  const [acceptingItem, setAcceptingItem] = useState(null);
  const [rejectingItem, setRejectingItem] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionFeedback, setActionFeedback] = useState(null); // { type: 'success'|'error', message }

  // Load consultations & services
  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [consRes, svcRes] = await Promise.all([
        consultApi.list(),
        servicesApi.list().catch(() => ({ data: [] })),
      ]);
      setConsultations(consRes.data || []);
      setServices(svcRes.data || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ─── Metrics Calculation ──────────────────────────────────────────────────
  const metrics = useMemo(() => {
    let activeCount = 0;
    let unreadCount = 0;
    let actionNeededCount = 0;
    let urgentDeadlinesCount = 0;
    let nearestDeadlineDate = null;

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    consultations.forEach((c) => {
      // Konsultasi Aktif
      if (['in_review', 'in_progress', 'revision'].includes(c.status)) {
        activeCount++;
      }
      // Pesan Baru
      unreadCount += Number(c.unread_count || 0);

      // Perlu Tindakan (Diajukan dan belum diproses / butuh review)
      if (c.status === 'submitted') {
        actionNeededCount++;
      }

      // Deadline terdekat (≤ 7 hari)
      const targetDeadline = c.deadline || c.estimated_deadline;
      if (targetDeadline) {
        const d = new Date(targetDeadline);
        if (!isNaN(d.getTime())) {
          const diffDays = Math.ceil((d - today) / (1000 * 60 * 60 * 24));
          if (diffDays >= 0 && diffDays <= 7) {
            urgentDeadlinesCount++;
          }
          if (diffDays >= 0) {
            if (!nearestDeadlineDate || d < nearestDeadlineDate) {
              nearestDeadlineDate = d;
            }
          }
        }
      }
    });

    return {
      activeCount,
      unreadCount,
      actionNeededCount,
      urgentDeadlinesCount,
      nearestDeadlineFormatted: nearestDeadlineDate
        ? nearestDeadlineDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
        : null,
    };
  }, [consultations]);

  // ─── Filter Tabs & Counts ─────────────────────────────────────────────────
  const tabs = useMemo(() => {
    const counts = {
      all: consultations.length,
      action_needed: consultations.filter((c) => c.status === 'submitted').length,
      in_progress: consultations.filter((c) =>
        ['in_review', 'in_progress', 'revision', 'awaiting_payment'].includes(c.status)
      ).length,
      completed: consultations.filter((c) => c.status === 'completed').length,
      cancelled: consultations.filter((c) => c.status === 'cancelled').length,
    };

    return [
      { key: 'all', label: t('consultant.tab_all'), count: counts.all },
      { key: 'action_needed', label: t('consultant.tab_action_needed'), count: counts.action_needed },
      { key: 'in_progress', label: t('consultant.tab_in_progress'), count: counts.in_progress },
      { key: 'completed', label: t('consultant.tab_completed'), count: counts.completed },
      { key: 'cancelled', label: t('consultant.tab_cancelled'), count: counts.cancelled },
    ];
  }, [consultations, t]);

  // ─── Filter & Sort Logic ──────────────────────────────────────────────────
  const filteredConsultations = useMemo(() => {
    return consultations
      .filter((c) => {
        // Tab filter
        if (statusTab === 'action_needed' && c.status !== 'submitted') return false;
        if (
          statusTab === 'in_progress' &&
          !['in_review', 'in_progress', 'revision', 'awaiting_payment'].includes(c.status)
        )
          return false;
        if (statusTab === 'completed' && c.status !== 'completed') return false;
        if (statusTab === 'cancelled' && c.status !== 'cancelled') return false;

        // Service filter (cocokkan ID layanan atau Nama Layanan untuk keandalan maksimal)
        if (selectedService) {
          const matchId = String(c.service_id) === String(selectedService);
          const selectedSvcObj = services.find((s) => String(s.id) === String(selectedService));
          const matchName =
            selectedSvcObj &&
            (c.service_name_id === selectedSvcObj.name_id ||
              c.service_name_en === selectedSvcObj.name_en ||
              c.service_name === selectedSvcObj.name_id);
          if (!matchId && !matchName) return false;
        }

        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchCode = c.code?.toLowerCase().includes(q);
          const matchTitle = c.manuscript_title?.toLowerCase().includes(q);
          const matchClient = c.client_name?.toLowerCase().includes(q);
          if (!matchCode && !matchTitle && !matchClient) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'deadline') {
          const getDeadlineTimestamp = (item) => {
            const dl = item.deadline || item.estimated_deadline;
            if (dl) {
              const parsed = new Date(dl).getTime();
              if (!isNaN(parsed)) return parsed;
            }
            if (item.created_at) {
              return new Date(item.created_at).getTime() + 7 * 86400000;
            }
            return Infinity;
          };
          return getDeadlineTimestamp(a) - getDeadlineTimestamp(b);
        }
        // Default: newest
        return new Date(b.created_at || 0) - new Date(a.created_at || 0);
      });
  }, [consultations, statusTab, selectedService, searchQuery, sortBy, services]);

  // ─── Activities Generation ────────────────────────────────────────────────
  const recentActivities = useMemo(() => {
    const list = [];
    consultations.forEach((c) => {
      if (c.unread_count > 0) {
        list.push({
          id: `msg-${c.id}`,
          text: `Pesan baru dari ${c.client_name || 'Klien'}`,
          subtext: `${c.code}: ${c.manuscript_title}`,
          timestamp: c.updated_at || c.created_at,
        });
      }
      if (c.status === 'submitted') {
        list.push({
          id: `sub-${c.id}`,
          text: `Konsultasi baru diajukan oleh ${c.client_name || 'Klien'}`,
          subtext: `${c.code}: ${c.manuscript_title}`,
          timestamp: c.created_at,
        });
      }
      if (c.status === 'revision') {
        list.push({
          id: `rev-${c.id}`,
          text: `Revisi naskah diunggah`,
          subtext: `${c.code}: ${c.manuscript_title}`,
          timestamp: c.updated_at || c.created_at,
        });
      }
    });

    // Urutkan berdasarkan timestamp terbaru
    return list
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 5);
  }, [consultations]);

  // ─── Upcoming Deadlines for Sidebar Panel ────────────────────────────────
  const upcomingSchedules = useMemo(() => {
    return consultations
      .filter((c) => !['completed', 'cancelled'].includes(c.status))
      .map((c) => ({
        id: c.id,
        title: c.manuscript_title,
        client_name: c.client_name || '-',
        due: new Date(c.deadline || c.estimated_deadline || c.created_at),
      }))
      .filter((item) => !Number.isNaN(item.due.getTime()))
      .sort((a, b) => a.due - b.due)
      .slice(0, 4)
      .map((item) => ({
        ...item,
        time: item.due.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
      }));
  }, [consultations]);

  // ─── Action Handlers ──────────────────────────────────────────────────────
  function handleAccept(c) {
    setAcceptingItem(c);
  }

  async function handleConfirmAccept() {
    if (!acceptingItem) return;
    setActionLoading(true);
    setActionFeedback(null);
    try {
      await consultApi.updateStatus(acceptingItem.id, {
        status: 'in_review',
        notes: 'Diterima oleh pembimbing',
      });
      setAcceptingItem(null);
      toast.success(t('consultant.accept_success'));
      await loadData();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common.error');
      setActionFeedback({ type: 'error', message: msg });
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  }

  function handleOpenReject(c) {
    setRejectingItem(c);
  }

  async function handleConfirmReject(consultation, reason) {
    setActionLoading(true);
    setActionFeedback(null);
    try {
      await consultApi.updateStatus(consultation.id, {
        status: 'cancelled',
        notes: reason,
      });
      setRejectingItem(null);
      toast.success(t('consultant.reject_success'));
      await loadData();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common.error');
      setActionFeedback({ type: 'error', message: msg });
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Header Row for Consultant */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <h1 className="font-heading font-bold text-2xl text-navy">
            {t('dashboard.welcome', { name: user?.name?.split(' ')[0] || '' })}
          </h1>
          <p className="text-slate-600 text-sm mt-0.5">
            {t('consultant.portal_subtitle')}
          </p>
        </div>

        {/* Toggle Ketersediaan */}
        <ConsultantAvailabilityToggle />
      </div>

      {/* Action Feedback Banner */}
      {actionFeedback && (
        <div
          className={`p-3 rounded-xl text-xs font-semibold flex items-center justify-between transition-all ${
            actionFeedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <span>{actionFeedback.message}</span>
          <button
            type="button"
            onClick={() => setActionFeedback(null)}
            className="text-slate-600 hover:text-navy font-bold ml-2 p-1"
            aria-label={t('common.close')}
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* 4 Kartu Ringkasan Pembimbing */}
      <ConsultantSummaryCards metrics={metrics} />

      {/* Main Grid: Consultations List (Left) + Right Sidebar (Activities & Schedule) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Kolom Kiri: Filter Bar & Daftar Konsultasi (2 spans) */}
        <div className="lg:col-span-2 space-y-4">
          <ConsultantFilterBar
            tabs={tabs}
            activeTab={statusTab}
            onTabChange={setStatusTab}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            services={services}
            selectedService={selectedService}
            onServiceChange={setSelectedService}
            sortBy={sortBy}
            onSortChange={setSortBy}
          />

          {/* Loading & Error States */}
          {loading && <ConsultationListSkeleton count={4} />}

          {error && !loading && (
            <ErrorBox message={error} onRetry={loadData} />
          )}

          {/* Empty State */}
          {!loading && !error && filteredConsultations.length === 0 && (
            <EmptyState
              icon={<ClipboardList className="w-7 h-7" aria-hidden="true" />}
              title={
                statusTab !== 'all' || searchQuery || selectedService
                  ? t('dashboard.no_results')
                  : t('dashboard.no_consultations')
              }
              description={
                statusTab === 'all' && !searchQuery && !selectedService
                  ? 'Saat ini belum ada data konsultasi yang ditugaskan kepada Anda.'
                  : ''
              }
            />
          )}

          {/* Cards List */}
          {!loading && !error && filteredConsultations.length > 0 && (
            <div className="space-y-3.5">
              {filteredConsultations.map((c) => (
                <ConsultantConsultationCard
                  key={c.id}
                  c={c}
                  onAccept={handleAccept}
                  onReject={handleOpenReject}
                />
              ))}
            </div>
          )}
        </div>

        {/* Kolom Kanan: Panel Aktivitas & Jadwal Sesi (1 span) */}
        <div className="space-y-5">
          <ConsultantActivityPanel activities={recentActivities} />
          <ConsultantSchedulePanel schedules={upcomingSchedules} />
        </div>
      </div>

      {/* Accept Confirmation Modal */}
      <Modal
        open={Boolean(acceptingItem)}
        title={t('consultant.accept_confirm_title')}
        onClose={() => !actionLoading && setAcceptingItem(null)}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">{t('consultant.accept_confirm_desc')}</p>
          {acceptingItem && (
            <div className="bg-cream p-3 rounded-xl border border-cream-dark text-xs">
              <p className="font-mono font-bold text-teal-dark">{acceptingItem.code}</p>
              <p className="font-semibold text-navy mt-0.5">{acceptingItem.manuscript_title}</p>
            </div>
          )}
          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
              disabled={actionLoading}
              onClick={() => setAcceptingItem(null)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              variant="primary"
              className="flex-1"
              disabled={actionLoading}
              onClick={handleConfirmAccept}
            >
              {actionLoading ? <Spinner size="sm" /> : t('consultant.btn_accept')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Reject Reason Confirmation Modal */}
      <ConsultantRejectModal
        open={Boolean(rejectingItem)}
        consultation={rejectingItem}
        onClose={() => setRejectingItem(null)}
        onConfirm={handleConfirmReject}
        loading={actionLoading}
      />
    </div>
  );
}
