import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Ban,
  Check,
  CreditCard,
  Download,
  FileText,
  Hourglass,
  MessageSquare,
  Package,
  PenLine,
  Star,
  UserPlus,
  X,
  Zap,
} from 'lucide-react';
import { admin as adminApi, consultations as consultApi, ApiError } from '../../lib/api';
import { Button, Modal, Textarea, Input, Select, Spinner } from '../ui';

export default function ActionButtonsBar({
  consultation,
  currentUser,
  onStatusUpdated,
  onAssignUpdated,
}) {
  const { t } = useTranslation();
  const role = currentUser?.role;
  const status = consultation.status;

  // Modals state
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [cancelErr, setCancelErr] = useState('');

  const [acceptModalOpen, setAcceptModalOpen] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [acceptErr, setAcceptErr] = useState('');

  const [proceedPaymentModalOpen, setProceedPaymentModalOpen] = useState(false);
  const [proceedingPayment, setProceedingPayment] = useState(false);
  const [proceedPaymentErr, setProceedPaymentErr] = useState('');

  const [completeModalOpen, setCompleteModalOpen] = useState(false);
  const [completeNotes, setCompleteNotes] = useState('');
  const [completePublicNote, setCompletePublicNote] = useState('');
  const [completeIsPublic, setCompleteIsPublic] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [completeErr, setCompleteErr] = useState('');

  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [consultantIdInput, setConsultantIdInput] = useState('');
  const [consultantsList, setConsultantsList] = useState([]);
  const [loadingConsultants, setLoadingConsultants] = useState(false);
  const [consultantsLoadErr, setConsultantsLoadErr] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [assignErr, setAssignErr] = useState('');

  useEffect(() => {
    if (!assignModalOpen || role !== 'admin') return;
    const initialId = consultation.consultant_id || consultation.preferred_consultant_id || '';
    setConsultantIdInput(initialId ? String(initialId) : '');
    setAssignErr('');
    setLoadingConsultants(true);
    setConsultantsLoadErr(false);
    adminApi
      .consultants()
      .then((res) => setConsultantsList(res.data || []))
      .catch(() => {
        setConsultantsList([]);
        setConsultantsLoadErr(true);
      })
      .finally(() => setLoadingConsultants(false));
  }, [assignModalOpen, role, consultation.consultant_id, consultation.preferred_consultant_id]);

  const [adminStatusModalOpen, setAdminStatusModalOpen] = useState(false);
  const [manualStatus, setManualStatus] = useState('');
  const [manualNotes, setManualNotes] = useState('');
  const [manualPublicNote, setManualPublicNote] = useState('');
  const [manualIsPublic, setManualIsPublic] = useState(true);
  const [updatingManual, setUpdatingManual] = useState(false);
  const [manualErr, setManualErr] = useState('');

  const isAssignedToMe = consultation.consultant_id === currentUser?.id;
  const isUnassigned = !consultation.consultant_id;

  function scrollToSection(id) {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // 1. Handle Cancel / Reject
  async function handleConfirmCancel() {
    if (!cancelReason.trim() || cancelReason.trim().length < 3) {
      setCancelErr('Alasan pembatalan/penolakan wajib diisi (minimal 3 karakter)');
      return;
    }
    setCancelling(true);
    setCancelErr('');
    try {
      await consultApi.updateStatus(consultation.id, {
        status: 'cancelled',
        notes: cancelReason.trim(),
      });
      setCancelModalOpen(false);
      setCancelReason('');
      if (onStatusUpdated) onStatusUpdated();
    } catch (err) {
      setCancelErr(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setCancelling(false);
    }
  }

  // 2. Handle Accept (Consultant accepts submitted consultation)
  async function handleConfirmAccept() {
    setAccepting(true);
    setAcceptErr('');
    try {
      // Konsultan menerima konsultasi: ubah status ke in_review (dan backend otomatis assign consultant_id)
      await consultApi.updateStatus(consultation.id, {
        status: 'in_review',
        notes: 'Konsultasi diterima oleh pembimbing',
      });
      setAcceptModalOpen(false);
      if (onStatusUpdated) onStatusUpdated();
    } catch (err) {
      setAcceptErr(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setAccepting(false);
    }
  }

  // 3. Handle Proceed to Payment (Consultant in in_review)
  async function handleConfirmProceedPayment() {
    setProceedingPayment(true);
    setProceedPaymentErr('');
    try {
      await consultApi.updateStatus(consultation.id, {
        status: 'awaiting_payment',
        notes: 'Pembimbing telah meninjau pengajuan dan menerbitkan tagihan pembayaran',
      });
      setProceedPaymentModalOpen(false);
      if (onStatusUpdated) onStatusUpdated();
    } catch (err) {
      setProceedPaymentErr(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setProceedingPayment(false);
    }
  }

  // 4. Handle Mark Complete (Consultant marks in_progress -> completed)
  async function handleConfirmComplete() {
    setCompleting(true);
    setCompleteErr('');
    try {
      await consultApi.updateStatus(consultation.id, {
        status: 'completed',
        notes: completeNotes.trim() || 'Konsultasi dan bimbingan naskah telah diselesaikan.',
        public_note: completePublicNote.trim() || undefined,
        is_public: completeIsPublic,
      });
      setCompleteModalOpen(false);
      setCompleteNotes('');
      setCompletePublicNote('');
      setCompleteIsPublic(true);
      if (onStatusUpdated) onStatusUpdated();
    } catch (err) {
      setCompleteErr(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setCompleting(false);
    }
  }

  // 5. Handle Admin Assign
  async function handleAdminAssign(e) {
    e.preventDefault();
    if (!consultantIdInput.trim()) return;
    setAssigning(true);
    setAssignErr('');
    try {
      await consultApi.assign(consultation.id, Number(consultantIdInput.trim()));
      setAssignModalOpen(false);
      setConsultantIdInput('');
      if (onAssignUpdated) onAssignUpdated();
    } catch (err) {
      setAssignErr(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setAssigning(false);
    }
  }

  // 6. Handle Admin Manual Status
  async function handleAdminStatus(e) {
    e.preventDefault();
    if (!manualStatus) return;
    setUpdatingManual(true);
    setManualErr('');
    try {
      await consultApi.updateStatus(consultation.id, {
        status: manualStatus,
        notes: manualNotes.trim() || undefined,
        public_note: manualPublicNote.trim() || undefined,
        is_public: manualIsPublic,
      });
      setAdminStatusModalOpen(false);
      setManualStatus('');
      setManualNotes('');
      setManualPublicNote('');
      setManualIsPublic(true);
      if (onStatusUpdated) onStatusUpdated();
    } catch (err) {
      setManualErr(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setUpdatingManual(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200/80">
      <div className="flex flex-wrap items-center gap-2">
        {/* AKSI STATUS = SUBMITTED */}
        {status === 'submitted' && (
          <>
            {role === 'client' && (
              <Button
                variant="danger"
                className="!py-1.5 !px-3.5 !text-xs font-semibold"
                onClick={() => {
                  setCancelErr('');
                  setCancelReason('');
                  setCancelModalOpen(true);
                }}
              >
                <Ban className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>{t('consultation.cancel_btn', 'Batalkan Pengajuan')}</span>
              </Button>
            )}

            {role === 'consultant' && (isAssignedToMe || isUnassigned) && (
              <>
                <Button
                  variant="gold"
                  className="!py-1.5 !px-3.5 !text-xs font-semibold"
                  onClick={() => {
                    setAcceptErr('');
                    setAcceptModalOpen(true);
                  }}
                >
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>Terima Bimbingan</span>
                </Button>
                <Button
                  variant="danger"
                  className="!py-1.5 !px-3.5 !text-xs font-semibold"
                  onClick={() => {
                    setCancelErr('');
                    setCancelReason('');
                    setCancelModalOpen(true);
                  }}
                >
                  <X className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>Tolak Pengajuan</span>
                </Button>
              </>
            )}
          </>
        )}

        {/* AKSI STATUS = IN_REVIEW */}
        {status === 'in_review' && (
          <>
            {role === 'consultant' && isAssignedToMe && (
              <>
                <Button
                  variant="gold"
                  className="!py-1.5 !px-3.5 !text-xs font-semibold"
                  onClick={() => {
                    setProceedPaymentErr('');
                    setProceedPaymentModalOpen(true);
                  }}
                >
                  <CreditCard className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>Terbitkan Tagihan Pembayaran</span>
                </Button>
                <Button
                  variant="danger"
                  className="!py-1.5 !px-3.5 !text-xs font-semibold"
                  onClick={() => {
                    setCancelErr('');
                    setCancelReason('');
                    setCancelModalOpen(true);
                  }}
                >
                  <X className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>Batalkan</span>
                </Button>
              </>
            )}

            {role === 'client' && (
              <Button
                variant="danger"
                className="!py-1.5 !px-3.5 !text-xs font-semibold"
                onClick={() => {
                  setCancelErr('');
                  setCancelReason('');
                  setCancelModalOpen(true);
                }}
              >
                <Ban className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>Batalkan Konsultasi</span>
              </Button>
            )}
          </>
        )}

        {/* AKSI STATUS = AWAITING_PAYMENT */}
        {status === 'awaiting_payment' && (
          <>
            {role === 'client' && (
              <>
                <Button
                  variant="gold"
                  className="!py-1.5 !px-3.5 !text-xs font-semibold"
                  onClick={() => scrollToSection('payment-section')}
                >
                  <CreditCard className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>Bayar / Unggah Bukti Transfer</span>
                </Button>
                <Button
                  variant="danger"
                  className="!py-1.5 !px-3.5 !text-xs font-semibold"
                  onClick={() => {
                    setCancelErr('');
                    setCancelReason('');
                    setCancelModalOpen(true);
                  }}
                >
                  <Ban className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>Batalkan Konsultasi</span>
                </Button>
              </>
            )}

            {role === 'consultant' && (
              <span className="inline-flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200 font-medium">
                <Hourglass className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>Menunggu verifikasi pembayaran klien</span>
              </span>
            )}
          </>
        )}

        {/* AKSI STATUS = IN_PROGRESS */}
        {status === 'in_progress' && (
          <>
            {role === 'consultant' && isAssignedToMe && (
              <>
                <Button
                  variant="gold"
                  className="!py-1.5 !px-3.5 !text-xs font-semibold"
                  onClick={() => scrollToSection('review-section')}
                >
                  <PenLine className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>Tulis Review Naskah</span>
                </Button>
                <Button
                  variant="secondary"
                  className="!py-1.5 !px-3.5 !text-xs font-semibold"
                  onClick={() => scrollToSection('final-deliverable-section')}
                >
                  <Package className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>Unggah Hasil Akhir</span>
                </Button>
                <Button
                  variant="primary"
                  className="!py-1.5 !px-3.5 !text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                  onClick={() => {
                    setCompleteErr('');
                    setCompleteNotes('');
                    setCompleteModalOpen(true);
                  }}
                >
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>Tandai Selesai</span>
                </Button>
              </>
            )}

            {role === 'client' && (
              <>
                <Button
                  variant="primary"
                  className="!py-1.5 !px-3.5 !text-xs font-semibold"
                  onClick={() => scrollToSection('manuscript-section')}
                >
                  <FileText className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>Unggah Revisi Naskah</span>
                </Button>
                <Button
                  variant="secondary"
                  className="!py-1.5 !px-3.5 !text-xs font-semibold"
                  onClick={() => scrollToSection('chat-section')}
                >
                  <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>Diskusi Chat</span>
                </Button>
              </>
            )}
          </>
        )}

        {/* AKSI STATUS = COMPLETED */}
        {status === 'completed' && (
          <>
            {role === 'client' && (
              <>
                <Button
                  variant="gold"
                  className="!py-1.5 !px-3.5 !text-xs font-semibold"
                  onClick={() => scrollToSection('final-deliverable-section')}
                >
                  <Download className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>Unduh Hasil Akhir</span>
                </Button>
                <Button
                  variant="secondary"
                  className="!py-1.5 !px-3.5 !text-xs font-semibold"
                  onClick={() => scrollToSection('rating-section')}
                >
                  <Star className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>Beri Ulasan & Rating</span>
                </Button>
              </>
            )}

            {role === 'consultant' && (
              <Button
                variant="secondary"
                className="!py-1.5 !px-3.5 !text-xs font-semibold"
                onClick={() => scrollToSection('final-deliverable-section')}
              >
                <Package className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>Kelola Hasil Akhir</span>
              </Button>
            )}
          </>
        )}

        {/* AKSI STATUS = CANCELLED */}
        {status === 'cancelled' && (
          <span className="inline-flex items-center gap-1.5 text-xs text-rose-700 bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-200 font-medium">
            <Ban className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>Konsultasi telah dibatalkan</span>
          </span>
        )}
      </div>

      {/* AKSI KHUSUS ADMIN */}
      {role === 'admin' && (
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            className="!py-1.5 !px-3 !text-xs font-medium"
            onClick={() => setAssignModalOpen(true)}
          >
            <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>Tugaskan Pembimbing</span>
          </Button>
          <Button
            variant="gold"
            className="!py-1.5 !px-3 !text-xs font-medium"
            onClick={() => setAdminStatusModalOpen(true)}
          >
            <Zap className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>Ubah Status</span>
          </Button>
        </div>
      )}

      {/* ── MODAL: BATALKAN / TOLAK KONSULTASI ────────────────────────────── */}
      <Modal
        open={cancelModalOpen}
        title={role === 'consultant' ? 'Tolak Pengajuan Konsultasi' : 'Batalkan Konsultasi'}
        onClose={() => setCancelModalOpen(false)}
      >
        <div className="space-y-4">
          <p className="text-slate-700 text-xs sm:text-sm">
            {role === 'consultant'
              ? 'Apakah Anda yakin ingin menolak pengajuan bimbingan ini? Alasan penolakan akan dikirimkan kepada klien.'
              : 'Apakah Anda yakin ingin membatalkan pengajuan konsultasi ini? Tindakan ini tidak dapat dibatalkan.'}
          </p>

          <div>
            <label htmlFor="cancel_reason" className="block text-xs font-semibold text-navy mb-1">
              Alasan Pembatalan / Penolakan <span className="text-red-500">*</span>
            </label>
            <Textarea
              id="cancel_reason"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Contoh: Jadwal bimbingan penuh, bidang ilmu belum sesuai, atau salah memilih paket..."
              className="text-xs !min-h-[80px]"
              required
            />
          </div>

          {cancelErr && <p className="text-xs text-red-600 font-medium">{cancelErr}</p>}

          <div className="flex gap-2 justify-end pt-2">
            <Button
              type="button"
              variant="secondary"
              className="!py-1.5 !px-4 !text-xs"
              onClick={() => setCancelModalOpen(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={cancelling}
              className="!py-1.5 !px-4 !text-xs font-semibold"
              onClick={handleConfirmCancel}
            >
              {cancelling ? <><Spinner size="sm" />Memproses...</> : 'Ya, Batalkan'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── MODAL: TERIMA KONSULTASI (KONSULTAN) ─────────────────────────── */}
      <Modal
        open={acceptModalOpen}
        title="Terima Bimbingan Konsultasi"
        onClose={() => setAcceptModalOpen(false)}
      >
        <div className="space-y-4">
          <p className="text-slate-700 text-xs sm:text-sm leading-relaxed">
            Dengan menerima pengajuan ini, Anda akan ditugaskan secara resmi sebagai pembimbing untuk naskah{' '}
            <strong className="text-navy font-bold">&ldquo;{consultation.manuscript_title}&rdquo;</strong>.
            Status konsultasi akan berpindah ke <strong className="text-navy font-semibold">Ditinjau</strong>.
          </p>

          {acceptErr && <p className="text-xs text-red-600 font-medium">{acceptErr}</p>}

          <div className="flex gap-2 justify-end pt-2">
            <Button
              type="button"
              variant="secondary"
              className="!py-1.5 !px-4 !text-xs"
              onClick={() => setAcceptModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="gold"
              disabled={accepting}
              className="!py-1.5 !px-4 !text-xs font-bold"
              onClick={handleConfirmAccept}
            >
              {accepting ? <><Spinner size="sm" />Memproses...</> : 'Terima & Lanjutkan'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── MODAL: TERBITKAN TAGIHAN PEMBAYARAN ──────────────────────────── */}
      <Modal
        open={proceedPaymentModalOpen}
        title="Terbitkan Tagihan Pembayaran"
        onClose={() => setProceedPaymentModalOpen(false)}
      >
        <div className="space-y-4">
          <p className="text-slate-700 text-xs sm:text-sm leading-relaxed">
            Anda telah selesai memeriksa kelengkapan pengajuan naskah awal. Langkah selanjutnya adalah menerbitkan tagihan pembayaran kepada klien untuk memulai proses konsultasi.
          </p>

          {proceedPaymentErr && <p className="text-xs text-red-600 font-medium">{proceedPaymentErr}</p>}

          <div className="flex gap-2 justify-end pt-2">
            <Button
              type="button"
              variant="secondary"
              className="!py-1.5 !px-4 !text-xs"
              onClick={() => setProceedPaymentModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="gold"
              disabled={proceedingPayment}
              className="!py-1.5 !px-4 !text-xs font-bold"
              onClick={handleConfirmProceedPayment}
            >
              {proceedingPayment ? <><Spinner size="sm" />Memproses...</> : 'Terbitkan Tagihan'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── MODAL: TANDAI SELESAI ────────────────────────────────────────── */}
      <Modal
        open={completeModalOpen}
        title="Tandai Konsultasi Selesai"
        onClose={() => setCompleteModalOpen(false)}
      >
        <div className="space-y-4">
          <p className="text-slate-700 text-xs sm:text-sm leading-relaxed">
            Apakah semua sesi bimbingan, catatan revisi, dan laporan review akhir telah tuntas disampaikan kepada klien?
            Setelah status diubah menjadi <strong className="text-emerald-700">Selesai</strong>, ruang diskusi akan ditutup dan klien dapat memberikan ulasan.
          </p>

          <div>
            <label htmlFor="complete_notes" className="block text-xs font-semibold text-navy mb-1">
              Catatan Penyelesaian (Opsional)
            </label>
            <Textarea
              id="complete_notes"
              value={completeNotes}
              onChange={(e) => setCompleteNotes(e.target.value)}
              placeholder="Contoh: Seluruh revisi kuartil Q1 telah rampung dan naskah siap untuk disubmit..."
              className="text-xs !min-h-[70px]"
            />
          </div>

          <div>
            <label htmlFor="complete_public_note" className="block text-xs font-semibold text-navy mb-1">
              {t('consultation.public_note_label')}
            </label>
            <Textarea
              id="complete_public_note"
              value={completePublicNote}
              onChange={(e) => setCompletePublicNote(e.target.value)}
              placeholder={t('consultation.public_note_placeholder')}
              className="text-xs !min-h-[60px]"
            />
          </div>

          <label className="flex items-start gap-2 text-xs text-navy cursor-pointer">
            <input
              type="checkbox"
              checked={completeIsPublic}
              onChange={(e) => setCompleteIsPublic(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-teal focus:ring-teal"
            />
            <span>
              <span className="font-semibold block">{t('consultation.is_public_label')}</span>
              <span className="text-slate-500">{t('consultation.is_public_hint')}</span>
            </span>
          </label>

          {completeErr && <p className="text-xs text-red-600 font-medium">{completeErr}</p>}

          <div className="flex gap-2 justify-end pt-2">
            <Button
              type="button"
              variant="secondary"
              className="!py-1.5 !px-4 !text-xs"
              onClick={() => setCompleteModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={completing}
              className="!py-1.5 !px-4 !text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={handleConfirmComplete}
            >
              {completing ? <><Spinner size="sm" />Memproses...</> : 'Ya, Selesaikan'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── MODAL: ASSIGN KONSULTAN (ADMIN) ─────────────────────────────── */}
      <Modal
        open={assignModalOpen}
        title={t('consultation.assign_modal_title')}
        onClose={() => setAssignModalOpen(false)}
      >
        <form onSubmit={handleAdminAssign} className="space-y-4">
          {consultation.preferred_consultant_name && (
            <div className="p-2.5 rounded-lg bg-teal-light/60 border border-teal/30 text-xs text-navy">
              <span className="font-semibold">{t('session.preferred_consultant')}:</span>{' '}
              <span className="font-bold text-teal-dark">{consultation.preferred_consultant_name}</span>
            </div>
          )}
          {loadingConsultants ? (
            <div className="flex items-center gap-2 py-3 text-xs text-slate-600">
              <Spinner size="sm" />
              <span>{t('common.loading')}</span>
            </div>
          ) : !consultantsLoadErr && consultantsList.length > 0 ? (
            <Select
              id="consultant_id_select"
              label={t('consultation.consultant_select_label')}
              value={consultantIdInput}
              onChange={(e) => setConsultantIdInput(e.target.value)}
              required
            >
              <option value="">{t('consultation.consultant_select_placeholder')}</option>
              {consultantsList.map((c) => {
                const availLabel = c.is_available
                  ? t('consultation.consultant_available')
                  : t('consultation.consultant_busy');
                const fieldPart = c.research_field ? ` — ${c.research_field}` : '';
                const prefMark =
                  consultation.preferred_consultant_id && Number(c.id) === Number(consultation.preferred_consultant_id)
                    ? ` [${t('session.client_preferred_tag')}]`
                    : '';
                return (
                  <option key={c.id} value={String(c.id)}>
                    {c.name}
                    {fieldPart} ({availLabel} · {c.active_consultations_count}{' '}
                    {t('consultation.active_short')}){prefMark}
                  </option>
                );
              })}
            </Select>
          ) : (
            <div className="space-y-2">
              {!consultantsLoadErr && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  {t('consultation.no_consultants_found')}
                </p>
              )}
              <Input
                id="consultant_id_input"
                label={t('consultation.consultant_id_label')}
                type="number"
                min="1"
                value={consultantIdInput}
                onChange={(e) => setConsultantIdInput(e.target.value)}
                placeholder={t('consultation.consultant_id_placeholder')}
                required
              />
            </div>
          )}

          {assignErr && <p className="text-xs text-red-600 font-medium">{assignErr}</p>}

          <div className="flex gap-2 justify-end pt-2">
            <Button
              type="button"
              variant="secondary"
              className="!py-1.5 !px-4 !text-xs"
              onClick={() => setAssignModalOpen(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={assigning || loadingConsultants || !consultantIdInput.trim()}
              className="!py-1.5 !px-4 !text-xs font-semibold"
            >
              {assigning ? (
                <>
                  <Spinner size="sm" />
                  Menyimpan...
                </>
              ) : (
                'Simpan Penugasan'
              )}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── MODAL: STATUS MANUAL (ADMIN) ────────────────────────────────── */}
      <Modal
        open={adminStatusModalOpen}
        title="Perbarui Status Manual (Admin)"
        onClose={() => setAdminStatusModalOpen(false)}
      >
        <form onSubmit={handleAdminStatus} className="space-y-4">
          <div>
            <label htmlFor="admin_status_select" className="block text-xs font-semibold text-navy mb-1">
              Pilih Status Baru
            </label>
            <Select
              id="admin_status_select"
              value={manualStatus}
              onChange={(e) => setManualStatus(e.target.value)}
              required
              className="text-xs"
            >
              <option value="">-- Pilih Status --</option>
              <option value="submitted">Diajukan (submitted)</option>
              <option value="in_review">Ditinjau (in_review)</option>
              <option value="awaiting_payment">Menunggu Pembayaran (awaiting_payment)</option>
              <option value="in_progress">Berjalan (in_progress)</option>
              <option value="completed">Selesai (completed)</option>
              <option value="cancelled">Dibatalkan (cancelled)</option>
            </Select>
          </div>

          <div>
            <label htmlFor="admin_notes_input" className="block text-xs font-semibold text-navy mb-1">
              Catatan Transisi
            </label>
            <Textarea
              id="admin_notes_input"
              value={manualNotes}
              onChange={(e) => setManualNotes(e.target.value)}
              placeholder="Catatan perubahan status oleh admin..."
              className="text-xs !min-h-[70px]"
            />
          </div>

          <div>
            <label htmlFor="admin_public_note_input" className="block text-xs font-semibold text-navy mb-1">
              {t('consultation.public_note_label')}
            </label>
            <Textarea
              id="admin_public_note_input"
              value={manualPublicNote}
              onChange={(e) => setManualPublicNote(e.target.value)}
              placeholder={t('consultation.public_note_placeholder')}
              className="text-xs !min-h-[60px]"
            />
          </div>

          <label className="flex items-start gap-2 text-xs text-navy cursor-pointer">
            <input
              type="checkbox"
              checked={manualIsPublic}
              onChange={(e) => setManualIsPublic(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-teal focus:ring-teal"
            />
            <span>
              <span className="font-semibold block">{t('consultation.is_public_label')}</span>
              <span className="text-slate-500">{t('consultation.is_public_hint')}</span>
            </span>
          </label>

          {manualErr && <p className="text-xs text-red-600 font-medium">{manualErr}</p>}

          <div className="flex gap-2 justify-end pt-2">
            <Button
              type="button"
              variant="secondary"
              className="!py-1.5 !px-4 !text-xs"
              onClick={() => setAdminStatusModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="gold"
              disabled={updatingManual || !manualStatus}
              className="!py-1.5 !px-4 !text-xs font-semibold"
            >
              {updatingManual ? <><Spinner size="sm" />Menyimpan...</> : 'Simpan Status'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
