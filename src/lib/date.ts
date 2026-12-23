import type { Lang } from './i18n';

const pad = (n: number) => String(n).padStart(2, '0');

export function toKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayKey(): string {
  return toKey(new Date());
}

export function addDays(key: string, days: number): string {
  const d = fromKey(key);
  d.setDate(d.getDate() + days);
  return toKey(d);
}

export function diffDays(a: string, b: string): number {
  return Math.round((fromKey(a).getTime() - fromKey(b).getTime()) / 86_400_000);
}

/** Monday of the week that contains `key` */
export function weekStart(key: string): string {
  const d = fromKey(key);
  const dow = (d.getDay() + 6) % 7;
  return addDays(key, -dow);
}

export function monthKey(key: string): string {
  return key.slice(0, 7);
}

export function daysInMonth(month: string): string[] {
  const [y, m] = month.split('-').map(Number);
  const n = new Date(y, m, 0).getDate();
  return Array.from({ length: n }, (_, i) => `${month}-${pad(i + 1)}`);
}

export function addMonths(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function slotDate(key: string, hour: number): Date {
  const d = fromKey(key);
  d.setHours(hour, 0, 0, 0);
  return d;
}

export const hh = (h: number) => `${pad(h)}:00`;
export const range = (s: number, e: number) => `${hh(s)} – ${hh(e)}`;

const loc = (lang: Lang) => (lang === 'id' ? 'id-ID' : 'en-GB');

export function fmtDate(key: string, lang: Lang, style: 'short' | 'long' | 'day' = 'short'): string {
  const d = fromKey(key);
  if (style === 'long')
    return d.toLocaleDateString(loc(lang), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  if (style === 'day') return d.toLocaleDateString(loc(lang), { day: 'numeric', month: 'short' });
  return d.toLocaleDateString(loc(lang), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

export function fmtMonth(month: string, lang: Lang): string {
  return fromKey(`${month}-01`).toLocaleDateString(loc(lang), { month: 'long', year: 'numeric' });
}

export function fmtWeekday(key: string, lang: Lang): string {
  return fromKey(key).toLocaleDateString(loc(lang), { weekday: 'short' });
}

export function fmtMonthShort(key: string, lang: Lang): string {
  return fromKey(key).toLocaleDateString(loc(lang), { month: 'short' });
}

export function fmtDateTime(iso: string, lang: Lang): string {
  const d = new Date(iso);
  return `${d.toLocaleDateString(loc(lang), { day: 'numeric', month: 'short', year: 'numeric' })}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fmtRelative(iso: string, lang: Lang): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60_000);
  const id = lang === 'id';
  if (min < 1) return id ? 'Baru saja' : 'Just now';
  if (min < 60) return id ? `${min} menit lalu` : `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return id ? `${h} jam lalu` : `${h} h ago`;
  const days = Math.round(h / 24);
  if (days === 1) return id ? 'Kemarin' : 'Yesterday';
  if (days < 7) return id ? `${days} hari lalu` : `${days} days ago`;
  return new Date(iso).toLocaleDateString(loc(lang), { day: 'numeric', month: 'short', year: 'numeric' });
}
