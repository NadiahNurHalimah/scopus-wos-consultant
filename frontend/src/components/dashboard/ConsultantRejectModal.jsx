import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Textarea, Button } from '../ui';

export default function ConsultantRejectModal({
  open,
  consultation,
  onClose,
  onConfirm,
  loading = false,
}) {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    if (!reason.trim()) {
      setError(t('consultant.reject_reason_label') + ' wajib diisi.');
      return;
    }
    setError('');
    onConfirm(consultation, reason.trim());
  }

  function handleModalClose() {
    if (!loading) {
      setReason('');
      setError('');
      onClose();
    }
  }

  if (!consultation) return null;

  return (
    <Modal
      open={open}
      title={t('consultant.reject_modal_title')}
      onClose={handleModalClose}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <p className="text-sm text-slate-600 mb-1">
            {t('consultant.reject_modal_desc')}
          </p>
          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/80 text-xs text-slate-700 font-medium">
            <p className="font-bold text-navy">{consultation.code}</p>
            <p className="truncate">{consultation.manuscript_title}</p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {t('consultant.reject_reason_label')} <span className="text-red-500">*</span>
          </label>
          <Textarea
            rows={3}
            placeholder={t('consultant.reject_reason_placeholder')}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (error) setError('');
            }}
            className="text-xs"
          />
          {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/80">
          <Button
            type="button"
            variant="secondary"
            onClick={handleModalClose}
            disabled={loading}
          >
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            className="!bg-rose-600 hover:!bg-rose-700 !text-white"
            disabled={loading}
          >
            {loading ? t('common.loading') : t('consultant.reject_confirm_btn')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
