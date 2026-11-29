import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { consultations as consultApi, ApiError } from '../../lib/api';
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
  const [completing, setCompleting] = useState(false);
  const [completeErr, setCompleteErr] = useState('');

  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [consultantIdInput, setConsultantIdInput] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [assignErr, setAssignErr] = useState('');

  const [adminStatusModalOpen, setAdminStatusModalOpen] = useState(false);
  const [manualStatus, setManualStatus] = useState('');
  const [manualNotes, setManualNotes] = useState('');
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
      });
      setCompleteModalOpen(false);
      setCompleteNotes('');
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
      });
      setAdminStatusModalOpen(false);
      setManualStatus('');
      setManualNotes('');
      if (onStatusUpdated) onStatusUpdated();
    } catch (err) {
      setManualErr(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setUpdatingManual(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-100">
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
                🚫 {t('consultation.cancel_btn', 'Batalkan Pengajuan')}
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
                  ✓ Terima Bimbingan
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
                  ✕ Tolak Pengajuan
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
                  💳 Terbitkan Tagihan Pembayaran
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
                  ✕ Batalkan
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
                🚫 Batalkan Konsultasi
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
                  💳 Bayar / Unggah Bukti Transfer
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
                  🚫 Batalkan Konsultasi
                </Button>
              </>
            )}

            {role === 'consultant' && (
              <span className="text-xs text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200 font-medium">
                ⏳ Menunggu verifikasi pembayaran klien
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
                  ✍️ Tulis Review Naskah
                </Button>
                <Button
                  variant="secondary"
                  className="!py-1.5 !px-3.5 !text-xs font-semibold"
                  onClick={() => scrollToSection('final-deliverable-section')}
                >
                  📦 Unggah Hasil Akhir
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
                  ✓ Tandai Selesai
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
                  📄 Unggah Revisi Naskah
                </Button>
                <Button
                  variant="secondary"
                  className="!py-1.5 !px-3.5 !text-xs font-semibold"
                  onClick={() => scrollToSection('chat-section')}
                >
                  💬 Diskusi Chat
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
                  ⬇ Unduh Hasil Akhir
                </Button>
                <Button
                  variant="secondary"
                  className="!py-1.5 !px-3.5 !text-xs font-semibold"
                  onClick={() => scrollToSection('rating-section')}
                >
                  ⭐ Beri Ulasan & Rating
                </Button>
              </>
            )}

            {role === 'consultant' && (
              <Button
                variant="secondary"
                className="!py-1.5 !px-3.5 !text-xs font-semibold"
                onClick={() => scrollToSection('final-deliverable-section')}
              >
                📦 Kelola Hasil Akhir
              </Button>
            )}
          </>
        )}

        {/* AKSI STATUS = CANCELLED */}
        {status === 'cancelled' && (
          <span className="text-xs text-rose-700 bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-200 font-medium">
            🚫 Konsultasi telah dibatalkan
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
            👤 Tugaskan Pembimbing
          </Button>
          <Button
            variant="gold"
            className="!py-1.5 !px-3 !text-xs font-medium"
            onClick={() => setAdminStatusModalOpen(true)}
          >
            ⚡ Ubah Status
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
          <p className="text-gray-600 text-xs sm:text-sm">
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
          <p className="text-gray-700 text-xs sm:text-sm leading-relaxed">
            Dengan menerima pengajuan ini, Anda akan ditugaskan secara resmi sebagai pembimbing untuk naskah{' '}
            <strong className="text-navy font-bold">"{consultation.manuscript_title}"</strong>.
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
          <p className="text-gray-700 text-xs sm:text-sm leading-relaxed">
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
          <p className="text-gray-700 text-xs sm:text-sm leading-relaxed">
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
        title="Tugaskan Pembimbing"
        onClose={() => setAssignModalOpen(false)}
      >
        <form onSubmit={handleAdminAssign} className="space-y-4">
          <Input
            id="consultant_id_input"
            label="ID Konsultan / Pembimbing"
            type="number"
            min="1"
            value={consultantIdInput}
            onChange={(e) => setConsultantIdInput(e.target.value)}
            placeholder="Masukkan User ID Konsultan..."
            required
          />

          {assignErr && <p className="text-xs text-red-600 font-medium">{assignErr}</p>}

          <div className="flex gap-2 justify-end pt-2">
            <Button
              type="button"
              variant="secondary"
              className="!py-1.5 !px-4 !text-xs"
              onClick={() => setAssignModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={assigning}
              className="!py-1.5 !px-4 !text-xs font-semibold"
            >
              {assigning ? <><Spinner size="sm" />Menyimpan...</> : 'Simpan Penugasan'}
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
