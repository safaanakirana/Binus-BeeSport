/**
 * BeeSport local data store.
 * Everything lives in the browser (localStorage), so the app runs with no server.
 * Each exported action maps to a function from the class diagram (in brackets).
 */
import { useRef, useSyncExternalStore } from 'react';
import type {
  Activity, Booking, BookingStatus, Closure, DB, DayHours, Notification, Role, Rules, SlotState, Tone, User, NotifKind,
} from './types';
import { addDays, fromKey, hh, slotDate, toKey, todayKey } from './date';
import { seed } from './seed';

const KEY = 'beesport:db';
export const DB_VERSION = 3;

/* ------------------------------------------------------------------ */
/* persistence                                                         */
/* ------------------------------------------------------------------ */

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DB;
      if (parsed.version === DB_VERSION) return parsed;
    }
  } catch {
    /* corrupted storage: start fresh */
  }
  return seed();
}

let state: DB = perbaruiKetersediaan(load());
const listeners = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: keep working in memory */
  }
}
persist();

function set(next: DB) {
  state = next;
  persist();
  listeners.forEach((l) => l());
}

function update(fn: (draft: DB) => void) {
  const draft: DB = structuredClone(state);
  fn(draft);
  set(draft);
}

export function getDB() {
  return state;
}

export function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Read from the store; re-renders when the selected value changes */
export function useDB<T>(selector: (db: DB) => T): T {
  // cache per (state, selector) so selectors may return new arrays without render loops
  const cache = useRef<{ s: DB; f: (db: DB) => T; v: T } | null>(null);
  return useSyncExternalStore(subscribe, () => {
    const c = cache.current;
    if (c && c.s === state && c.f === selector) return c.v;
    const v = selector(state);
    cache.current = { s: state, f: selector, v };
    return v;
  });
}

// keep tabs in sync when the app is open in two windows
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEY && e.newValue) {
      try {
        state = JSON.parse(e.newValue);
        listeners.forEach((l) => l());
      } catch {
        /* ignore */
      }
    }
  });
}

export function resetDemo() {
  set(perbaruiKetersediaan(seed()));
}

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

const nextId = (db: DB, prefix: string) => `${prefix}-${++db.seq}`;

export function bookingCode(date: string, n: number) {
  return `BS-${date.slice(2, 4)}${date.slice(5, 7)}${date.slice(8, 10)}-${String(n).padStart(4, '0')}`;
}

export function isActive(b: Booking) {
  return b.status !== 'cancelled';
}

export function hoursFor(db: DB, date: string): DayHours {
  return db.hours[fromKey(date).getDay()];
}

export function userById(db: DB, id: string): User | undefined {
  return db.users.find((u) => u.id === id);
}

export function currentUser(db: DB): User | null {
  return db.sessionUserId ? db.users.find((u) => u.id === db.sessionUserId) ?? null : null;
}

function notify(
  db: DB,
  userId: string,
  kind: NotifKind,
  tone: Tone,
  title: { en: string; id: string },
  body: { en: string; id: string },
  link?: string,
) {
  const n: Notification = {
    id: nextId(db, 'n'),
    userId,
    kind,
    tone,
    title,
    body,
    link,
    createdAt: new Date().toISOString(),
    read: false,
  };
  db.notifications.unshift(n);
}

const ACT = {
  en: { badminton: 'Badminton', basketball: 'Basketball', gym: 'Gym' },
  id: { badminton: 'Bulu tangkis', basketball: 'Basket', gym: 'Gym' },
};

function dateText(date: string) {
  const d = fromKey(date);
  return {
    en: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }),
    id: d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' }),
  };
}

/* ------------------------------------------------------------------ */
/* perbaruiKetersediaan: finish past bookings, expire unvalidated ones */
/* ------------------------------------------------------------------ */

export function perbaruiKetersediaan(db: DB): DB {
  const now = Date.now();
  let changed = false;
  const bookings = db.bookings.map((b) => {
    const ended = slotDate(b.date, b.end).getTime() <= now;
    if (ended && b.status === 'confirmed') {
      changed = true;
      return { ...b, status: 'completed' as BookingStatus };
    }
    if (slotDate(b.date, b.start).getTime() <= now && b.status === 'pending') {
      changed = true;
      return { ...b, status: 'cancelled' as BookingStatus, cancelReason: 'Not validated in time', cancelledBy: 'admin' as Role };
    }
    return b;
  });
  return changed ? { ...db, bookings } : db;
}

