import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  FileDown,
  FileText,
} from 'lucide-react';
import { settings as settingsApi, payments as paymentApi, ApiError } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { PaymentStatusBadge, Button, Spinner } from '../ui';

function formatCurrency(num) {
  if (num === null || num === undefined) return '-';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(num);
}

export default function PaymentCard({
  consultation,
  currentUserRole,
  onPaymentUpdated,
}) {
  const { t } = useTranslation();
  const toast = useToast();
  const [bankInfo, setBankInfo] = useState(null);
  const [copied, setCopied] = useState(false);
  const [proofFile, setProofFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [downloadingProof, setDownloadingProof] = useState(false);
  const [downloadingInvoice, setDownloadingInvoice] = useState(false);
  const proofRef = useRef(null);

  const payment = consultation.latest_payment;
  const isConsultant = currentUserRole === 'consultant';

  useEffect(() => {
    if (!isConsultant) {
      settingsApi
        .payment()
        .then((res) => setBankInfo(res.data))
        .catch(() => {});
    }
  }, [isConsultant]);

  function handleCopy(text) {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success(t('payment.copied'));
    setTimeout(() => setCopied(false), 2000);
  }

  function pickProof(f) {
    setUploadErr('');
    setUploadSuccess('');
    if (!f) return;
    const ext = '.' + f.name.split('.').pop().toLowerCase();
    if (!['.jpg', '.jpeg', '.png', '.pdf'].includes(ext)) {
      setUploadErr(t('payment.proof_desc'));
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      setUploadErr(t('payment.proof_desc'));
      return;
    }
    setProofFile(f);
  }

  async function submitProof(e) {
    e.preventDefault();
    if (!proofFile) return;

    setUploading(true);
    setUploadErr('');
    setUploadSuccess('');

    try {
      const fd = new FormData();
      fd.append('file', proofFile);
      await paymentApi.uploadProof(consultation.id, fd);
      setUploadSuccess(t('payment.proof_success'));
      toast.success(t('payment.proof_success'));
      setProofFile(null);
      if (proofRef.current) proofRef.current.value = '';
      if (onPaymentUpdated) onPaymentUpdated();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common.error');
      setUploadErr(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  }

  async function downloadProof() {
    if (!payment?.id) return;
    setDownloadingProof(true);
    try {
      const blob = await paymentApi.downloadProof(payment.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bukti_transfer_${consultation.code || consultation.id}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setDownloadingProof(false);
    }
  }

  async function downloadInvoice() {
    if (!payment?.id) return;
    setDownloadingInvoice(true);
    try {
      const blob = await paymentApi.downloadInvoice(payment.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice_${consultation.code || payment.id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(t('docs.invoice_downloaded'));
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setDownloadingInvoice(false);
    }
  }

  const pStatus = payment?.status || 'pending';
  const hasProof = Boolean(payment?.proof_path);
  const displayStatus = pStatus === 'pending' && hasProof ? 'awaiting' : pStatus;
  const isPaid = pStatus === 'paid' || payment?.is_paid;

  // ─── Tampilan KHUSUS KONSULTAN / PEMBIMBING ───────────────────────────────
  // Konsultan hanya melihat status (Lunas / Belum), tanpa rincian nominal pembayaran klien.
  if (isConsultant) {
    return (
      <div className="card !p-5 bg-white border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isPaid
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            {isPaid ? (
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
            ) : (
              <CreditCard className="w-5 h-5" aria-hidden="true" />
            )}
          </div>
          <div>
            <h3 className="font-heading font-bold text-sm text-navy">
              Status Administrasi Pembayaran
            </h3>
            <p className="text-slate-600 text-xs">
              Dikelola secara langsung oleh tim administrasi Scientia Advantage.
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
            isPaid
              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
              : 'bg-amber-100 text-amber-900 border border-amber-300'
          }`}
        >
          {isPaid ? (
            <>
              <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Pembayaran LUNAS</span>
            </>
          ) : (
            <>
              <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Menunggu Konfirmasi Bayar</span>
            </>
          )}
        </span>
      </div>
    );
  }

  // ─── Tampilan KLIEN, ADMIN & OWNER ────────────────────────────────────────
  const showUpload =
    currentUserRole === 'client' &&
    consultation.status !== 'cancelled' &&
    consultation.status !== 'completed' &&
    (pStatus === 'pending' || pStatus === 'rejected');

  return (
    <div id="payment-section" className="card !p-5 sm:!p-6 bg-white border border-slate-200/80 shadow-sm space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 pb-3">
        <div>
          <h2 className="font-heading font-bold text-navy text-base sm:text-lg flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-teal-dark shrink-0" aria-hidden="true" />
            <span>{t('payment.title')}</span>
          </h2>
          <p className="text-slate-600 text-xs mt-0.5">{t('payment.subtitle')}</p>
        </div>
        <PaymentStatusBadge status={displayStatus} label={t(`payment.status_${displayStatus}`)} />
      </div>

      {/* Info: Bukti Transfer Sudah Diterima & Sedang Diverifikasi Manual oleh Admin */}
      {pStatus === 'pending' && hasProof && (
        <div
          role="status"
          className="bg-sky-50 border border-sky-200 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-sky-900"
        >
          <Clock className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5 leading-relaxed">
            <p className="font-bold text-navy">{t('payment.awaiting_verification_banner_title')}</p>
            <p className="text-sky-900/90">{t('payment.awaiting_verification_banner_desc')}</p>
          </div>
        </div>
      )}

      {/* Rincian Tagihan */}
      {payment && (
        <div className="bg-cream rounded-xl p-4 grid sm:grid-cols-3 gap-3 text-center sm:text-left border border-cream-dark">
          <div>
            <span className="text-xs text-slate-600 font-semibold uppercase">
              {t('payment.base_amount')}
            </span>
            <p className="text-navy font-semibold text-sm mt-0.5">
              {formatCurrency(payment.base_amount)}
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-600 font-semibold uppercase">
              {t('payment.unique_code')}
            </span>
            <p className="text-teal-dark font-mono font-semibold text-sm mt-0.5">
              +{payment.unique_code}
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-600 font-semibold uppercase">
              {t('payment.total_amount')}
            </span>
            <p className="font-heading font-extrabold text-lg text-teal-dark mt-0.5">
              {formatCurrency(payment.amount)}
            </p>
          </div>
        </div>
      )}

      {/* Petunjuk Rekening Bank */}
      {pStatus !== 'paid' && bankInfo && (
        <div className="bg-teal-light/40 border border-teal/25 rounded-xl p-4 space-y-3">
          <p className="text-xs text-navy font-medium">{t('payment.instruction')}</p>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-lg p-3 border border-slate-200/80">
            <div>
              <span className="text-xs text-slate-600 font-bold uppercase">
                {bankInfo.bank || bankInfo.bank_name}
              </span>
              <p className="font-mono font-bold text-navy text-base tracking-wider mt-0.5">
                {bankInfo.account_number}
              </p>
              <span className="text-xs text-slate-600">
                a.n. {bankInfo.account_name || bankInfo.account_holder}
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(bankInfo.account_number)}
              className="btn-secondary !py-1.5 !px-3 !text-xs !min-h-[38px] self-start sm:self-auto shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-teal-dark" aria-hidden="true" />
                  <span>{t('payment.copied')}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('payment.copy')}</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Catatan Penolakan (bila ada) */}
      {payment?.reject_note && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-800">
          <span className="font-bold">Alasan Penolakan: </span>
          {payment.reject_note}
        </div>
      )}

      {/* Tombol Unduh Invoice PDF & Bukti Transfer */}
      {payment?.id && (
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <Button
            type="button"
            variant="secondary"
            onClick={downloadInvoice}
            disabled={downloadingInvoice}
            className="!py-1.5 !px-3.5 !text-xs !min-h-[38px]"
          >
            {downloadingInvoice ? (
              <>
                <Spinner size="sm" />
                <span>{t('docs.downloading_invoice')}</span>
              </>
            ) : (
              <>
                <FileDown className="w-4 h-4 text-teal-dark shrink-0" aria-hidden="true" />
                <span>{t('docs.download_invoice')}</span>
              </>
            )}
          </Button>

          {payment?.proof_path && (
            <Button
              type="button"
              variant="secondary"
              onClick={downloadProof}
              disabled={downloadingProof}
              className="!py-1.5 !px-3.5 !text-xs !min-h-[38px]"
            >
              {downloadingProof ? (
                <Spinner size="sm" />
              ) : (
                <FileText className="w-4 h-4 text-teal-dark shrink-0" aria-hidden="true" />
              )}
              <span>{downloadingProof ? 'Mengunduh...' : 'Unduh Bukti Transfer'}</span>
            </Button>
          )}
        </div>
      )}

      {/* Form Upload Bukti Transfer */}
      {showUpload && (
        <form onSubmit={submitProof} className="pt-3 border-t border-slate-200/80 space-y-3">
          <h3 className="font-heading font-semibold text-navy text-sm">
            {payment?.proof_path ? t('payment.reupload_proof_title') : t('payment.upload_proof_title')}
          </h3>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <input
              ref={proofRef}
              type="file"
              accept=".jpg,.jpeg,.png,.pdf"
              onChange={(e) => pickProof(e.target.files[0])}
              className="text-xs text-slate-700 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-teal-light file:text-teal-dark hover:file:bg-teal/20 cursor-pointer"
            />
            <Button
              type="submit"
              variant="gold"
              className="!py-2 !px-4 !text-xs whitespace-nowrap"
              disabled={!proofFile || uploading}
            >
              {uploading ? t('payment.uploading') : t('payment.upload_btn')}
            </Button>
          </div>

          <p className="text-[11px] text-slate-600">{t('payment.proof_desc')}</p>

          {uploadErr && <p className="text-xs text-red-700 font-medium">{uploadErr}</p>}
          {uploadSuccess && <p className="text-xs text-emerald-700 font-medium">{uploadSuccess}</p>}
        </form>
      )}
    </div>
  );
}
