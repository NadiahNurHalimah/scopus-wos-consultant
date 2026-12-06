import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Star, User } from 'lucide-react';
import { consultations as consultApi, ApiError } from '../../lib/api';
import { Button, Textarea, Spinner } from '../ui';

function formatDate(d) {
  if (!d) return '-';
  const date = new Date(d);
  if (isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function RatingReviewPanel({
  consultation,
  currentUserRole,
  onRatingSubmitted,
}) {
  const { t } = useTranslation();
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isCompleted = consultation?.status === 'completed';
  const existingRating = consultation?.rating || null;
  const isClient = currentUserRole === 'client';

  // Panel ini hanya relevan jika konsultasi sudah berstatus completed ATAU sudah pernah ada rating
  if (!isCompleted && !existingRating) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (rating < 1 || rating > 5) {
      setError('Pilih nilai rating 1 sampai 5 bintang');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await consultApi.submitRating(consultation.id, {
        rating,
        comment: comment.trim() || undefined,
      });
      if (onRatingSubmitted) onRatingSubmitted();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.error'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div id="rating-section" className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm space-y-4 animate-fade-in">
      <div className="flex items-center gap-3 border-b border-slate-200/80 pb-3">
        <div className="w-10 h-10 rounded-xl bg-teal-light text-teal-dark flex items-center justify-center shrink-0">
          <Star className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-heading font-bold text-navy text-lg sm:text-xl">
            {t('rating.title')}
          </h2>
          <p className="text-slate-600 text-xs mt-0.5">{t('rating.subtitle')}</p>
        </div>
      </div>

      {/* Jika sudah ada ulasan */}
      {existingRating ? (
        <div className="bg-amber-50/50 border border-amber-200/70 rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`w-5 h-5 ${
                    star <= existingRating.rating
                      ? 'text-amber-500 fill-current'
                      : 'text-slate-300'
                  }`}
                  aria-hidden="true"
                />
              ))}
              <span className="font-bold text-navy text-sm ml-2">
                {existingRating.rating} / 5
              </span>
            </div>
            <span className="text-xs text-slate-600">
              {formatDate(existingRating.created_at)}
            </span>
          </div>

          {existingRating.comment ? (
            <p className="text-slate-700 text-sm italic bg-white/80 p-3.5 rounded-xl border border-amber-100 leading-relaxed">
              &ldquo;{existingRating.comment}&rdquo;
            </p>
          ) : (
            <p className="text-slate-600 text-xs italic">
              Klien tidak menyertakan komentar teks tambahan.
            </p>
          )}

          <div className="flex items-center gap-1.5 pt-1 text-xs text-slate-600">
            <User className="w-3.5 h-3.5 text-teal-dark shrink-0" aria-hidden="true" />
            <span>Ulasan dari:</span>
            <span className="font-semibold text-navy">{consultation.client_name || 'Klien'}</span>
          </div>
        </div>
      ) : isClient ? (
        /* Form untuk Klien memberikan ulasan */
        <form onSubmit={handleSubmit} className="bg-cream/60 border border-teal/30 rounded-2xl p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-navy mb-2">
              {t('rating.rating_label')} <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => {
                const isLit = (hoverRating || rating) >= star;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal rounded transition-transform hover:scale-110"
                    aria-label={`${star} bintang`}
                  >
                    <Star
                      className={`w-7 h-7 ${
                        isLit ? 'text-amber-500 fill-current' : 'text-slate-300'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
              <span className="text-sm font-bold text-navy ml-2">
                {hoverRating || rating} / 5 Bintang
              </span>
            </div>
          </div>

          <div>
            <label htmlFor="rating_comment" className="block text-xs font-semibold text-navy mb-1">
              {t('rating.comment_label')}
            </label>
            <Textarea
              id="rating_comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t('rating.comment_placeholder')}
              className="text-xs !min-h-[80px]"
            />
          </div>

          {error && <p className="text-xs text-red-600 font-medium">{error}</p>}

          <Button
            type="submit"
            variant="gold"
            disabled={submitting}
            className="!py-2 !px-5 text-xs font-bold shadow-sm"
          >
            {submitting ? <><Spinner size="sm" />{t('common.saving')}</> : t('rating.submit_btn')}
          </Button>
        </form>
      ) : (
        /* Pembimbing / Admin melihat jika belum ada rating */
        <div className="bg-slate-50 rounded-xl p-4 text-center border border-slate-200/80">
          <p className="text-slate-600 text-xs">
            Klien belum memberikan ulasan dan rating untuk konsultasi ini.
          </p>
        </div>
      )}
    </div>
  );
}
