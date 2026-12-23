export type Role = 'member' | 'admin' | 'manager';
export type MemberType = 'Student' | 'Lecturer' | 'Staff';
export type UserStatus = 'active' | 'suspended' | 'inactive';
export type Activity = 'badminton' | 'basketball' | 'gym';
export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export type Tone = 'success' | 'warning' | 'info' | 'danger' | 'neutral';
export type NotifKind = 'booking' | 'reminder' | 'announcement';

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  memberType?: MemberType;
  /** NIM for students, NIP/staff number otherwise */
  idNumber: string;
  status: UserStatus;
  lastLogin?: string; // ISO
  createdAt: string; // ISO
}

export interface Booking {
  id: string;
  userId: string;
  activity: Activity;
  date: string; // YYYY-MM-DD
  start: number; // hour, 7..20
  end: number; // hour, exclusive, 8..21
  participants: number;
  notes: string;
  status: BookingStatus;
  createdAt: string; // ISO
  cancelReason?: string;
  cancelledBy?: Role;
  adminNote?: string;
}

export interface Closure {
  id: string;
  date: string;
  start: number;
  end: number;
  reason: string;
  createdAt: string;
}

export interface DayHours {
  open: number;
  close: number;
  closed: boolean;
}

export interface Rules {
  slotMinutes: number;
  maxHoursPerDay: number;
  windowDays: number;
  cancelHours: number;
  maxParticipants: Record<Activity, number>;
}

export interface Facility {
  name: string;
  location: string;
  capacity: number;
  isOpen: boolean;
  units: Record<Activity, string>;
}

export interface Notification {
  id: string;
  userId: string;
  kind: NotifKind;
  tone: Tone;
  title: { en: string; id: string };
  body: { en: string; id: string };
  link?: string;
  createdAt: string;
  read: boolean;
}

export interface DB {
  version: number;
  users: User[];
  bookings: Booking[];
  closures: Closure[];
  /** index 0 = Sunday … 6 = Saturday */
  hours: DayHours[];
  rules: Rules;
  facility: Facility;
  notifications: Notification[];
  sessionUserId: string | null;
  seq: number;
}

export type SlotState = 'available' | 'booked' | 'mine' | 'closed' | 'past';
