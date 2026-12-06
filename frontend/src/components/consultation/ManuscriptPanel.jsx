import { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, FileText, Info } from 'lucide-react';
import { consultations as consultApi, manuscripts as msApi, ApiError } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { Button } from '../ui';

function formatBytes(b) {
  if (!b) return '0 B';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(1)} MB`;
}

function formatDate(d) {
  if (!d) return '-';
  const date = new Date(d);
  if (isNaN(date.getTime())) return '-';
  return date.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function VersionStatusBadge({ status }) {
  const map = {
    waiting_review: {
      label: 'Menunggu Review',
      classes: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    reviewed: {
      label: 'Sudah Direview',
      classes: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    revision_needed: {
      label: 'Perlu Revisi',
      classes: 'bg-rose-50 text-rose-700 border-rose-200',
    },
    approved: {
      label: 'Disetujui',
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
  };

  const item = map[status] || map.waiting_review;

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${item.classes}`}
    >
      {item.label}
    </span>
  );
}

export default function ManuscriptPanel({
  manuscripts = [],
  consultationId,
  consultationStatus,
  currentUserRole,
  onUploaded,
}) {
  const { t } = useTranslation();
  const toast = useToast();
  const [file, setFile] = useState(null);
  const [changeSummary, setChangeSummary] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [downloadingId, setDownloadingId] = useState(null);
  const inputRef = useRef(null);

  // Aturan aksi unggah:
  // - Hanya untuk klien
  // - Hanya aktif saat status 'in_progress'
  const isClient = currentUserRole === 'client';
  const isCancelled = consultationStatus === 'cancelled';
  const isCompleted = consultationStatus === 'completed';
  const isInProgress = consultationStatus === 'in_progress';

  const canUpload = isClient && isInProgress;

  function handleFilePick(f) {
    setError('');
    setSuccess('');
    if (!f) return;

    const ext = '.' + f.name.split('.').pop().toLowerCase();
    if (!['.pdf', '.docx'].includes(ext)) {
      setError(t('manuscript.type_error'));
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      setError(t('manuscript.size_error'));
      return;
    }
    setFile(f);
  }

  async function handleUpload(e) {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setError('');
    setSuccess('');

    try {
      const fd = new FormData();
      fd.append('file', file);
      if (changeSummary.trim()) {
        fd.append('change_summary', changeSummary.trim());
      }
      fd.append('file_type', 'manuscript');

      const res = await consultApi.uploadManuscript(consultationId, fd);
      setSuccess(t('manuscript.upload_success'));
      setFile(null);
      setChangeSummary('');
      if (inputRef.current) inputRef.current.value = '';
      if (onUploaded) onUploaded(res.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setUploading(false);
    }
  }

  async function downloadManuscript(m) {
    setDownloadingId(m.id);
    try {
      const blob = await msApi.download(m.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = m.original_name;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Gagal mengunduh file naskah');
    } finally {
      setDownloadingId(null);
    }
  }

  // Filter hanya file naskah (bukan final_deliverable)
  const manuscriptVersions = manuscripts.filter(
    (m) => (m.file_type || 'manuscript') === 'manuscript'
  );

  return (
    <div id="manuscript-section" className="card !p-5 sm:!p-6 bg-white border border-slate-200/80 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
        <div>
          <h2 className="font-heading font-bold text-navy text-base sm:text-lg flex items-center gap-2">
            <FileText className="w-5 h-5 text-teal-dark shrink-0" aria-hidden="true" />
            <span>{t('manuscript.versions')}</span>
          </h2>
          <p className="text-slate-600 text-xs mt-0.5">
            Daftar versi naskah akademik yang ditinjau dan diperbaiki bersama pembimbing.
          </p>
        </div>
        <span className="text-xs font-bold text-teal-dark bg-teal-light px-2.5 py-1 rounded-full border border-teal/25">
          {manuscriptVersions.length} Versi
        </span>
      </div>

      {/* Daftar Versi Naskah */}
      {manuscriptVersions.length === 0 ? (
        <div className="text-center py-6 border border-dashed border-slate-200/80 rounded-xl">
          <p className="text-slate-600 text-xs italic">{t('manuscript.no_manuscripts')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {manuscriptVersions.map((m) => (
            <div
              key={m.id}
              className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-teal/50 transition-colors"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-heading font-extrabold text-navy text-xs sm:text-sm bg-white px-2 py-0.5 rounded border border-slate-200/80">
                    Versi {m.version}
                  </span>
                  <VersionStatusBadge status={m.status || 'waiting_review'} />
                  <span className="text-slate-600 text-xs">
                    {formatBytes(m.size_bytes)}
                  </span>
                </div>

                <p className="text-navy font-semibold text-xs sm:text-sm truncate" title={m.original_name}>
                  {m.original_name}
                </p>

                {/* Catatan Perubahan Versi (Bila Ada) */}
                {m.change_summary && (
                  <p className="text-xs text-slate-600 bg-white/90 border border-slate-200/80 rounded-lg p-2 mt-1">
                    <strong className="text-navy font-semibold">Perubahan: </strong>
                    {m.change_summary}
                  </p>
                )}

                <p className="text-slate-600 text-[11px]">
                  {t('manuscript.upload_by')} {m.uploader_name} ({m.uploader_role === 'client' ? 'Klien' : 'Pembimbing'}) · {formatDate(m.created_at)}
                </p>
              </div>

              {/* Tombol Unduh */}
              <button
                type="button"
                onClick={() => downloadManuscript(m)}
                disabled={downloadingId === m.id}
                className="btn-secondary !py-1.5 !px-3 !text-xs !min-h-[36px] self-start sm:self-auto shrink-0"
              >
                <Download className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
                <span>{downloadingId === m.id ? 'Mengunduh...' : t('manuscript.download')}</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Bagian Form Unggah Versi Baru */}
      <div className="pt-3 border-t border-slate-200/80">
        {canUpload ? (
          <form onSubmit={handleUpload} className="space-y-3">
            <h3 className="font-heading font-bold text-navy text-sm">
              + Unggah Revisi / Versi Baru Naskah
            </h3>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <input
                ref={inputRef}
                type="file"
                accept=".pdf,.docx"
                onChange={(e) => handleFilePick(e.target.files[0])}
                className="text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-navy/10 file:text-navy hover:file:bg-navy/20 cursor-pointer"
              />
              <Button
                type="submit"
                variant="primary"
                className="!py-2 !px-4 !text-xs whitespace-nowrap"
                disabled={!file || uploading}
              >
                {uploading ? t('manuscript.uploading') : t('manuscript.upload_btn')}
              </Button>
            </div>

            {/* Kolom Catatan Perubahan (Opsional) */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {t('manuscript.change_summary_label')}
              </label>
              <textarea
                rows={2}
                placeholder={t('manuscript.change_summary_placeholder')}
                value={changeSummary}
                onChange={(e) => setChangeSummary(e.target.value)}
                className="w-full text-xs rounded-xl border border-slate-200/80 p-2.5 focus:border-navy focus:ring-1 focus:ring-navy outline-none"
              />
            </div>

            <p className="text-[11px] text-slate-600">{t('manuscript.accept')}</p>

            {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
            {success && <p className="text-xs text-emerald-600 font-medium">{success}</p>}
          </form>
        ) : (
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-xs text-slate-600 flex items-center gap-2">
            <Info className="w-4 h-4 text-teal-dark shrink-0" aria-hidden="true" />
            <span>
              {isCancelled
                ? t('manuscript.disabled_cancelled')
                : isCompleted
                ? t('manuscript.disabled_completed')
                : isClient
                ? t('manuscript.disabled_not_in_progress')
                : 'Pengunggahan naskah revisi baru diperuntukkan bagi Klien saat status Berjalan.'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