/** run every minute so statuses move on while the app is open */
if (typeof window !== 'undefined') {
  window.setInterval(() => {
    const next = perbaruiKetersediaan(state);
    if (next !== state) set(next);
  }, 60_000);
}

/* ------------------------------------------------------------------ */
/* loginUser / validasiStatusUser / logout                             */
/* ------------------------------------------------------------------ */

export type LoginResult = { ok: true; user: User } | { ok: false; error: 'login.errWrong' | 'login.errSuspended' | 'login.errInactive' };

export function loginUser(email: string, password: string): LoginResult {
  const user = state.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!user || user.password !== password) return { ok: false, error: 'login.errWrong' };
  const status = validasiStatusUser(user);
  if (status) return { ok: false, error: status };
  update((db) => {
    db.sessionUserId = user.id;
    const u = db.users.find((x) => x.id === user.id)!;
    u.lastLogin = new Date().toISOString();
  });
  return { ok: true, user };
}

export function validasiStatusUser(user: User) {
  if (user.status === 'suspended') return 'login.errSuspended' as const;
  if (user.status === 'inactive') return 'login.errInactive' as const;
  return null;
}

export function logout() {
  update((db) => {
    db.sessionUserId = null;
  });
}

/* ------------------------------------------------------------------ */
/* checkKetersediaanFasilitas / displayJadwalHarian                    */
/* ------------------------------------------------------------------ */

export function closureAt(db: DB, date: string, hour: number): Closure | undefined {
  return db.closures.find((c) => c.date === date && hour >= c.start && hour < c.end);
}

export function bookingAt(db: DB, date: string, hour: number): Booking | undefined {
  return db.bookings.find((b) => b.date === date && isActive(b) && hour >= b.start && hour < b.end);
}

export function cekJamOperasional(db: DB, date: string, hour: number) {
  const h = hoursFor(db, date);
  return db.facility.isOpen && !h.closed && hour >= h.open && hour < h.close;
}

export function cekKetersediaanFasilitas(db: DB, date: string, hour: number, userId?: string): SlotState {
  if (!cekJamOperasional(db, date, hour) || closureAt(db, date, hour)) return 'closed';
  const b = bookingAt(db, date, hour);
  if (b) return userId && b.userId === userId ? 'mine' : 'booked';
  if (slotDate(date, hour).getTime() <= Date.now()) return 'past';
  return 'available';
}

export function freeSlotsLeft(db: DB, date: string) {
  let n = 0;
  for (let h = 0; h < 24; h++) if (cekKetersediaanFasilitas(db, date, h) === 'available') n++;
  return n;
}

export function displayJadwalHarian(db: DB, date: string) {
  return db.bookings
    .filter((b) => b.date === date)
    .sort((a, b) => a.start - b.start || a.createdAt.localeCompare(b.createdAt));
}

/* ------------------------------------------------------------------ */
/* validasiPemesanan / buatPemesanan                                   */
/* ------------------------------------------------------------------ */

export interface BookingInput {
  userId: string;
  activity: Activity;
  date: string;
  hours: number[];
  participants: number;
  notes: string;
  agreed: boolean;
}

export type BookingError =
  | { key: 'err.noSlots' }
  | { key: 'err.notContiguous' }
  | { key: 'err.slotTaken'; time: string }
  | { key: 'err.window'; days: number }
  | { key: 'err.maxHours'; max: number; used: number }
  | { key: 'err.participants'; max: number }
  | { key: 'err.agree' }
  | { key: 'err.userStatus' };

