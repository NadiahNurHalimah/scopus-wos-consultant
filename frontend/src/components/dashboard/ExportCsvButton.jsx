import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FileSpreadsheet } from 'lucide-react';
import { admin as adminApi, ApiError } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { Button, Input, Modal, Spinner } from '../ui';

export default function ExportCsvButton({ type = 'consultations' }) {
  const { t } = useTranslation();
  const toast = useToast();

  const [open, setOpen] = useState(false);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [exporting, setExporting] = useState(false);

  async function handleExport(e) {
    e.preventDefault();
    if (fromDate && toDate && fromDate > toDate) {
      toast.error(t('docs.export_range_invalid'));
      return;
    }

    setExporting(true);
    try {
      const blob = await adminApi.reports.exportCsv({
        type,
        from: fromDate || undefined,
        to: toDate || undefined,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `laporan_${type}_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(t('docs.export_done'));
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        className="!py-2 !px-3.5 !text-xs !min-h-[38px]"
        onClick={() => setOpen(true)}
      >
        <FileSpreadsheet className="w-3.5 h-3.5 text-teal-dark" aria-hidden="true" />
        <span>{t('docs.export_csv')}</span>
      </Button>

      <Modal
        open={open}
        title={`${t('docs.export_title')} — ${t(`docs.export_type_${type}`)}`}
        onClose={() => setOpen(false)}
      >
        <form onSubmit={handleExport} className="space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">{t('docs.export_desc')}</p>

          <div className="grid sm:grid-cols-2 gap-3">
            <Input
              id={`csv_from_${type}`}
              type="date"
              label={t('docs.export_from')}
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
            <Input
              id={`csv_to_${type}`}
              type="date"
              label={t('docs.export_to')}
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
              onClick={() => setOpen(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="primary" className="flex-1" disabled={exporting}>
              {exporting ? (
                <>
                  <Spinner size="sm" />
                  <span>{t('docs.exporting')}</span>
                </>
              ) : (
                <>
                  <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
                  <span>{t('docs.export_download')}</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

