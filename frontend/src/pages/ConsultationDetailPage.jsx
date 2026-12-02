import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Download,
  FileText,
  Paperclip,
  RefreshCw,
  Send,
  SlidersHorizontal,
  UploadCloud,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
<<<<<<< Updated upstream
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

=======
import { useToast } from '../context/ToastContext';
import {
  consultations as consultApi,
  manuscripts as msApi,
  settings as settingsApi,
  payments as paymentApi,
  messages as messageApi,
  ApiError,
} from '../lib/api';
import {
  Spinner,
  ErrorBox,
  StatusBadge,
  PaymentStatusBadge,
  Button,
  Modal,
  Input,
  Select,
  Textarea,
} from '../components/ui';
import { ConsultationDetailSkeleton, MessagesSkeleton } from '../components/Skeletons';

const MAX_MS_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_PROOF_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_MSG_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MB

const NO_CANCEL = ['in_progress', 'revision', 'completed', 'cancelled'];

const TRANSITIONS = {
  submitted: ['awaiting_payment', 'cancelled'],
  awaiting_payment: ['in_review', 'cancelled'],
  in_review: ['in_progress', 'cancelled'],
  in_progress: ['revision', 'completed'],
  revision: ['in_progress', 'completed'],
  completed: [],
  cancelled: [],
};

function formatDate(d) {
  if (!d) return '-';
  return new Date(d).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatBytes(b) {
  if (!b) return '0 B';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(1)} MB`;
}

function formatCurrency(num) {
  if (num === null || num === undefined) return '-';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(num);
}

// ─── Status Timeline ──────────────────────────────────────────────────────────
function StatusTimeline({ currentStatus }) {
  const { t } = useTranslation();
  const mainFlow = ['submitted', 'awaiting_payment', 'in_review', 'in_progress', 'completed'];
  const isCancelled = currentStatus === 'cancelled';

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2.5 overflow-x-auto py-2">
      {mainFlow.map((s, i) => {
        const idx = mainFlow.indexOf(currentStatus);
        const isDone = !isCancelled && mainFlow.indexOf(s) <= idx;
        const isCurrent = s === currentStatus;
        return (
          <div key={s} className="flex items-center gap-2 flex-shrink-0">
            <div className="flex sm:flex-col items-center gap-2 sm:gap-1">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors duration-150 ${
                  isCurrent
                    ? 'bg-navy border-navy text-white shadow-sm'
                    : isDone
                    ? 'bg-teal border-teal text-navy'
                    : 'bg-slate-100 border-slate-200 text-slate-600'
                }`}
              >
                {isDone && !isCurrent ? <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" /> : i + 1}
              </div>
              <span
                className={`text-xs sm:text-center sm:w-20 leading-tight ${
                  isCurrent
                    ? 'text-navy font-bold'
                    : isDone
                    ? 'text-teal-dark font-semibold'
                    : 'text-slate-600'
                }`}
              >
                {t(`status.${s}`)}
              </span>
            </div>
            {i < mainFlow.length - 1 && (
              <div
                className={`hidden sm:block h-0.5 w-8 flex-shrink-0 rounded-full ${
                  isDone && !isCurrent ? 'bg-teal' : 'bg-slate-200'
                }`}
              />
            )}
          </div>
        );
      })}
      {isCancelled && (
        <div className="sm:ml-auto">
          <StatusBadge status="cancelled" label={t('status.cancelled')} />
        </div>
      )}
    </div>
  );
}