export function validasiPemesanan(db: DB, input: BookingInput): BookingError[] {
  const errors: BookingError[] = [];
  const user = userById(db, input.userId);
  if (!user || user.status !== 'active') errors.push({ key: 'err.userStatus' });
  const hours = [...input.hours].sort((a, b) => a - b);
  if (hours.length === 0) {
    errors.push({ key: 'err.noSlots' });
  } else {
    if (hours.some((h, i) => i > 0 && h !== hours[i - 1] + 1)) errors.push({ key: 'err.notContiguous' });
    const taken = hours.find((h) => cekKetersediaanFasilitas(db, input.date, h) !== 'available');
    if (taken !== undefined) errors.push({ key: 'err.slotTaken', time: hh(taken) });
    const today = todayKey();
    const last = addDays(today, db.rules.windowDays);
    if (input.date < today || input.date > last) errors.push({ key: 'err.window', days: db.rules.windowDays });
    const used = db.bookings
      .filter((b) => b.userId === input.userId && b.date === input.date && isActive(b))
      .reduce((s, b) => s + (b.end - b.start), 0);
    if (used + hours.length > db.rules.maxHoursPerDay)
      errors.push({ key: 'err.maxHours', max: db.rules.maxHoursPerDay, used });
  }
  const max = db.rules.maxParticipants[input.activity];
  if (!Number.isInteger(input.participants) || input.participants < 1 || input.participants > max)
    errors.push({ key: 'err.participants', max });
  if (!input.agreed) errors.push({ key: 'err.agree' });
  return errors;
}

export function buatPemesanan(input: BookingInput): { ok: true; booking: Booking } | { ok: false; errors: BookingError[] } {
  const errors = validasiPemesanan(state, input);
  if (errors.length) return { ok: false, errors };
  const hours = [...input.hours].sort((a, b) => a - b);
  let created!: Booking;
  update((db) => {
    db.seq += 1;
    created = {
      id: bookingCode(input.date, db.seq),
      userId: input.userId,
      activity: input.activity,
      date: input.date,
      start: hours[0],
      end: hours[hours.length - 1] + 1,
      participants: input.participants,
      notes: input.notes.trim(),
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    };
    db.bookings.push(created);
    const d = dateText(created.date);
    kirimNotifikasi(
      db,
      created.userId,
      'booking',
      'success',
      { en: 'Booking confirmed', id: 'Booking dikonfirmasi' },
      {
        en: `Your ${ACT.en[created.activity]} booking on ${d.en}, ${hh(created.start)}–${hh(created.end)} is confirmed. Booking ID ${created.id}.`,
        id: `Booking ${ACT.id[created.activity]} kamu pada ${d.id}, ${hh(created.start)}–${hh(created.end)} sudah dikonfirmasi. ID booking ${created.id}.`,
      },
      `/app/bookings/${created.id}`,
    );
  });
  return { ok: true, booking: created };
}

/* ------------------------------------------------------------------ */
/* batalkanPemesanan                                                   */
/* ------------------------------------------------------------------ */

export function canCancel(db: DB, b: Booking) {
  if (b.status !== 'confirmed' && b.status !== 'pending') return false;
  const ms = slotDate(b.date, b.start).getTime() - Date.now();
  return ms >= db.rules.cancelHours * 3_600_000;
}

export function batalkanPemesanan(id: string, reason: string, by: Role) {
  update((db) => {
    const b = db.bookings.find((x) => x.id === id);
    if (!b || b.status === 'cancelled' || b.status === 'completed') return;
    b.status = 'cancelled';
    b.cancelReason = reason.trim();
    b.cancelledBy = by;
    const d = dateText(b.date);
    kirimNotifikasi(
      db,
      b.userId,
      'booking',
      'neutral',
      { en: 'Booking cancelled', id: 'Booking dibatalkan' },
      by === 'member'
        ? {
            en: `You cancelled ${b.id} (${d.en}, ${hh(b.start)}–${hh(b.end)}). The slot is open for other members again.`,
            id: `Kamu membatalkan ${b.id} (${d.id}, ${hh(b.start)}–${hh(b.end)}). Slot ini terbuka lagi untuk member lain.`,
          }
        : {
            en: `${b.id} on ${d.en} was cancelled by the facility team. Reason: ${b.cancelReason}.`,
            id: `${b.id} pada ${d.id} dibatalkan oleh tim fasilitas. Alasan: ${b.cancelReason}.`,
          },
      `/app/bookings/${b.id}`,
    );
  });
}

/* ------------------------------------------------------------------ */
/* kelolaCatatanPemesanan / kelolaCatatanPemesanan                              */
/* ------------------------------------------------------------------ */

