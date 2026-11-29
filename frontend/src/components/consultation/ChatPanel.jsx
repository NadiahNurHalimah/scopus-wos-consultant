import { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { messages as messageApi, ApiError } from '../../lib/api';
import { Button, Textarea, Spinner } from '../ui';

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
  const [messagesList, setMessagesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [sending, setSending] = useState(false);
  const [sendErr, setSendErr] = useState('');
  const [downloadingAtt, setDownloadingAtt] = useState(null);
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  const isCancelled = consultationStatus === 'cancelled';
  const isCompleted = consultationStatus === 'completed';
  const isReadOnly = isCancelled || isCompleted || currentUser?.role === 'owner';

  // Muat pesan awal dan set up polling 15s
  useEffect(() => {
    let isMounted = true;

    messageApi
      .list(consultationId)
      .then((res) => {
        if (isMounted) {
          setMessagesList(res.data || []);
          messageApi.markRead(consultationId).catch(() => {});
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    function pollNewMessages() {
      if (document.hidden) return;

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
                  messageApi.markRead(consultationId).catch(() => {});
                  return [...prev, ...brandNew];
                }
                return prev;
              });
            }
          })
          .catch(() => {});
        return currentList;
      });
    }

    const interval = setInterval(pollNewMessages, 15000);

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
      messageApi.markRead(consultationId).catch(() => {});
    } catch {
      // ignore
    }
  }, [consultationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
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
      alert(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setDownloadingAtt(null);
    }
  }

  return (
    <div id="chat-section" className="bg-white rounded-2xl border border-gray-100 p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b border-gray-100 pb-3">
        <div>
          <h2 className="font-heading font-bold text-navy text-lg sm:text-xl flex items-center gap-2">
            <span>💬</span>
            <span>{t('messages.title')}</span>
          </h2>
          <p className="text-gray-500 text-xs mt-0.5">{t('messages.desc')}</p>
        </div>
        <button
          type="button"
          onClick={loadAllMessages}
          className="text-xs text-navy hover:text-gold font-medium transition-colors"
        >
          🔄 {t('messages.refresh')}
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
            <span className="text-3xl block mb-2">💬</span>
            <p className="text-gray-400 text-xs italic">{t('messages.no_messages')}</p>
          </div>
        ) : (
          messagesList.map((m) => {
            const isMe = m.sender_id === currentUser?.id;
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
                <div className="flex items-center gap-1.5 mb-1 text-[11px] text-gray-400">
                  <span className="font-semibold text-navy">{m.sender_name}</span>
                  <span className="bg-gray-100 px-1.5 py-0.2 rounded text-[10px] text-gray-600 font-medium">
                    {roleBadge}
                  </span>
                  <span>· {formatDate(m.created_at)}</span>
                </div>

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm shadow-xs ${
                    isMe
                      ? 'bg-navy text-white rounded-br-none'
                      : 'bg-cream text-navy rounded-bl-none border border-gray-200'
                  }`}
                >
                  {m.body && <p className="whitespace-pre-wrap break-words leading-relaxed">{m.body}</p>}

                  {m.attachment_path && (
                    <div className="mt-2 pt-2 border-t border-white/20">
                      <button
                        type="button"
                        onClick={() =>
                          downloadAttachment(m.id, m.attachment_path.split('/').pop())
                        }
                        disabled={downloadingAtt === m.id}
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold underline ${
                          isMe ? 'text-gold hover:text-white' : 'text-navy hover:text-gold'
                        }`}
                      >
                        {downloadingAtt === m.id ? (
                          <Spinner size="sm" />
                        ) : (
                          `📎 ${t('messages.download_attachment')}`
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

      {/* Input Form & Lock Notice */}
      <div className="pt-3 border-t border-gray-100">
        {isCancelled ? (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 text-center">
            <p className="text-xs sm:text-sm font-semibold text-rose-800 flex items-center justify-center gap-2">
              <span>🚫</span>
              <span>Konsultasi ini telah dibatalkan. Pengiriman pesan dan diskusi telah ditutup.</span>
            </p>
          </div>
        ) : isCompleted ? (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-center">
            <p className="text-xs sm:text-sm font-semibold text-slate-700 flex items-center justify-center gap-2">
              <span>✓</span>
              <span>Konsultasi ini telah selesai. Ruang diskusi telah dialihkan ke mode arsip (baca saja).</span>
            </p>
          </div>
        ) : currentUser?.role === 'owner' ? (
          <div className="bg-amber-50 p-2.5 rounded-lg border border-amber-200 text-center">
            <p className="text-xs text-amber-800 font-medium">👑 {t('owner.msg_readonly')}</p>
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
                  📎 {t('messages.attach_btn')}
                </label>

                {attachment && (
                  <span className="text-xs text-navy font-medium flex items-center gap-1 bg-gray-100 px-2 py-0.5 rounded">
                    <span className="truncate max-w-[150px]">{attachment.name}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAttachment(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="text-gray-400 hover:text-red-500"
                    >
                      ✕
                    </button>
                  </span>
                )}
                <span className="text-[11px] text-gray-400 hidden sm:inline">
                  (PDF, DOCX, ZIP, gambar maks 5 MB)
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[11px] text-gray-400">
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
    </div>
  );
}
