import { locale, t } from './i18n';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "now", "5m", "3h", "2d", then a short date. */
export function relativeTime(value?: string | number | Date | null) {
  if (!value) return '';
  const date = new Date(value);
  const diff = Date.now() - date.getTime();
  if (Number.isNaN(diff)) return '';
  if (diff < MINUTE) return t('now');
  if (diff < HOUR) return t('{0}m', Math.floor(diff / MINUTE));
  if (diff < DAY) return t('{0}h', Math.floor(diff / HOUR));
  if (diff < 7 * DAY) return t('{0}d', Math.floor(diff / DAY));
  return shortDate(date);
}

export function shortDate(value?: string | number | Date | null) {
  if (!value) return '';
  const date = new Date(value);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString(locale(), {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

export function dateTime(value?: string | number | Date | null) {
  if (!value) return '';
  return new Date(value).toLocaleString(locale(), {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function timeOnly(value?: string | number | Date | null) {
  if (!value) return '';
  return new Date(value).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' });
}

export function compactNumber(value = 0) {
  return new Intl.NumberFormat(locale(), { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

export function money(value = 0, currency = 'USD') {
  try {
    return new Intl.NumberFormat(locale(), { style: 'currency', currency, maximumFractionDigits: 0 }).format(value);
  } catch {
    return `${currency} ${Math.round(value)}`;
  }
}

export function localTimeZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

export function startOfDay(date: Date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function addDays(date: Date, days: number) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}
