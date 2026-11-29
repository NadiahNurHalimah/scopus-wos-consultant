import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { settings as settingsApi, payments as paymentApi, ApiError } from '../../lib/api';
import { PaymentStatusBadge, Button } from '../ui';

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
  const [bankInfo, setBankInfo] = useState(null);
  const [copied, setCopied] = useState(false);
  const [proofFile, setProofFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [downloadingProof, setDownloadingProof] = useState(false);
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
      setProofFile(null);
      if (proofRef.current) proofRef.current.value = '';
      if (onPaymentUpdated) onPaymentUpdated();
    } catch (err) {
      setUploadErr(err instanceof ApiError ? err.message : t('common.error'));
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
      alert(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setDownloadingProof(false);
    }
  }

  const pStatus = payment?.status || 'pending';
  const isPaid = pStatus === 'paid' || payment?.is_paid;

  // ─── Tampilan KHUSUS KONSULTAN / PEMBIMBING ───────────────────────────────
  // Konsultan hanya melihat status (Lunas / Belum), tanpa rincian nominal pembayaran klien.
  if (isConsultant) {
    return (
      <div className="card !p-5 bg-white border border-gray-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 ${
              isPaid
                ? 'bg-emerald-50 text-emerald-600'
                : 'bg-amber-50 text-amber-600'
            }`}
          >
            {isPaid ? '✅' : '💳'}
          </div>
          <div>
            <h3 className="font-heading font-bold text-sm text-navy">
              Status Administrasi Pembayaran
            </h3>
            <p className="text-gray-400 text-xs">
              Dikelola secara langsung oleh tim administrasi Scientia Advantage.
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
            isPaid
              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
              : 'bg-amber-100 text-amber-800 border border-amber-300'
          }`}
        >
          {isPaid ? '✓ Pembayaran LUNAS' : '⏳ Menunggu Konfirmasi Bayar'}
        </span>
      </div>
    );
  }

  // ─── Tampilan KLIEN & ADMIN ───────────────────────────────────────────────
  const showUpload =
    currentUserRole === 'client' &&
    consultation.status !== 'cancelled' &&
    consultation.status !== 'completed' &&
    (pStatus === 'pending' || pStatus === 'rejected');

  return (
    <div className="card !p-5 sm:!p-6 bg-white border border-gray-100 shadow-sm space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-3">
        <div>
          <h2 className="font-heading font-bold text-navy text-base sm:text-lg flex items-center gap-2">
            <span>💳</span>
            <span>{t('payment.title')}</span>
          </h2>
          <p className="text-gray-500 text-xs mt-0.5">{t('payment.subtitle')}</p>
        </div>
        <PaymentStatusBadge status={pStatus} label={t(`payment.status_${pStatus}`)} />
      </div>

      {/* Rincian Tagihan */}
      {payment && (
        <div className="bg-cream rounded-xl p-4 grid sm:grid-cols-3 gap-3 text-center sm:text-left">
          <div>
            <span className="text-xs text-gray-400 font-semibold uppercase">
              {t('payment.base_amount')}
            </span>
            <p className="text-navy font-semibold text-sm mt-0.5">
              {formatCurrency(payment.base_amount)}
            </p>
          </div>
          <div>
            <span className="text-xs text-gray-400 font-semibold uppercase">
              {t('payment.unique_code')}
            </span>
            <p className="text-navy font-mono font-semibold text-sm mt-0.5">
              +{payment.unique_code}
            </p>
          </div>
          <div>
            <span className="text-xs text-gray-400 font-semibold uppercase">
              {t('payment.total_amount')}
            </span>
            <p className="text-navy font-heading font-bold text-lg text-gold mt-0.5">
              {formatCurrency(payment.amount)}
            </p>
          </div>
        </div>
      )}

      {/* Petunjuk Rekening Bank */}
      {pStatus !== 'paid' && bankInfo && (
        <div className="bg-navy/5 border border-navy/10 rounded-xl p-4 space-y-3">
          <p className="text-xs text-navy font-medium">{t('payment.instruction')}</p>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-lg p-3 border border-navy/10">
            <div>
              <span className="text-xs text-gray-400 font-bold uppercase">{bankInfo.bank_name}</span>
              <p className="font-mono font-bold text-navy text-base tracking-wider mt-0.5">
                {bankInfo.account_number}
              </p>
              <span className="text-xs text-gray-500">a.n. {bankInfo.account_holder}</span>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(bankInfo.account_number)}
              className="btn-gold !py-1.5 !px-3 !text-xs self-start sm:self-auto shrink-0"
            >
              {copied ? `✓ ${t('payment.copied')}` : t('payment.copy')}
            </button>
          </div>
        </div>
      )}

      {/* Catatan Penolakan (bila ada) */}
      {payment?.reject_note && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-700">
          <span className="font-bold">Alasan Penolakan: </span>
          {payment.reject_note}
        </div>
      )}

      {/* Tombol Unduh Bukti */}
      {payment?.proof_path && (
        <div className="flex items-center gap-3 pt-1">
          <span className="text-xs text-gray-500">Bukti Pembayaran:</span>
          <button
            type="button"
            onClick={downloadProof}
            disabled={downloadingProof}
            className="text-xs font-semibold text-navy hover:text-gold flex items-center gap-1 underline transition-colors"
          >
            📄 {downloadingProof ? 'Mengunduh...' : 'Unduh Bukti Transfer'}
          </button>
        </div>
      )}

      {/* Form Upload Bukti Transfer */}
      {showUpload && (
        <form onSubmit={submitProof} className="pt-2 border-t border-gray-100 space-y-3">
          <h3 className="font-heading font-semibold text-navy text-sm">
            {payment?.proof_path ? t('payment.reupload_proof_title') : t('payment.upload_proof_title')}
          </h3>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <input
              ref={proofRef}
              type="file"
              accept=".jpg,.jpeg,.png,.pdf"
              onChange={(e) => pickProof(e.target.files[0])}
              className="text-xs text-gray-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-navy/10 file:text-navy hover:file:bg-navy/20 cursor-pointer"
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

          <p className="text-[11px] text-gray-400">{t('payment.proof_desc')}</p>

          {uploadErr && <p className="text-xs text-red-600 font-medium">{uploadErr}</p>}
          {uploadSuccess && <p className="text-xs text-green-600 font-medium">{uploadSuccess}</p>}
        </form>
      )}
    </div>
  );
}
