import { DAYS, SLOT_RE } from './types';

export function isValidSlot(slot: string): boolean {
  return SLOT_RE.test(slot);
}

export function slotMatchesDate(slot: string, date: string): boolean {
  const m = SLOT_RE.exec(slot);
  if (!m || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const d = new Date(`${date}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return false;
  return DAYS[(d.getUTCDay() + 6) % 7] === m[1];
}

export function isFutureDate(date: string, now = new Date()): boolean {
  const today = now.toISOString().slice(0, 10);
  return date > today;
}
