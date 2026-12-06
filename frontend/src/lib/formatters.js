export function formatBatchDateRange(startDate, endDate, lang = 'id') {
  if (!startDate) return '-';
  const locale = lang === 'en' ? 'en-US' : 'id-ID';
  const fmt = new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  try {
    const start = new Date(startDate);
    const end = endDate ? new Date(endDate) : null;
    if (!end || Number.isNaN(end.getTime()) || start.toDateString() === end.toDateString()) {
      return fmt.format(start);
    }
    return `${fmt.format(start)} – ${fmt.format(end)}`;
  } catch {
    return `${startDate}${endDate ? ` – ${endDate}` : ''}`;
  }
}

export function formatIdr(amount) {
  return new Intl.NumberFormat('id-ID').format(Number(amount) || 0);
}

