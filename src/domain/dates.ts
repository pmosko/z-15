import type { IsoDate, Period } from './types';

const DAY = 86_400_000;
const pad = (n: number, w = 2) => String(n).padStart(w, '0');

function parse(d: string): [number, number, number] | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  if (!m) return null;
  const [y, mo, da] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (y < 1800 || y > 2299 || mo < 1 || mo > 12 || da < 1 || da > daysInMonth(y, mo)) return null;
  return [y, mo, da];
}
function daysInMonth(y: number, m: number): number { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
const make = (y: number, m: number, d: number): IsoDate => `${pad(y, 4)}-${pad(m)}-${pad(d)}`;

/** Data możliwa w kalendarzu i rozsądna dla wniosku (1900–2100). */
export function isValidDate(d: string): boolean {
  const p = parse(d);
  return p !== null && p[0] >= 1900 && p[0] <= 2100;
}
export const existsInCalendar = (d: string): boolean => parse(d) !== null;

export function eachDay(p: Period): IsoDate[] {
  if (!isValidDate(p.from) || !isValidDate(p.to) || p.to < p.from) return [];
  const out: IsoDate[] = [];
  for (let t = Date.parse(p.from); t <= Date.parse(p.to); t += DAY) out.push(new Date(t).toISOString().slice(0, 10));
  return out;
}

export function ageOn(birth: IsoDate, day: IsoDate): number {
  const b = parse(birth), d = parse(day);
  if (!b || !d) return Number.NaN;
  const birthdayDay = Math.min(b[2], daysInMonth(d[0], b[1]));
  const reached = d[1] > b[1] || (d[1] === b[1] && d[2] >= birthdayDay);
  return d[0] - b[0] - (reached ? 0 : 1);
}

export function addMonths(date: IsoDate, n: number): IsoDate {
  const p = parse(date);
  if (!p) return date;
  const idx = p[0] * 12 + (p[1] - 1) + n;
  const y = Math.floor(idx / 12), m = (idx % 12) + 1;
  return make(y, m, Math.min(p[2], daysInMonth(y, m)));
}
export function daysBetween(a: IsoDate, b: IsoDate): number { return Math.round((Date.parse(b) - Date.parse(a)) / DAY); }
export const nextDay = (d: IsoDate): IsoDate => new Date(Date.parse(d) + DAY).toISOString().slice(0, 10);
export const todayLocal = (now: Date): IsoDate => make(now.getFullYear(), now.getMonth() + 1, now.getDate());
export const yearOf = (d: IsoDate): number => Number(d.slice(0, 4));
export const formatPl = (d: IsoDate): string => (parse(d) ? d.split('-').reverse().join('.') : '');