export function kelolaDataPemesanan(id: string, status: 'confirmed' | 'completed') {
  update((db) => {
    const b = db.bookings.find((x) => x.id === id);
    if (!b) return;
    const was = b.status;
    b.status = status;
    if (status === 'confirmed' && was === 'pending') {
      const d = dateText(b.date);
      kirimNotifikasi(
        db,
        b.userId,
        'booking',
        'success',
        { en: 'Booking confirmed', id: 'Booking dikonfirmasi' },
        {
          en: `${b.id} on ${d.en}, ${hh(b.start)}–${hh(b.end)} was validated by the facility team.`,
          id: `${b.id} pada ${d.id}, ${hh(b.start)}–${hh(b.end)} sudah divalidasi tim fasilitas.`,
        },
        `/app/bookings/${b.id}`,
      );
    }
  });
}

export function kelolaCatatanPemesanan(id: string, note: string) {
  update((db) => {
    const b = db.bookings.find((x) => x.id === id);
    if (b) b.adminNote = note.trim() || undefined;
  });
}

/* ------------------------------------------------------------------ */
/* kirimNotifikasi                                                     */
/* ------------------------------------------------------------------ */

export const kirimNotifikasi = notify;

export function markRead(id: string) {
  update((db) => {
    const n = db.notifications.find((x) => x.id === id);
    if (n) n.read = true;
  });
}

export function markAllRead(userId: string) {
  update((db) => {
    db.notifications.forEach((n) => {
      if (n.userId === userId) n.read = true;
    });
  });
}

/* ------------------------------------------------------------------ */
/* kelolaDataPengguna                                                  */
/* ------------------------------------------------------------------ */

export type UserDraft = Omit<User, 'id' | 'createdAt' | 'lastLogin' | 'password'> & { id?: string };

export function emailTaken(email: string, exceptId?: string) {
  return state.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.id !== exceptId);
}

export function kelolaDataUser(draft: UserDraft) {
  update((db) => {
    if (draft.id) {
      const u = db.users.find((x) => x.id === draft.id);
      if (!u) return;
      Object.assign(u, { ...draft, email: draft.email.trim(), name: draft.name.trim() });
      if (u.role !== 'member') delete u.memberType;
    } else {
      db.users.push({
        ...draft,
        id: nextId(db, 'u'),
        name: draft.name.trim(),
        email: draft.email.trim(),
        password: 'beesport',
        memberType: draft.role === 'member' ? draft.memberType ?? 'Student' : undefined,
        createdAt: new Date().toISOString(),
      });
    }
  });
}

/* ------------------------------------------------------------------ */
/* kelolaFasilitas / kelolaJadwalOperasional                           */
/* ------------------------------------------------------------------ */

export function kelolaFasilitas(isOpen: boolean) {
  update((db) => {
    db.facility.isOpen = isOpen;
  });
}

export function kelolaJadwalOperasional(hours: DayHours[]) {
  update((db) => {
    db.hours = hours;
  });
}

export function saveRules(rules: Rules) {
  update((db) => {
    db.rules = rules;
  });
}

/** Adds a closure. Bookings inside it are cancelled and their members notified. */
export function addClosure(c: Omit<Closure, 'id' | 'createdAt'>): number {
  let affected = 0;
  update((db) => {
    db.closures.push({ ...c, id: nextId(db, 'c'), reason: c.reason.trim(), createdAt: new Date().toISOString() });
    const d = dateText(c.date);
    db.bookings.forEach((b) => {
      if (b.date === c.date && isActive(b) && b.status !== 'completed' && b.start < c.end && b.end > c.start) {
        affected++;
        b.status = 'cancelled';
        b.cancelReason = c.reason.trim();
        b.cancelledBy = 'admin';
        kirimNotifikasi(
          db,
          b.userId,
          'announcement',
          'danger',
          { en: 'Hall closed during your booking', id: 'Hall tutup saat jadwal booking kamu' },
          {
            en: `The hall is closed ${hh(c.start)}–${hh(c.end)} on ${d.en} (${c.reason.trim()}). ${b.id} was cancelled. Please pick another slot.`,
            id: `Hall tutup ${hh(c.start)}–${hh(c.end)} pada ${d.id} (${c.reason.trim()}). ${b.id} dibatalkan. Silakan pilih slot lain.`,
          },
          '/app/availability',
        );
      }
    });
  });
  return affected;
}

export function removeClosure(id: string) {
  update((db) => {
    db.closures = db.closures.filter((c) => c.id !== id);
  });
}

