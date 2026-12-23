/**
 * Demo data, generated relative to today so the app always looks "live".
 * Deterministic (seeded random) so every reset gives the same picture.
 */
import type { Activity, Booking, Closure, DB, Notification, User } from './types';
import { DEFAULT_FACILITY, DEFAULT_HOURS, DEFAULT_RULES } from './config';
import { addDays, fromKey, todayKey } from './date';

export const DEMO_PASSWORD = 'beesport';

function rng(seedN: number) {
  let a = seedN;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const iso = (date: string, h: number, m = 0) => {
  const d = fromKey(date);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};

export function seed(): DB {
  const r = rng(20261216);
  const today = todayKey();
  const now = new Date();
  const created = iso(addDays(today, -200), 9);

  const users: User[] = [
    { id: 'u-dhesaja', name: 'Dhesaja', email: 'dhesaja@binus.ac.id', role: 'member', memberType: 'Student', idNumber: '2702345618', status: 'active', password: DEMO_PASSWORD, createdAt: created, lastLogin: iso(today, 8, 12) },
    { id: 'u-admin', name: 'Admin Sport', email: 'admin.sport@binus.edu', role: 'admin', idNumber: 'S0871', status: 'active', password: DEMO_PASSWORD, createdAt: created, lastLogin: iso(today, 6, 50) },
    { id: 'u-manager', name: 'Hendra Gunawan', email: 'manager.sc@binus.edu', role: 'manager', idNumber: 'S0450', status: 'active', password: DEMO_PASSWORD, createdAt: created, lastLogin: iso(addDays(today, -2), 10, 4) },
    { id: 'u-rizky', name: 'Rizky Aditya', email: 'rizky.aditya@binus.ac.id', role: 'member', memberType: 'Student', idNumber: '2602318842', status: 'active', password: DEMO_PASSWORD, createdAt: created, lastLogin: iso(today, 7, 5) },
    { id: 'u-siti', name: 'Siti Nurhaliza', email: 'siti.n@binus.edu', role: 'member', memberType: 'Lecturer', idNumber: 'D4512', status: 'active', password: DEMO_PASSWORD, createdAt: created, lastLogin: iso(addDays(today, -1), 18, 30) },
    { id: 'u-budi', name: 'Budi Kurniawan', email: 'budi.k@binus.edu', role: 'member', memberType: 'Staff', idNumber: 'S1029', status: 'active', password: DEMO_PASSWORD, createdAt: created, lastLogin: iso(addDays(today, -3), 12, 0) },
    { id: 'u-ayu', name: 'Ayu Pratiwi', email: 'ayu.pratiwi@binus.ac.id', role: 'member', memberType: 'Student', idNumber: '2702190455', status: 'active', password: DEMO_PASSWORD, createdAt: created, lastLogin: iso(addDays(today, -1), 9, 20) },
    { id: 'u-kevin', name: 'Kevin Fernando', email: 'kevin.f@binus.ac.id', role: 'member', memberType: 'Student', idNumber: '2501987310', status: 'suspended', password: DEMO_PASSWORD, createdAt: created, lastLogin: iso(addDays(today, -12), 16, 45) },
    { id: 'u-maria', name: 'Maria Wijaya', email: 'maria.w@binus.edu', role: 'member', memberType: 'Staff', idNumber: 'S2210', status: 'inactive', password: DEMO_PASSWORD, createdAt: created, lastLogin: iso(addDays(today, -57), 11, 0) },
    { id: 'u-jessica', name: 'Jessica Lim', email: 'jessica.lim@binus.ac.id', role: 'member', memberType: 'Student', idNumber: '2702556120', status: 'active', password: DEMO_PASSWORD, createdAt: created, lastLogin: iso(addDays(today, -4), 15, 10) },
    { id: 'u-andi', name: 'Andi Saputra', email: 'andi.saputra@binus.ac.id', role: 'member', memberType: 'Student', idNumber: '2602771904', status: 'active', password: DEMO_PASSWORD, createdAt: created, lastLogin: iso(addDays(today, -2), 19, 0) },
    { id: 'u-nadia', name: 'Nadia Putri', email: 'nadia.putri@binus.ac.id', role: 'member', memberType: 'Student', idNumber: '2702003317', status: 'active', password: DEMO_PASSWORD, createdAt: created, lastLogin: iso(addDays(today, -1), 13, 40) },
    { id: 'u-yoga', name: 'Yoga Pratama', email: 'yoga.p@binus.edu', role: 'member', memberType: 'Lecturer', idNumber: 'D3188', status: 'active', password: DEMO_PASSWORD, createdAt: created, lastLogin: iso(addDays(today, -6), 8, 0) },
    { id: 'u-clara', name: 'Clara Tanoto', email: 'clara.t@binus.ac.id', role: 'member', memberType: 'Student', idNumber: '2502664081', status: 'active', password: DEMO_PASSWORD, createdAt: created, lastLogin: iso(addDays(today, -8), 17, 15) },
    { id: 'u-fajar', name: 'Fajar Nugroho', email: 'fajar.n@binus.edu', role: 'member', memberType: 'Staff', idNumber: 'S1764', status: 'active', password: DEMO_PASSWORD, createdAt: created, lastLogin: iso(addDays(today, -5), 7, 30) },
  ];
  const members = users.filter((u) => u.role === 'member' && u.id !== 'u-dhesaja' && u.id !== 'u-maria');

  const hours = DEFAULT_HOURS;
  const isOpen = (date: string, h: number) => {
    const d = hours[fromKey(date).getDay()];
    return !d.closed && h >= d.open && h < d.close;
  };
  /** next date on or after `date` that is open at hour h..h+len */
  const openDay = (date: string, h: number, len: number) => {
    let d = date;
    for (let i = 0; i < 7; i++) {
      let ok = true;
      for (let x = h; x < h + len; x++) if (!isOpen(d, x)) ok = false;
      if (ok) return d;
      d = addDays(d, 1);
    }
    return d;
  };

  const taken = new Set<string>();
  const occupy = (date: string, s: number, e: number) => {
    for (let h = s; h < e; h++) taken.add(`${date}@${h}`);
  };
  const free = (date: string, s: number, e: number) => {
    for (let h = s; h < e; h++) if (taken.has(`${date}@${h}`) || !isOpen(date, h)) return false;
    return true;
  };

  let seq = 0;
  const code = (date: string) => {
    seq += 1;
    return `BS-${date.slice(2, 4)}${date.slice(5, 7)}${date.slice(8, 10)}-${String(seq).padStart(4, '0')}`;
  };

  /* closures */
  const closures: Closure[] = [];
  const cl1 = openDay(addDays(today, 2), 11, 1);
  closures.push({ id: 'c-1', date: cl1, start: 11, end: 12, reason: 'Floor cleaning', createdAt: iso(addDays(today, -1), 9) });
  occupy(cl1, 11, 12);
  const cl2 = openDay(addDays(today, 4), 7, 3);
  closures.push({ id: 'c-2', date: cl2, start: 7, end: 10, reason: 'Court lights maintenance', createdAt: iso(addDays(today, -2), 14) });
  occupy(cl2, 7, 10);
  const cl3 = openDay(addDays(today, -7), 13, 2);
  closures.push({ id: 'c-3', date: cl3, start: 13, end: 15, reason: 'Floor cleaning', createdAt: iso(addDays(today, -10), 9) });
  occupy(cl3, 13, 15);

  const bookings: Booking[] = [];
  const add = (b: Omit<Booking, 'id'>) => {
    occupy(b.date, b.start, b.end);
    const booking = { ...b, id: code(b.date) };
    bookings.push(booking);
    return booking;
  };

  /* Dhesaja: two upcoming bookings and a history */
  const up1 = openDay(addDays(today, 2), 16, 2);
  const b1 = add({ userId: 'u-dhesaja', activity: 'badminton', date: up1, start: 16, end: 18, participants: 4, notes: 'Friendly match with classmates', status: 'confirmed', createdAt: now.toISOString() });
  const up2 = openDay(addDays(today, 5), 9, 1);
  add({ userId: 'u-dhesaja', activity: 'basketball', date: up2, start: 9, end: 10, participants: 10, notes: '', status: 'confirmed', createdAt: iso(addDays(today, -1), 20, 15) });

  const histActs: Activity[] = ['gym', 'badminton', 'basketball', 'badminton', 'gym', 'badminton', 'basketball', 'badminton', 'gym', 'badminton', 'basketball', 'badminton'];
  const histHours = [7, 15, 18, 10, 7, 16, 18, 10, 8, 15, 17, 16];
  let cancelledOne: Booking | null = null;
  histActs.forEach((act, i) => {
    const date = openDay(addDays(today, -4 - i * 4), histHours[i], 1);
    if (date >= today) return;
    const len = act === 'gym' ? 1 : i % 3 === 2 ? 2 : 1;
    if (!free(date, histHours[i], histHours[i] + len)) return;
    const cancelled = i === 1;
    const b = add({
      userId: 'u-dhesaja', activity: act, date, start: histHours[i], end: histHours[i] + len,
      participants: act === 'gym' ? 1 : act === 'basketball' ? 10 : i % 2 ? 4 : 2,
      notes: '', status: cancelled ? 'cancelled' : 'completed', createdAt: iso(addDays(date, -2), 19),
      cancelReason: cancelled ? 'Schedule conflict' : undefined, cancelledBy: cancelled ? 'member' : undefined,
    });
    if (cancelled) cancelledOne = b;
  });

  /* everybody else: about 60 days back, 6 days ahead */
  const pick = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)];
  const actFor = (): Activity => {
    const x = r();
    return x < 0.52 ? 'badminton' : x < 0.83 ? 'basketball' : 'gym';
  };
  const reasons = ['Schedule conflict', 'Class rescheduled', 'Not enough players', 'Feeling unwell'];
  for (let off = -62; off <= 6; off++) {
    const date = addDays(today, off);
    const p = off < 0 ? 0.62 : off === 0 ? 0.55 : Math.max(0.12, 0.5 - off * 0.06);
    for (let h = 7; h < 21; h++) {
      if (!free(date, h, h + 1) || r() > p) continue;
      const len = r() < 0.38 && free(date, h, h + 2) ? 2 : 1;
      const act = actFor();
      const cancelled = r() < 0.06;
      const pending = off >= 0 && !cancelled && r() < 0.14;
      const b: Omit<Booking, 'id'> = {
        userId: pick(off >= 0 ? members.filter((m) => m.status === 'active') : members).id,
        activity: act,
        date,
        start: h,
        end: h + len,
        participants: act === 'gym' ? 1 + Math.floor(r() * 3) : act === 'basketball' ? 6 + Math.floor(r() * 9) : 2 + Math.floor(r() * 3) * 2,
        notes: '',
        status: cancelled ? 'cancelled' : off < 0 ? 'completed' : pending ? 'pending' : 'confirmed',
        createdAt: (() => {
          const c = iso(addDays(date, -1 - Math.floor(r() * 4)), 8 + Math.floor(r() * 12), Math.floor(r() * 60));
          // never in the future: recent ones land minutes to hours ago
          return c < now.toISOString() ? c : new Date(now.getTime() - (5 + Math.floor(r() * 600)) * 60_000).toISOString();
        })(),
        cancelReason: cancelled ? pick(reasons) : undefined,
        cancelledBy: cancelled ? 'member' : undefined,
      };
      if (cancelled) {
        // a cancelled booking frees its slot again
        bookings.push({ ...b, id: code(date) });
      } else {
        add(b);
      }
      h += len - 1;
    }
  }

  /* notifications */
  const n = (x: Omit<Notification, 'id' | 'read'> & { read?: boolean }, i: number): Notification => ({ read: false, ...x, id: `n-seed-${i}` });
  const d1en = fromKey(up1).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const d1id = fromKey(up1).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
  const clen = fromKey(cl1).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const clid = fromKey(cl1).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
  const cb = cancelledOne as Booking | null;
  const notifications: Notification[] = [
    n({ userId: 'u-dhesaja', kind: 'booking', tone: 'success', title: { en: 'Booking confirmed', id: 'Booking dikonfirmasi' }, body: { en: `Your Badminton booking on ${d1en}, 16:00–18:00 is confirmed. Booking ID ${b1.id}.`, id: `Booking Bulu tangkis kamu pada ${d1id}, 16:00–18:00 sudah dikonfirmasi. ID booking ${b1.id}.` }, link: `/app/bookings/${b1.id}`, createdAt: new Date(now.getTime() - 2 * 60_000).toISOString() }, 1),
    n({ userId: 'u-dhesaja', kind: 'reminder', tone: 'warning', title: { en: 'Bring your BINUSIAN ID card', id: 'Bawa kartu BINUSIAN kamu' }, body: { en: 'Hall staff check your ID card and booking QR code at the door.', id: 'Petugas hall memeriksa kartu identitas dan QR code booking di pintu masuk.' }, createdAt: new Date(now.getTime() - 60 * 60_000).toISOString() }, 2),
    n({ userId: 'u-dhesaja', kind: 'announcement', tone: 'info', title: { en: 'Operating hours updated', id: 'Jam operasional diperbarui' }, body: { en: 'The Multifunction Hall closes at 18:00 on 24 Dec (Christmas Eve).', id: 'Multifunction Hall tutup pukul 18:00 pada 24 Des (malam Natal).' }, createdAt: iso(addDays(today, -1), 15, 20), read: true }, 3),
    n({ userId: 'u-dhesaja', kind: 'announcement', tone: 'danger', title: { en: 'Hall maintenance', id: 'Perawatan hall' }, body: { en: `The hall is closed 11:00–12:00 on ${clen} for floor cleaning.`, id: `Hall tutup 11:00–12:00 pada ${clid} untuk pembersihan lantai.` }, createdAt: iso(addDays(today, -1), 9, 5), read: true }, 4),
    ...(cb ? [n({ userId: 'u-dhesaja', kind: 'booking', tone: 'neutral', title: { en: 'Booking cancelled', id: 'Booking dibatalkan' }, body: { en: `You cancelled ${cb.id}. The slot is open for other members again.`, id: `Kamu membatalkan ${cb.id}. Slot ini terbuka lagi untuk member lain.` }, createdAt: iso(addDays(cb.date, -1), 10), read: true }, 5)] : []),
    n({ userId: 'u-admin', kind: 'booking', tone: 'warning', title: { en: 'Bookings waiting for validation', id: 'Booking menunggu validasi' }, body: { en: 'Some upcoming bookings are pending. Open Booking records to confirm them.', id: 'Ada booking mendatang yang masih pending. Buka Catatan booking untuk mengonfirmasi.' }, link: '/admin/records?status=pending', createdAt: new Date(now.getTime() - 25 * 60_000).toISOString() }, 6),
    n({ userId: 'u-admin', kind: 'announcement', tone: 'info', title: { en: 'Closure scheduled', id: 'Penutupan terjadwal' }, body: { en: 'Court lights maintenance is on the schedule. Members were notified.', id: 'Perawatan lampu lapangan sudah dijadwalkan. Member sudah diberi tahu.' }, link: '/admin/facility', createdAt: iso(addDays(today, -2), 14), read: true }, 7),
    n({ userId: 'u-manager', kind: 'announcement', tone: 'info', title: { en: 'Monthly report ready', id: 'Laporan bulanan siap' }, body: { en: 'Last month’s usage report is ready to review and export.', id: 'Laporan pemakaian bulan lalu siap dilihat dan diekspor.' }, link: '/manager?view=monthly', createdAt: iso(addDays(today, -1), 7), read: false }, 8),
  ];

  return {
    version: 3,
    users,
    bookings,
    closures,
    hours: DEFAULT_HOURS.map((h) => ({ ...h })),
    rules: structuredClone(DEFAULT_RULES),
    facility: structuredClone(DEFAULT_FACILITY),
    notifications,
    sessionUserId: null,
    seq,
  };
}
