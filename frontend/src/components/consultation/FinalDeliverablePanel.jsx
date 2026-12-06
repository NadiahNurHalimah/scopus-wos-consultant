import { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Download, Package, Upload, X } from 'lucide-react';
import { consultations as consultApi, manuscripts as msApi, ApiError } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { Button, Textarea, Spinner } from '../ui';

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

export default function FinalDeliverablePanel({
  manuscripts = [],
  consultationId,
  consultationStatus,
  currentUserRole,
  onUploaded,
}) {
  const { t } = useTranslation();
  const toast = useToast();
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [notes, setNotes] = useState('');
  const [uploading, setUploading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const [showUploadForm, setShowUploadForm] = useState(false);

  const isCompleted = consultationStatus === 'completed';
  const isConsultantOrAdmin = currentUserRole === 'consultant' || currentUserRole === 'admin';
  const canUpload = isConsultantOrAdmin && (isCompleted || consultationStatus === 'in_progress');

  // Cari naskah / deliverable akhir
  const finalDeliverable = manuscripts.find((m) => m.file_type === 'final_deliverable') || null;

  // Hanya tampil jika status selesai ATAU sudah ada deliverable ATAU pembimbing sedang bersiap mengunggah
  if (!isCompleted && !finalDeliverable && !isConsultantOrAdmin) {
    return null;
  }

  function pickFile(f) {
    setError('');
    if (!f) return;
    const ext = '.' + f.name.split('.').pop().toLowerCase();
    if (!['.pdf', '.docx'].includes(ext)) {
      setError('Hanya file PDF atau DOCX yang didukung');
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      setError('Ukuran file maksimal 10 MB');
      return;
    }
    setFile(f);
  }

  async function handleUpload(e) {
    e.preventDefault();
    if (!file) {
      setError('Silakan pilih file deliverable');
      return;
    }

    setUploading(true);
    setError('');

    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('file_type', 'final_deliverable');
      if (notes.trim()) fd.append('change_summary', notes.trim());

      const res = await consultApi.uploadManuscript(consultationId, fd);
      setFile(null);
      setNotes('');
      setShowUploadForm(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (onUploaded) onUploaded(res.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setUploading(false);
    }
  }

  async function handleDownload() {
    if (!finalDeliverable) return;
    setDownloading(true);
    try {
      const blob = await msApi.download(finalDeliverable.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = finalDeliverable.original_name;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Gagal mengunduh file');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div id="final-deliverable-section" className="bg-white rounded-2xl border-2 border-emerald-200/80 p-5 sm:p-6 shadow-sm space-y-4 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-heading font-bold text-navy text-lg sm:text-xl">
              {t('final_deliverable.title')}
            </h2>
            <p className="text-slate-600 text-xs mt-0.5">{t('final_deliverable.subtitle')}</p>
          </div>
        </div>

        {canUpload && (
          <Button
            type="button"
            variant="secondary"
            className="!py-1.5 !px-3 !text-xs"
            onClick={() => setShowUploadForm(!showUploadForm)}
          >
            {showUploadForm ? (
              <>
                <X className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Tutup Form</span>
              </>
            ) : (
              <>
                <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t('final_deliverable.upload_title')}</span>
              </>
            )}
          </Button>
        )}
      </div>

      {/* Deliverable Available Card */}
      {finalDeliverable ? (
        <div className="bg-gradient-to-r from-emerald-50 via-teal/5 to-white border border-emerald-200 rounded-2xl p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 mb-2">
                <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>Siap Diunduh</span>
              </span>
              <p className="font-heading font-bold text-navy text-base truncate">
                {finalDeliverable.original_name}
              </p>
              <p className="text-xs text-slate-600 mt-1">
                {formatBytes(finalDeliverable.size_bytes)} · Diunggah pada {formatDate(finalDeliverable.created_at)}
                {finalDeliverable.uploader_name && ` oleh ${finalDeliverable.uploader_name}`}
              </p>

              {finalDeliverable.change_summary && (
                <div className="mt-3 bg-white/80 border border-emerald-100 rounded-xl p-3 text-xs text-slate-700">
                  <span className="font-semibold text-navy">Catatan Akhir Pembimbing:</span>
                  <p className="mt-0.5 whitespace-pre-wrap">{finalDeliverable.change_summary}</p>
                </div>
              )}
            </div>

            <Button
              type="button"
              variant="gold"
              onClick={handleDownload}
              disabled={downloading}
              className="shrink-0 !py-2.5 !px-5 text-sm font-bold shadow-md hover:shadow-lg transition-shadow"
            >
              {downloading ? (
                <>
                  <Spinner size="sm" />
                  <span>Mengunduh...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t('final_deliverable.download_btn')}</span>
                </>
              )}
            </Button>
          </div>
        </div>
      ) : (
        <div className="bg-amber-50/60 border border-amber-200/80 rounded-2xl p-4 text-center">
          <p className="text-amber-900 text-xs sm:text-sm font-medium">
            {isConsultantOrAdmin
              ? 'Naskah final / deliverable belum diunggah. Silakan klik tombol "Unggah Hasil Akhir" di atas untuk mengirimkan paket laporan/naskah final kepada klien.'
              : t('final_deliverable.empty_notice')}
          </p>
        </div>
      )}

      {/* Form Upload Deliverable untuk Konsultan */}
      {showUploadForm && canUpload && (
        <form onSubmit={handleUpload} className="bg-cream/60 border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-4 pt-4 border-t border-slate-200/80">
          <h3 className="font-heading font-semibold text-navy text-sm">
            {t('final_deliverable.upload_btn')}
          </h3>

          <div>
            <label className="block text-xs font-semibold text-navy mb-1">
              Pilih Dokumen Final (PDF atau DOCX maks 10 MB) <span className="text-red-500">*</span>
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx"
              onChange={(e) => pickFile(e.target.files[0])}
              className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-navy file:text-white hover:file:bg-navy/90 cursor-pointer"
            />
          </div>

          <div>
            <label htmlFor="final_notes" className="block text-xs font-semibold text-navy mb-1">
              Catatan Akhir / Ringkasan untuk Klien
            </label>
            <Textarea
              id="final_notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Berikan ringkasan hasil bimbingan, petunjuk submit jurnal, atau checklist lanjutan..."
              className="text-xs !min-h-[70px]"
            />
          </div>

          {error && <p className="text-xs text-red-600 font-medium">{error}</p>}

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              className="!py-1.5 !px-3 text-xs"
              onClick={() => setShowUploadForm(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              variant="gold"
              disabled={uploading || !file}
              className="!py-1.5 !px-4 text-xs font-semibold"
            >
              {uploading ? <><Spinner size="sm" />Mengunggah...</> : 'Simpan & Unggah'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
