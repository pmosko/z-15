import { expect, test } from 'vitest';
import { allocate } from '../../src/domain/ledger';
import { yearLimit } from '../../src/domain/limits';
import type { Row } from '../../src/domain/types';
import { baseState, child } from '../helpers/state';
const seq = (s: string) => [...s.matchAll(/(\d+)([abc-])/g)].flatMap((m) => Array<Row | null>(Number(m[1])).fill(m[2] === '-' ? null : (m[2] as Row)));
const cases: [string, [number, number, number], string, number, number, number][] = [
  ['G-01', [55, 0, 0], '5a', 5, 0, 60], ['G-02', [56, 0, 0], '5a', 4, 1, 60], ['G-03', [60, 0, 0], '1a', 0, 1, 60],
  ['G-04', [0, 14, 0], '1b', 0, 1, 30], ['G-05', [50, 0, 0], '12b', 10, 2, 60], ['G-06', [0, 0, 20], '12b', 10, 2, 30],
  ['G-07', [0, 0, 30], '5a', 5, 0, 60], ['G-14', [0, 14, 0], '17c', 16, 1, 30], ['W-19', [0, 0, 0], '5a15b', 19, 1, 60],
  ['W-12 dni bez podstawy pomijane', [0, 0, 0], '2-3a', 3, 0, 60],
];
test.each(cases)('%s limit', (_n, [a, b, c], days, accepted, over, ceiling) =>
  expect(allocate({ rows: { a, b, c }, total: a + b + c }, seq(days))).toMatchObject({ accepted, over, ceiling }));
test('suma może być mniejsza niż wiersze, gdy dni się pokrywały', () =>
  expect(allocate({ rows: { a: 50, b: 10, c: 0 }, total: 50 }, seq('10a'))).toMatchObject({ accepted: 10, over: 0, ceiling: 60 }));

test('G-17 limit na starcie: nastolatek bez orzeczenia 14, z orzeczeniem albo bez odpowiedzi 30, a z młodszym dzieckiem 60', () => {
  const teen = (v: 'yes' | 'no' | null) => child({ id: 'teen', identity: { pesel: '', birthDate: '2011-01-05', document: 'A' }, lastDisabilityAnswer: v });
  for (const [v, n] of [['no', 14], ['yes', 30], [null, 30]] as const) expect(yearLimit(baseState({ children: [teen(v)] }), 2027)).toBe(n);
  expect(yearLimit(baseState({ children: [teen('no'), child()] }), 2027)).toBe(60);
});
