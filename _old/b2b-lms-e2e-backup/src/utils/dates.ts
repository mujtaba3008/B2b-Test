import { DATE_FORMAT } from '../config/constants';

const pad = (n: number) => String(n).padStart(2, '0');

export function addDays(days: number, from = new Date()): Date {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return d;
}

export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Format for typing into a non-native (e.g. Angular Material) date input. */
export function typedDate(d: Date): string {
  const [dd, mm, yyyy] = [pad(d.getDate()), pad(d.getMonth() + 1), String(d.getFullYear())];
  if (DATE_FORMAT === 'MM/DD/YYYY') return `${mm}/${dd}/${yyyy}`;
  if (DATE_FORMAT === 'YYYY-MM-DD') return `${yyyy}-${mm}-${dd}`;
  return `${dd}/${mm}/${yyyy}`;
}

export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const textRx = (s: string) => new RegExp(escapeRegex(s), 'i');
