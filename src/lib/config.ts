import type { Activity, DayHours, Facility, Rules } from './types';

/**
 * Default facility setup, booking rules and opening hours.
 * Admins can change all of these in the app (Facility & Schedule).
 * Change them here to change the starting values.
 */
export const DEFAULT_RULES: Rules = {
  slotMinutes: 60,
  maxHoursPerDay: 2,
  windowDays: 7,
  cancelHours: 2,
  maxParticipants: { badminton: 8, basketball: 20, gym: 20 },
};

/** index 0 = Sunday … 6 = Saturday */
export const DEFAULT_HOURS: DayHours[] = [
  { open: 7, close: 21, closed: true }, // Sun
  { open: 7, close: 21, closed: false }, // Mon
  { open: 7, close: 21, closed: false }, // Tue
  { open: 7, close: 21, closed: false }, // Wed
  { open: 7, close: 21, closed: false }, // Thu
  { open: 7, close: 21, closed: false }, // Fri
  { open: 8, close: 18, closed: false }, // Sat
];

export const DEFAULT_FACILITY: Facility = {
  name: 'Multifunction Hall',
  location: 'BINUS Sport Center',
  capacity: 40,
  isOpen: true,
  units: { badminton: '3 courts', basketball: '1 court', gym: '20 people' },
};

export const ACTIVITIES: Activity[] = ['badminton', 'basketball', 'gym'];

/** Earliest and latest hour shown in any timetable */
export const DAY_FIRST_HOUR = 7;
export const DAY_LAST_HOUR = 21;
