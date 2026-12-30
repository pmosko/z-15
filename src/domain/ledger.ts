import type { Row, Used } from './types';

/** Limity z art. 33 ustawy zasiłkowej, stan na 2026/2027. */
export const LIMITS = { a: 60, b: 14, c: 30, total: 60, totalWithoutA: 30 } as const;

export function allocate(used: Used, days: (Row | null)[]): { accepted: number; over: number; ceiling: 30 | 60 } {
  const ceiling = used.rows.a > 0 || days.includes('a') ? LIMITS.total : LIMITS.totalWithoutA;
  const rows = { ...used.rows };
  let total = used.total, accepted = 0, over = 0;
  for (const r of days) {
    if (r === null) continue;
    if (rows[r] < LIMITS[r] && total < ceiling) { rows[r]++; total++; accepted++; } else over++;
  }
  return { accepted, over, ceiling };
}