/* ------------------------------------------------------------------ */
/* laporanHarian / laporanBulanan / hitungPemakaianFasilitas           */
/* ------------------------------------------------------------------ */

export function openHoursOn(db: DB, date: string) {
  const h = hoursFor(db, date);
  if (h.closed) return 0;
  let n = 0;
  for (let x = h.open; x < h.close; x++) if (!closureAt(db, date, x)) n++;
  return n;
}

export interface DayStats {
  date: string;
  bookings: number;
  hours: number;
  open: number;
  cancelled: number;
  utilization: number; // 0..1
  byActivity: Record<Activity, number>;
}

export function hitungPemakaianFasilitas(db: DB, dates: string[], activity?: Activity | 'all'): DayStats[] {
  return dates.map((date) => {
    const all = db.bookings.filter((b) => b.date === date && (!activity || activity === 'all' || b.activity === activity));
    const active = all.filter(isActive);
    const hours = active.reduce((s, b) => s + (b.end - b.start), 0);
    const open = openHoursOn(db, date);
    const byActivity = { badminton: 0, basketball: 0, gym: 0 } as Record<Activity, number>;
    active.forEach((b) => (byActivity[b.activity] += 1));
    return {
      date,
      bookings: active.length,
      hours,
      open,
      cancelled: all.length - active.length,
      utilization: open ? Math.min(1, hours / open) : 0,
      byActivity,
    };
  });
}

export function peakHours(db: DB, dates: string[]) {
  const set = new Set(dates);
  const counts = new Map<number, number>();
  const openCounts = new Map<number, number>();
  dates.forEach((d) => {
    for (let h = 0; h < 24; h++) if (isOpenHourRaw(db, d, h)) openCounts.set(h, (openCounts.get(h) ?? 0) + 1);
  });
  db.bookings.forEach((b) => {
    if (!set.has(b.date) || !isActive(b)) return;
    for (let h = b.start; h < b.end; h++) counts.set(h, (counts.get(h) ?? 0) + 1);
  });
  const rows = [...openCounts.entries()].map(([h, open]) => ({ hour: h, rate: (counts.get(h) ?? 0) / open }));
  rows.sort((a, b) => b.rate - a.rate);
  return rows;
}

function isOpenHourRaw(db: DB, date: string, hour: number) {
  const h = hoursFor(db, date);
  return !h.closed && hour >= h.open && hour < h.close && !closureAt(db, date, hour);
}

export const _internal = { toKey };

/* ------------------------------------------------------------------ */
/* Remaining IPO-chart functions, named exactly as in the documents     */
/* ------------------------------------------------------------------ */

/** detailPemesanan: one booking, only if it belongs to the member (or any for staff). */
export function detailPemesanan(db: DB, id: string, userId?: string): Booking | undefined {
  return db.bookings.find((b) => b.id === id && (!userId || b.userId === userId));
}

/** riwayatPemesanan: a member's bookings, newest first. */
export function riwayatPemesanan(db: DB, userId: string): Booking[] {
  return db.bookings
    .filter((b) => b.userId === userId)
    .sort((a, b) => (a.date === b.date ? b.start - a.start : a.date < b.date ? 1 : -1));
}

/** ambilPemesananHarian: all bookings on one date (any status), by start time. */
export function ambilPemesananHarian(db: DB, date: string, activity: Activity | 'all' = 'all'): Booking[] {
  return displayJadwalHarian(db, date).filter((b) => activity === 'all' || b.activity === activity);
}

/** laporanHarian: usage figures for one day. */
export function laporanHarian(db: DB, date: string, activity: Activity | 'all' = 'all') {
  return { stats: hitungPemakaianFasilitas(db, [date], activity)[0], bookings: ambilPemesananHarian(db, date, activity) };
}

/** laporanBulanan: usage figures for a list of days in a month. */
export function laporanBulanan(db: DB, dates: string[], activity: Activity | 'all' = 'all') {
  return hitungPemakaianFasilitas(db, dates, activity);
}

/** displayBuktiPemesanan: the data printed on the booking proof, including the QR payload. */
export function displayBuktiPemesanan(b: Booking) {
  return {
    code: b.id,
    qrPayload: `BEESPORT|${b.id}|${b.date}|${b.start}-${b.end}|${b.userId}`,
    valid: b.status === 'confirmed' || b.status === 'pending',
  };
}
