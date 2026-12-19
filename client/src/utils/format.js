const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export const formatDateTime = (value) => (value ? dateTime.format(new Date(value)) : '—');

export function timeAgo(value) {
  const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const units = [['day', 86400], ['hour', 3600], ['minute', 60]];
  for (const [unit, size] of units) {
    const n = Math.floor(seconds / size);
    if (n >= 1) return `${n} ${unit}${n > 1 ? 's' : ''} ago`;
  }
  return 'just now';
}

/** "2h 15m" between two dates; used for time to resolve. */
export function formatDuration(from, to) {
  const minutes = Math.max(0, Math.round((new Date(to) - new Date(from)) / 60000));
  const d = Math.floor(minutes / 1440);
  const h = Math.floor((minutes % 1440) / 60);
  const m = minutes % 60;
  return [d && `${d}d`, h && `${h}h`, `${m}m`].filter(Boolean).join(' ');
}

/** "3h 20m" from a number of milliseconds, or "—" when there is no value. */
export function formatMs(ms) {
  if (ms == null) return '—';
  return formatDuration(0, ms);
}

const shortDay = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' });
/** "19 Dec" from "2026-12-19" (parsed as a local date, not UTC midnight). */
export const formatDay = (isoDate) => {
  const [y, m, d] = isoDate.split('-').map(Number);
  return shortDay.format(new Date(y, m - 1, d));
};