// ─── Payment Section ──────────────────────────────────────────────────────────
function PaymentSection({ consultation, onPaymentUpdated }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [bankInfo, setBankInfo] = useState(null);
  const [copied, setCopied] = useState(false);
  const [proofFile, setProofFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [downloadingProof, setDownloadingProof] = useState(false);
  const proofRef = useRef(null);

  const payment = consultation.latest_payment;

  useEffect(() => {
    settingsApi
      .payment()
      .then((res) => setBankInfo(res.data))
      .catch(() => { });
  }, []);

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
    if (f.size > MAX_PROOF_BYTES) {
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

  const pStatus = payment?.status || 'pending';
  const showUpload = pStatus === 'pending' || pStatus === 'rejected';

  return (
    <div className="card space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h2 className="font-heading font-bold text-navy text-lg">{t('payment.title')}</h2>
          <p className="text-slate-600 text-xs mt-0.5">{t('payment.subtitle')}</p>
        </div>
        <PaymentStatusBadge status={pStatus} label={t(`payment.status_${pStatus}`)} />
      </div>

      {/* Invoice Breakdown */}
      {payment && (
        <div className="bg-cream border border-cream-dark rounded-xl p-4 grid sm:grid-cols-3 gap-4 text-center sm:text-left">
          <div>
            <p className="text-slate-600 text-xs uppercase font-semibold">{t('payment.base_amount')}</p>
            <p className="text-navy font-bold text-sm mt-1">
              {formatCurrency(payment.base_amount)}
            </p>
          </div>
          <div>
            <p className="text-slate-600 text-xs uppercase font-semibold">{t('payment.unique_code')}</p>
            <p className="text-teal-dark font-bold text-sm mt-1">+{payment.unique_code}</p>
          </div>
          <div className="sm:border-l sm:border-slate-200 sm:pl-4">
            <p className="text-slate-600 text-xs uppercase font-semibold">{t('payment.total_amount')}</p>
            <p className="text-teal-dark font-heading font-extrabold text-base mt-1">
              {formatCurrency(payment.amount)}
            </p>
          </div>
        </div>
      )}

      {/* Bank Account Details */}
      {bankInfo && bankInfo.account_number && (
        <div className="border border-teal/35 bg-teal-light/40 rounded-xl p-4">
          <p className="text-navy text-xs font-semibold mb-2.5">{t('payment.instruction')}</p>
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg p-3.5">
            <div>
              <p className="text-xs font-semibold text-teal-dark">{bankInfo.bank}</p>
              <p className="text-navy font-bold font-mono text-base mt-0.5">{bankInfo.account_number}</p>
              <p className="text-xs text-slate-600 mt-0.5">{t('payment.account_name')}: {bankInfo.account_name}</p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(bankInfo.account_number)}
              className="btn-secondary !py-1.5 !px-3 !text-xs !min-h-[38px]"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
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

      {/* Rejection Alert */}
      {pStatus === 'rejected' && payment?.reject_note && (
        <div role="alert" className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-800 text-sm">
          <p className="font-semibold">{t('payment.reject_reason')}</p>
          <p className="mt-1">{payment.reject_note}</p>
        </div>
      )}

      {/* Action: View Proof if available */}
      {payment?.proof_path && (
        <div className="flex items-center justify-between bg-cream rounded-xl p-3 border border-slate-200/80">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
            <Paperclip className="w-3.5 h-3.5 text-teal-dark" aria-hidden="true" />
            <span>{t('payment.view_proof')}</span>
          </span>
          <button
            type="button"
            onClick={downloadProof}
            disabled={downloadingProof}
            className="inline-flex items-center gap-1.5 text-xs text-teal-dark font-semibold hover:text-navy transition-colors duration-150"
          >
            {downloadingProof ? (
              <Spinner size="sm" />
            ) : (
              <>
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('payment.download_proof')}</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Form Upload Bukti Transfer */}
      {showUpload && (
        <form onSubmit={submitProof} className="space-y-3 pt-3 border-t border-slate-100">
          <h3 className="text-sm font-bold text-navy">
            {pStatus === 'rejected' ? t('payment.reupload_proof_title') : t('payment.upload_proof_title')}
          </h3>
          <p className="text-xs text-slate-600">{t('payment.proof_desc')}</p>

          <input
            ref={proofRef}
            type="file"
            accept=".jpg,.jpeg,.png,.pdf"
            onChange={(e) => pickProof(e.target.files[0])}
            className="block w-full text-xs text-slate-700 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-navy file:text-white hover:file:bg-navy-mid file:transition-colors file:duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal rounded-lg"
          />

          {uploadErr && (
            <p role="alert" className="flex items-center gap-1.5 text-xs font-medium text-red-700">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{uploadErr}</span>
            </p>
          )}
          {uploadSuccess && <p className="text-xs text-emerald-800 font-semibold">{uploadSuccess}</p>}

          <Button
            type="submit"
            variant="gold"
            disabled={!proofFile || uploading}
            aria-busy={uploading}
            className="w-full sm:w-auto !py-2.5 !px-5 !text-xs"
          >
            {uploading ? (
              <>
                <Spinner size="sm" />
                <span>{t('payment.uploading')}</span>
              </>
            ) : (
              t('payment.upload_btn')
            )}
          </Button>
        </form>
      )}
    </div>
  );
}

// ─── Manuscript Upload & Version History ───────────────────────────────────────
function ManuscriptSection({ manuscripts, consultationId, onUploaded }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const toast = useToast();
  const isOwner = user?.role === 'owner';
  const fileRef = useRef(null);
  const [file, setFile] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(null);

  function pickFile(f) {
    setErr('');
    if (!f) return;
    const ext = '.' + f.name.split('.').pop().toLowerCase();
    if (!['.pdf', '.docx'].includes(ext)) {
      setErr(t('manuscript.type_error'));
      return;
    }
    if (f.size > MAX_MS_BYTES) {
      setErr(t('manuscript.size_error'));
      return;
    }
    setFile(f);
  }

  async function upload() {
    if (!file) return;
    setLoading(true);
    setErr('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const data = await consultApi.uploadManuscript(consultationId, fd);
      onUploaded(data.data);
      toast.success(t('manuscript.upload_success'));
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : t('common.error');
      setErr(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  async function download(ms) {
    setDownloading(ms.id);
    try {
      const blob = await msApi.download(ms.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = ms.original_name;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setDownloading(null);
    }
  }

  return (
    <div className="card space-y-6">
      <div>
        <h2 className="font-heading font-bold text-navy text-lg">{t('manuscript.title')}</h2>
        <p className="text-slate-600 text-xs mt-0.5">{t('manuscript.accept')}</p>
      </div>

      {/* Drop area */}
      {!isOwner ? (
        <label
          htmlFor="ms-file-input"
          className="flex flex-col items-center justify-center py-7 px-4 cursor-pointer rounded-xl bg-cream hover:bg-teal-light/40 border-2 border-dashed border-slate-300 hover:border-teal transition-all duration-150 focus-within:ring-2 focus-within:ring-teal"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            pickFile(e.dataTransfer.files[0]);
          }}
        >
          <div className="w-11 h-11 rounded-xl bg-teal-light text-teal-dark flex items-center justify-center mb-2">
            <UploadCloud className="w-6 h-6" aria-hidden="true" />
          </div>
          <span className="text-sm text-navy font-semibold">{t('manuscript.drop')}</span>
          <input
            id="ms-file-input"
            ref={fileRef}
            type="file"
            accept=".pdf,.docx"
            className="hidden"
            onChange={(e) => pickFile(e.target.files[0])}
          />
        </label>
      ) : (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-center justify-center gap-1.5">
          <Crown className="w-4 h-4 text-amber-900" aria-hidden="true" />
          <p className="text-xs text-amber-900 font-medium">{t('owner.readonly_notice')}</p>
        </div>
      )}

      {file && (
        <div className="flex items-center gap-3 bg-teal-light/60 border border-teal/40 rounded-xl px-3.5 py-2.5">
          <FileText className="w-5 h-5 text-teal-dark shrink-0" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-navy font-semibold truncate">{file.name}</p>
            <p className="text-xs text-slate-600">{formatBytes(file.size)}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setFile(null);
              if (fileRef.current) fileRef.current.value = '';
            }}
            aria-label="Hapus file terpilih"
            className="text-slate-600 hover:text-red-700 transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {err && (
        <p role="alert" className="flex items-center gap-1.5 text-xs font-medium text-red-700">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{err}</span>
        </p>
      )}

      {file && (
        <Button variant="primary" className="w-full !py-2.5" onClick={upload} disabled={loading} aria-busy={loading}>
          {loading ? (
            <>
              <Spinner size="sm" />
              <span>{t('manuscript.uploading')}</span>
            </>
          ) : (
            t('manuscript.upload_btn')
          )}
        </Button>
      )}

      {/* Version History */}
      <div className="pt-4 border-t border-slate-100">
        <h3 className="font-heading font-bold text-navy text-sm mb-3">
          {t('manuscript.versions')} ({manuscripts?.length || 0})
        </h3>

        {!manuscripts || manuscripts.length === 0 ? (
          <p className="text-slate-600 text-xs italic">{t('manuscript.no_manuscripts')}</p>
        ) : (
          <div className="space-y-2.5">
            {manuscripts.map((ms) => (
              <div
                key={ms.id}
                className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 p-3.5 rounded-xl bg-cream border border-cream-dark hover:border-teal/50 transition-colors duration-150"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-navy text-sm truncate">{ms.original_name}</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {t('manuscript.version', { v: ms.version })} · {formatBytes(ms.size_bytes)} · {formatDate(ms.created_at)}
                    {ms.uploader_name && ` · ${ms.uploader_name} (${ms.uploader_role})`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => download(ms)}
                  disabled={downloading === ms.id}
                  className="btn-secondary !py-1.5 !px-3 !text-xs !min-h-[38px] flex-shrink-0"
                >
                  {downloading === ms.id ? (
                    <Spinner size="sm" />
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('manuscript.download')}</span>
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Messages & Discussion ────────────────────────────────────────────────────
function MessagesSection({ consultationId, currentUser }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [messagesList, setMessagesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [sending, setSending] = useState(false);
  const [sendErr, setSendErr] = useState('');
  const [downloadingAtt, setDownloadingAtt] = useState(null);
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Initial load dan polling 15s dengan after_id (berhenti saat tab tidak aktif)
  useEffect(() => {
    let isMounted = true;

    // Muat semua pesan awal & tandai terbaca saat dibuka
    messageApi
      .list(consultationId)
      .then((res) => {
        if (isMounted) {
          setMessagesList(res.data || []);
          messageApi.markRead(consultationId).catch(() => { });
        }
      })
      .catch(() => { })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    // Polling bertahap dengan after_id
    function pollNewMessages() {
      if (document.hidden) return; // Berhenti polling saat tab tidak aktif

      setMessagesList((currentList) => {
        const lastId = currentList.length > 0 ? currentList[currentList.length - 1].id : 0;
        messageApi
          .list(consultationId, lastId)
          .then((res) => {
            if (isMounted && res.data && res.data.length > 0) {
              setMessagesList((prev) => {
                const existingIds = new Set(prev.map((m) => m.id));
                const brandNew = res.data.filter((m) => !existingIds.has(m.id));
                if (brandNew.length > 0) {
                  messageApi.markRead(consultationId).catch(() => { });
                  return [...prev, ...brandNew];
                }
                return prev;
              });
            }
          })
          .catch(() => { });
        return currentList;
      });
    }

    const interval = setInterval(pollNewMessages, 15000); // Polling tiap 15 detik

    const handleVisibility = () => {
      if (!document.hidden) {
        pollNewMessages();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      isMounted = false;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [consultationId]);

  const loadAllMessages = useCallback(async () => {
    try {
      const res = await messageApi.list(consultationId);
      setMessagesList(res.data || []);
      messageApi.markRead(consultationId).catch(() => { });
    } catch {
      // ignore
    }
  }, [consultationId]);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    messagesEndRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }, [messagesList]);

  function pickAttachment(f) {
    setSendErr('');
    if (!f) return;
    if (f.size > MAX_MSG_ATTACHMENT_BYTES) {
      setSendErr(t('messages.file_size_error'));
      return;
    }
    setAttachment(f);
  }

  async function handleSend(e) {
    e.preventDefault();
    if (!text.trim() && !attachment) return;

    setSending(true);
    setSendErr('');

    try {
      const fd = new FormData();
      if (text.trim()) fd.append('body', text.trim());
      if (attachment) fd.append('attachment', attachment);

      await messageApi.send(consultationId, fd);
      setText('');
      setAttachment(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      toast.success(t('messages.sent_success'));
      loadAllMessages();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common.error');
      setSendErr(msg);
      toast.error(msg);
    } finally {
      setSending(false);
    }
  }

  async function downloadAttachment(msgId, filename) {
    setDownloadingAtt(msgId);
    try {
      const blob = await messageApi.downloadAttachment(msgId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || `lampiran_pesan_${msgId}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setDownloadingAtt(null);
    }
  }

  return (
    <div className="card space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h2 className="font-heading font-bold text-navy text-lg">{t('messages.title')}</h2>
          <p className="text-slate-600 text-xs mt-0.5">{t('messages.desc')}</p>
        </div>
        <button
          type="button"
          onClick={loadAllMessages}
          className="inline-flex items-center gap-1.5 text-xs text-teal-dark hover:text-navy font-semibold transition-colors duration-150 px-2.5 py-1.5 rounded-lg hover:bg-teal-light/50"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t('messages.refresh')}</span>
        </button>
      </div>

      {/* Messages Stream */}
      <div className="max-h-80 overflow-y-auto space-y-3 pr-2">
        {loading ? (
          <MessagesSkeleton />
        ) : messagesList.length === 0 ? (
          <p className="text-slate-600 text-xs text-center py-8 italic">{t('messages.no_messages')}</p>
        ) : (
          messagesList.map((m) => {
            const isMe = m.sender_id === currentUser?.id;
            return (
              <div
                key={m.id}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-1.5 mb-1 text-[11px] text-slate-600">
                  <span className="font-semibold text-navy">{m.sender_name}</span>
                  <span className="bg-teal-light text-teal-dark px-1.5 py-0.5 rounded text-[10px] font-semibold">
                    {m.sender_role}
                  </span>
                  <span>· {formatDate(m.created_at)}</span>
                </div>

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                    isMe
                      ? 'bg-navy text-white rounded-br-none'
                      : 'bg-cream text-navy rounded-bl-none border border-slate-200'
                  }`}
                >
                  {m.body && <p className="whitespace-pre-wrap break-words leading-relaxed">{m.body}</p>}

                  {m.attachment_path && (
                    <div className={`mt-2 pt-2 border-t ${isMe ? 'border-white/20' : 'border-slate-200'}`}>
                      <button
                        type="button"
                        onClick={() => downloadAttachment(m.id, m.attachment_path.split('/').pop())}
                        disabled={downloadingAtt === m.id}
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-2 ${
                          isMe ? 'text-teal-light hover:text-white' : 'text-teal-dark hover:text-navy'
                        }`}
                      >
                        {downloadingAtt === m.id ? (
                          <Spinner size="sm" />
                        ) : (
                          <>
                            <Paperclip className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('messages.download_attachment')}</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Send Input */}
      {currentUser?.role === 'owner' ? (
        <div className="pt-3 border-t border-slate-100 text-center">
          <p className="inline-flex items-center justify-center gap-1.5 text-xs text-amber-900 bg-amber-50 p-2.5 rounded-lg border border-amber-200 font-medium w-full">
            <Crown className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('owner.msg_readonly')}</span>
          </p>
        </div>
      ) : (
        <form onSubmit={handleSend} className="space-y-2.5 pt-3 border-t border-slate-100">
          <Textarea
            id="msg-body"
            value={text}
            onChange={(e) => {
              setText(e.target.value.slice(0, 2000));
              if (sendErr) setSendErr('');
            }}
            placeholder={t('messages.placeholder')}
            error={sendErr}
            className="!min-h-[76px] text-sm"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.jpg,.jpeg,.png"
                className="hidden"
                id="msg-att-input"
                onChange={(e) => pickAttachment(e.target.files[0])}
              />
              <label
                htmlFor="msg-att-input"
                className="btn-secondary !py-1.5 !px-3 !text-xs !min-h-[36px] cursor-pointer flex items-center gap-1.5"
              >
                <Paperclip className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('messages.attach_btn')}</span>
              </label>

              {attachment && (
                <span className="text-xs text-navy font-medium flex items-center gap-1.5 bg-teal-light/70 border border-teal/30 px-2.5 py-1 rounded-lg">
                  <span className="truncate max-w-[150px]">{attachment.name}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachment(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    aria-label="Hapus lampiran"
                    className="text-slate-600 hover:text-red-700"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-[11px] text-slate-600 tabular-nums">
                {t('messages.char_count', { count: text.length })}
              </span>
              <Button
                type="submit"
                variant="primary"
                disabled={(!text.trim() && !attachment) || sending}
                aria-busy={sending}
                className="!py-1.5 !px-4 !text-xs !min-h-[38px]"
              >
                {sending ? (
                  <>
                    <Spinner size="sm" />
                    <span>{t('messages.sending')}</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('messages.send_btn')}</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

// ─── Status History Logs ──────────────────────────────────────────────────────
function StatusLogsSection({ logs }) {
  const { t } = useTranslation();

  return (
    <div className="card space-y-4">
      <h2 className="font-heading font-bold text-navy text-lg">{t('consultation.history')}</h2>

      {!logs || logs.length === 0 ? (
        <p className="text-slate-600 text-xs italic">{t('consultation.history_empty')}</p>
      ) : (
        <div className="space-y-3">
          {logs.map((log) => (
            <div
              key={log.id}
              className="flex items-start gap-3 text-xs border-l-2 border-teal pl-3.5 py-1"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-navy">{t(`status.${log.new_status}`)}</span>
                  {log.old_status && (
                    <span className="text-slate-600">
                      (dari {t(`status.${log.old_status}`)})
                    </span>
                  )}
                </div>
                <p className="text-slate-600 text-[11px] mt-0.5">
                  {log.changer_name
                    ? `${t('consultation.changed_by')} ${log.changer_name} (${log.changer_role})`
                    : t('consultation.initial_status')}
                  {' · '}
                  {formatDate(log.created_at)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Detail Page Main ─────────────────────────────────────────────────────────
>>>>>>> Stashed changes
export default function ConsultationDetailPage() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { user } = useAuth();
<<<<<<< Updated upstream
=======
  const toast = useToast();
  const lang = i18n.language?.slice(0, 2) || 'id';
>>>>>>> Stashed changes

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

<<<<<<< Updated upstream
  if (loading) return <PageSpinner />;
=======
  const canCancel =
    consultation && user?.role === 'client' && !NO_CANCEL.includes(consultation.status);

  async function doCancel() {
    setCancelling(true);
    setCancelErr('');
    try {
      await consultApi.updateStatus(id, { status: 'cancelled' });
      toast.success(t('consultation.cancelled_success'));
      setShowCancel(false);
      loadData();
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : t('common.error');
      setCancelErr(msg);
      toast.error(msg);
    } finally {
      setCancelling(false);
    }
  }

  async function doAssign(e) {
    e.preventDefault();
    if (!consultantIdInput.trim()) return;

    setAssigning(true);
    setAssignErr('');
    try {
      await consultApi.assign(id, Number(consultantIdInput.trim()));
      toast.success(t('consultation.assign_success'));
      setShowAssign(false);
      setConsultantIdInput('');
      loadData();
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : t('common.error');
      setAssignErr(msg);
      toast.error(msg);
    } finally {
      setAssigning(false);
    }
  }

  async function doUpdateStatus(e) {
    e.preventDefault();
    if (!newStatus) return;

    setUpdatingStatus(true);
    setStatusErr('');
    try {
      await consultApi.updateStatus(id, { status: newStatus, notes: statusNotes || undefined });
      toast.success(t('consultation.status_update_success'));
      setShowStatusModal(false);
      setNewStatus('');
      setStatusNotes('');
      loadData();
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : t('common.error');
      setStatusErr(msg);
      toast.error(msg);
    } finally {
      setUpdatingStatus(false);
    }
  }

  const allowedTransitions = consultation ? TRANSITIONS[consultation.status] || [] : [];

  if (loading) return <ConsultationDetailSkeleton />;
>>>>>>> Stashed changes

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
<<<<<<< Updated upstream
          className="inline-flex items-center gap-2 text-navy hover:text-gold text-sm font-semibold mb-6 transition-colors min-h-[44px]"
        >
          ← {t('consultation.back', 'Kembali ke Dashboard')}
=======
          className="inline-flex items-center gap-2 text-navy hover:text-teal-dark text-sm font-semibold mb-6 transition-colors duration-150 min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('consultation.back')}</span>
>>>>>>> Stashed changes
        </Link>

        {error && <ErrorBox message={error} onRetry={loadData} />}

        {!error && consultation && (
          <div className="space-y-6 animate-fade-in">
<<<<<<< Updated upstream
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
=======
            {/* Header & Status Card */}
            <div className="card space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h1 className="font-heading font-bold text-xl sm:text-2xl text-navy">
                    {consultation.manuscript_title}
                  </h1>
                  <p className="text-slate-600 font-mono text-sm mt-0.5">{consultation.code}</p>
>>>>>>> Stashed changes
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

<<<<<<< Updated upstream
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
=======
              {/* Action Buttons for Consultant, Admin, Client */}
              {(user?.role === 'admin' ||
                ((user?.role === 'admin' || user?.role === 'consultant') && allowedTransitions.length > 0) ||
                canCancel) && (
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                  {user?.role === 'admin' && (
                    <Button
                      variant="secondary"
                      className="!py-1.5 !px-3.5 !text-xs !min-h-[38px]"
                      onClick={() => setShowAssign(true)}
                    >
                      <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('consultation.assign_btn')}</span>
                    </Button>
                  )}

                  {(user?.role === 'admin' || user?.role === 'consultant') &&
                    allowedTransitions.length > 0 && (
                      <Button
                        variant="primary"
                        className="!py-1.5 !px-3.5 !text-xs !min-h-[38px]"
                        onClick={() => setShowStatusModal(true)}
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t('consultation.update_status_btn')}</span>
                      </Button>
                    )}

                  {canCancel && (
                    <Button
                      variant="danger"
                      className="!py-1.5 !px-3.5 !text-xs !min-h-[38px]"
                      onClick={() => setShowCancel(true)}
                    >
                      {t('consultation.cancel_btn')}
                    </Button>
                  )}
                </div>
              )}
            </div>

            {/* Consultation Details */}
            <div className="card">
              <h2 className="font-heading font-bold text-navy text-lg mb-4">
                {t('consultation.detail_title')}
              </h2>
              <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-4 text-sm">
                {[
                  {
                    label: t('consultation.service_name'),
                    value:
                      lang === 'en'
                        ? consultation.service_name_en
                        : consultation.service_name_id,
                  },
                  {
                    label: t('consultation.consultant'),
                    value: consultation.consultant_name || t('consultation.not_assigned'),
                  },
                  { label: 'Klien', value: consultation.client_name || '-' },
                  { label: 'Bidang Ilmu', value: consultation.field || '-' },
                  { label: 'Target Indeks', value: consultation.target_index || '-' },
                  { label: 'Target Kuartil', value: consultation.target_quartile || '-' },
                  { label: t('consultation.created_at'), value: formatDate(consultation.created_at) },
                ].map((item) => (
                  <div key={item.label}>
                    <dt className="text-slate-600 text-xs font-semibold uppercase tracking-wider">
                      {item.label}
                    </dt>
                    <dd className="text-navy font-semibold mt-0.5">{item.value}</dd>
                  </div>
                ))}
                {consultation.notes && (
                  <div className="sm:col-span-2">
                    <dt className="text-slate-600 text-xs font-semibold uppercase tracking-wider">
                      Catatan
                    </dt>
                    <dd className="text-navy mt-1 bg-cream border border-cream-dark rounded-xl px-3.5 py-2.5 text-sm leading-relaxed">
                      {consultation.notes}
                    </dd>
                  </div>
                )}
              </dl>
>>>>>>> Stashed changes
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
<<<<<<< Updated upstream
=======

      {/* Modal Cancel Confirmation */}
      <Modal
        open={showCancel}
        title={t('consultation.cancel_btn')}
        onClose={() => setShowCancel(false)}
      >
        <p className="text-slate-600 text-sm mb-4">{t('consultation.cancel_confirm')}</p>
        {cancelErr && <p role="alert" className="text-red-700 text-sm font-medium mb-3">{cancelErr}</p>}
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={() => setShowCancel(false)}>
            {t('common.no')}
          </Button>
          <Button variant="danger" className="flex-1" onClick={doCancel} disabled={cancelling} aria-busy={cancelling}>
            {cancelling ? <><Spinner size="sm" /><span>{t('consultation.cancelling')}</span></> : t('common.yes')}
          </Button>
        </div>
      </Modal>

      {/* Modal Assign Consultant (Admin) */}
      <Modal
        open={showAssign}
        title={t('consultation.assign_modal_title')}
        onClose={() => setShowAssign(false)}
      >
        <form onSubmit={doAssign} className="space-y-4">
          <Input
            id="consultant_id"
            label={t('consultation.consultant_id_label')}
            type="number"
            min="1"
            value={consultantIdInput}
            onChange={(e) => {
              setConsultantIdInput(e.target.value);
              if (assignErr) setAssignErr('');
            }}
            placeholder={t('consultation.consultant_id_placeholder')}
            error={assignErr}
            required
          />
          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
              onClick={() => setShowAssign(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="primary" className="flex-1" disabled={assigning} aria-busy={assigning}>
              {assigning ? <><Spinner size="sm" /><span>{t('common.loading')}</span></> : t('common.save')}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Update Status (Consultant / Admin) */}
      <Modal
        open={showStatusModal}
        title={t('consultation.status_modal_title')}
        onClose={() => setShowStatusModal(false)}
      >
        <form onSubmit={doUpdateStatus} className="space-y-4">
          <Select
            id="new_status"
            label={t('consultation.new_status_label')}
            value={newStatus}
            onChange={(e) => {
              setNewStatus(e.target.value);
              if (statusErr) setStatusErr('');
            }}
            error={statusErr}
            required
          >
            <option value="">-- {t('consultation.new_status_label')} --</option>
            {allowedTransitions.map((s) => (
              <option key={s} value={s}>
                {t(`status.${s}`)}
              </option>
            ))}
          </Select>

          <Textarea
            id="status_notes"
            label={t('consultation.status_notes_label')}
            value={statusNotes}
            onChange={(e) => setStatusNotes(e.target.value)}
            placeholder="Catatan transisi..."
          />

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
              onClick={() => setShowStatusModal(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              variant="primary"
              className="flex-1"
              disabled={!newStatus || updatingStatus}
              aria-busy={updatingStatus}
            >
              {updatingStatus ? <><Spinner size="sm" /><span>{t('common.loading')}</span></> : t('common.save')}
            </Button>
          </div>
        </form>
      </Modal>
>>>>>>> Stashed changes
    </div>
  );
}
