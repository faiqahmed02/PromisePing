import { getCalendars } from 'expo-localization';
import { t } from '@/locales';
export function dateLabel(iso: string, relative = true) {
  const date = new Date(iso);
  const now = new Date();
  if (relative && date.toDateString() === now.toDateString()) return t.today;
  now.setDate(now.getDate() + 1);
  if (relative && date.toDateString() === now.toDateString()) return t.tomorrow;
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  }).format(date);
}
export function hour12Preference(format: 'device' | 'twelve' | 'twentyFour') {
  if (format !== 'device') return format === 'twelve';
  const uses24 = getCalendars()[0]?.uses24hourClock;
  return uses24 == null ? undefined : !uses24;
}
export function dateTimeLabel(iso: string, format: 'device' | 'twelve' | 'twentyFour' = 'device') {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
    hour12: hour12Preference(format),
  }).format(new Date(iso));
}
export function inDays(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(17, 0, 0, 0);
  return d.toISOString();
}
