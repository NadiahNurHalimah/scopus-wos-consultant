import { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  MessageSquare,
  RefreshCw,
  Paperclip,
  Ban,
  Check,
  Crown,
  X,
  Pencil,
  Trash2,
} from 'lucide-react';
import { messages as messageApi, ApiError } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { Button, Modal, Textarea, Spinner } from '../ui';

const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MB

function formatDate(d) {
  if (!d) return '-';
  const date = new Date(d);
  if (isNaN(date.getTime())) return '-';
  return date.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ChatPanel({
  consultationId,
  consultationStatus,
  currentUser,
}) {
  const { t } = useTranslation();
  const toast = useToast();
  const [messagesList, setMessagesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [sending, setSending] = useState(false);
  const [sendErr, setSendErr] = useState('');
  const [downloadingAtt, setDownloadingAtt] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editErr, setEditErr] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);
  const lastMsgIdRef = useRef(null);

  const isCancelled = consultationStatus === 'cancelled';
  const isCompleted = consultationStatus === 'completed';
  const isOwner = currentUser?.role === 'owner';
  const isReadOnly = isCancelled || isCompleted || isOwner;

  // Muat pesan awal dan set up polling 15s (sinkronisasi pesan baru, edit, dan hapus)
  useEffect(() => {
    let isMounted = true;
    lastMsgIdRef.current = null;

    function syncUnreadIfNeeded(rows) {
      if (isOwner || !Array.isArray(rows)) return;
      const hasUnreadFromOther = rows.some(
        (m) => m.sender_id !== currentUser?.id && !m.is_read
      );
      if (hasUnreadFromOther) {
        messageApi.markRead(consultationId).catch(() => {});
      }
    }

    messageApi
      .list(consultationId)
      .then((res) => {
        if (isMounted) {
          const rows = res.data || [];
          setMessagesList(rows);
          syncUnreadIfNeeded(rows);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    function pollMessages() {
      if (document.hidden) return;
      messageApi
        .list(consultationId)
        .then((res) => {
          if (isMounted && Array.isArray(res.data)) {
            setMessagesList(res.data);
            syncUnreadIfNeeded(res.data);
          }
        })
        .catch(() => {});
    }

    const interval = setInterval(pollMessages, 15000);

    const handleVisibility = () => {
      if (!document.hidden) {
        pollMessages();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      isMounted = false;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [consultationId, isOwner, currentUser?.id]);

  const loadAllMessages = useCallback(async () => {
    try {
      const res = await messageApi.list(consultationId);
      const rows = res.data || [];
      setMessagesList(rows);
      if (!isOwner && rows.some((m) => m.sender_id !== currentUser?.id && !m.is_read)) {
        messageApi.markRead(consultationId).catch(() => {});
      }
    } catch {
      // ignore
    }
  }, [consultationId, isOwner, currentUser?.id]);

  useEffect(() => {
    const newestId = messagesList.length > 0 ? messagesList[messagesList.length - 1].id : null;
    if (
      newestId !== null &&
      (lastMsgIdRef.current === null || newestId > lastMsgIdRef.current)
    ) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    lastMsgIdRef.current = newestId;
  }, [messagesList]);

  function pickAttachment(f) {
    setSendErr('');
    if (!f) return;
    if (f.size > MAX_ATTACHMENT_BYTES) {
      setSendErr(t('messages.file_size_error'));
      return;
    }
    setAttachment(f);
  }

  async function handleSend(e) {
    e.preventDefault();
    if (isReadOnly) return;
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
      loadAllMessages();
    } catch (err) {
      setSendErr(err instanceof ApiError ? err.message : t('common.error'));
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

  function startEdit(msg) {
    setEditingId(msg.id);
    setEditText(msg.body || '');
    setEditErr('');
  }

  function cancelEdit() {
    setEditingId(null);
    setEditText('');
    setEditErr('');
  }

  async function handleSaveEdit(e, msg) {
    e.preventDefault();
    const trimmed = editText.trim();
    if (!trimmed && !msg.attachment_path) {
      setEditErr(t('messages.edit_empty_error'));
      return;
    }

    setSavingEdit(true);
    setEditErr('');
    try {
      const res = await messageApi.update(msg.id, { body: trimmed });
      if (res.data) {
        setMessagesList((prev) => prev.map((item) => (item.id === msg.id ? res.data : item)));
      } else {
        await loadAllMessages();
      }
      cancelEdit();
      toast.success(t('messages.edit_success'));
    } catch (err) {
      const msgErr = err instanceof ApiError ? err.message : t('common.error');
      setEditErr(msgErr);
      toast.error(msgErr);
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await messageApi.remove(deleteTarget.id);
      setMessagesList((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      if (editingId === deleteTarget.id) {
        cancelEdit();
      }
      setDeleteTarget(null);
      toast.success(t('messages.delete_success'));
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div id="chat-section" className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
        <div>
          <h2 className="font-heading font-bold text-navy text-lg sm:text-xl flex items-center gap-2">
            <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('messages.title')}</span>
          </h2>
          <p className="text-slate-600 text-xs mt-0.5">{t('messages.desc')}</p>
        </div>
        <button
          type="button"
          onClick={loadAllMessages}
          className="inline-flex items-center gap-1.5 text-xs text-navy hover:text-teal-dark font-medium transition-colors"
        >
          <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>{t('messages.refresh')}</span>
        </button>
      </div>

      {/* Messages Stream */}
      <div className="h-80 overflow-y-auto space-y-3 pr-2 scrollbar-thin">
        {loading ? (
          <div className="h-full flex items-center justify-center">
            <Spinner size="md" />
          </div>
        ) : messagesList.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-8">
            <MessageSquare className="w-8 h-8 shrink-0 mb-2 text-slate-600" aria-hidden="true" />
            <p className="text-slate-600 text-xs italic">{t('messages.no_messages')}</p>
          </div>
        ) : (
          messagesList.map((m) => {
            const isMe = m.sender_id === currentUser?.id;
            const canEdit = !isReadOnly && isMe;
            const canDelete = !isReadOnly && (isMe || currentUser?.role === 'admin');
            const isEditing = editingId === m.id;
            const isEdited = Boolean(m.updated_at && String(m.updated_at) !== String(m.created_at));
            const roleBadge =
              m.sender_role === 'consultant'
                ? 'Pembimbing'
                : m.sender_role === 'client'
                ? 'Klien'
                : m.sender_role;

            return (
              <div
                key={m.id}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div className="flex flex-wrap items-center gap-1.5 mb-1 text-[11px] text-slate-600">
                  <span className="font-semibold text-navy">{m.sender_name}</span>
                  <span className="bg-slate-100 px-1.5 py-0.2 rounded text-[10px] text-slate-700 font-medium">
                    {roleBadge}
                  </span>
                  <span>· {formatDate(m.created_at)}</span>
                  {isEdited && (
                    <span className="italic text-slate-500">({t('messages.edited_badge')})</span>
                  )}

                  {(canEdit || canDelete) && !isEditing && (
                    <span className="inline-flex items-center gap-1 ml-1">
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => startEdit(m)}
                          aria-label={`${t('messages.edit_btn')}: ${m.sender_name}`}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-semibold text-slate-600 hover:text-navy hover:bg-slate-100 transition-colors"
                        >
                          <Pencil className="w-3 h-3" aria-hidden="true" />
                          <span>{t('messages.edit_btn')}</span>
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(m)}
                          aria-label={`${t('messages.delete_btn')}: ${m.sender_name}`}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-semibold text-red-700 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                          <span>{t('messages.delete_btn')}</span>
                        </button>
                      )}
                    </span>
                  )}
                </div>

                {isEditing ? (
                  <form
                    onSubmit={(e) => handleSaveEdit(e, m)}
                    className="w-full max-w-[92%] sm:max-w-[82%] rounded-2xl p-3 bg-cream border border-teal/50 shadow-sm space-y-2"
                  >
                    <Textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value.slice(0, 2000))}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') cancelEdit();
                      }}
                      className="!min-h-[70px] text-xs sm:text-sm bg-white"
                      autoFocus
                    />
                    {editErr && (
                      <p role="alert" className="text-xs text-red-700 font-medium">
                        {editErr}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-600">
                        {t('messages.char_count', { count: editText.length })}
                      </span>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={cancelEdit}
                          disabled={savingEdit}
                          className="!py-1 !px-3 !text-xs !min-h-[34px]"
                        >
                          {t('common.cancel')}
                        </Button>
                        <Button
                          type="submit"
                          variant="primary"
                          disabled={savingEdit || (!editText.trim() && !m.attachment_path)}
                          aria-busy={savingEdit}
                          className="!py-1 !px-3.5 !text-xs !min-h-[34px]"
                        >
                          {savingEdit ? (
                            <>
                              <Spinner size="sm" />
                              <span>{t('messages.saving_edit')}</span>
                            </>
                          ) : (
                            t('messages.save_edit')
                          )}
                        </Button>
                      </div>
                    </div>
                  </form>
                ) : (
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm shadow-xs ${
                      isMe
                        ? 'bg-navy text-white rounded-br-none'
                        : 'bg-cream text-navy rounded-bl-none border border-slate-200/80'
                    }`}
                  >
                    {m.body && <p className="whitespace-pre-wrap break-words leading-relaxed">{m.body}</p>}

                    {m.attachment_path && (
                      <div className={`mt-2 pt-2 border-t ${isMe ? 'border-white/20' : 'border-slate-200'}`}>
                        <button
                          type="button"
                          onClick={() =>
                            downloadAttachment(m.id, m.attachment_path.split('/').pop())
                          }
                          disabled={downloadingAtt === m.id}
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold underline ${
                            isMe ? 'text-teal-light hover:text-white' : 'text-navy hover:text-teal-dark'
                          }`}
                        >
                          {downloadingAtt === m.id ? (
                            <Spinner size="sm" />
                          ) : (
                            <>
                              <Paperclip className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>{t('messages.download_attachment')}</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form & Lock Notice */}
      <div className="pt-3 border-t border-slate-200/80">
        {isCancelled ? (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 text-center">
            <p className="text-xs sm:text-sm font-semibold text-rose-800 flex items-center justify-center gap-2">
              <Ban className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Konsultasi ini telah dibatalkan. Pengiriman pesan dan diskusi telah ditutup.</span>
            </p>
          </div>
        ) : isCompleted ? (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-center">
            <p className="text-xs sm:text-sm font-semibold text-slate-700 flex items-center justify-center gap-2">
              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Konsultasi ini telah selesai. Ruang diskusi telah dialihkan ke mode arsip (baca saja).</span>
            </p>
          </div>
        ) : currentUser?.role === 'owner' ? (
          <div className="bg-amber-50 p-2.5 rounded-lg border border-amber-200 text-center">
            <p className="text-xs text-amber-800 font-medium flex items-center justify-center gap-1.5">
              <Crown className="w-4 h-4 shrink-0" aria-hidden="true" />
              {t('owner.msg_readonly')}</p>
          </div>
        ) : (
          <form onSubmit={handleSend} className="space-y-2">
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, 2000))}
              placeholder={t('messages.placeholder')}
              className="!min-h-[75px] text-xs sm:text-sm"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.doc,.jpg,.jpeg,.png,.zip"
                  className="hidden"
                  id="msg-att-input"
                  onChange={(e) => pickAttachment(e.target.files[0])}
                />
                <label
                  htmlFor="msg-att-input"
                  className="btn-secondary !py-1 !px-2.5 !text-xs cursor-pointer flex items-center gap-1"
                >
                  <Paperclip className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>{t('messages.attach_btn')}</span>
                </label>

                {attachment && (
                  <span className="text-xs text-navy font-medium flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded">
                    <span className="truncate max-w-[150px]">{attachment.name}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAttachment(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="text-slate-600 hover:text-red-500"
                      aria-label={t('common.remove', 'Hapus lampiran')}
                    >
                      <X className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </button>
                  </span>
                )}
                <span className="text-[11px] text-slate-600 hidden sm:inline">
                  (PDF, DOCX, ZIP, gambar maks 5 MB)
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[11px] text-slate-600">
                  {t('messages.char_count', { count: text.length })}
                </span>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={(!text.trim() && !attachment) || sending}
                  className="!py-1.5 !px-4 !text-xs font-semibold"
                >
                  {sending ? <><Spinner size="sm" />{t('messages.sending')}</> : t('messages.send_btn')}
                </Button>
              </div>
            </div>

            {sendErr && <p className="text-xs text-red-600 font-medium">{sendErr}</p>}
          </form>
        )}
      </div>

      {/* Modal Konfirmasi Hapus Pesan */}
      <Modal
        open={Boolean(deleteTarget)}
        title={t('messages.delete_confirm_title')}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 leading-relaxed">
            {t('messages.delete_confirm_desc')}
          </p>
          {deleteTarget?.body && (
            <blockquote className="p-3 rounded-xl bg-cream border border-cream-dark text-xs text-navy italic line-clamp-3">
              &ldquo;{deleteTarget.body}&rdquo;
            </blockquote>
          )}
          <div className="flex gap-3 pt-1">
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              variant="danger"
              className="flex-1"
              disabled={deleting}
              aria-busy={deleting}
              onClick={handleConfirmDelete}
            >
              {deleting ? (
                <>
                  <Spinner size="sm" />
                  <span>{t('messages.deleting')}</span>
                </>
              ) : (
                t('messages.delete_btn')
              )}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
