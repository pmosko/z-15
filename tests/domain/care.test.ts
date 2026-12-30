import { expect, test } from 'vitest';
import { rowForDay } from '../../src/domain/care';
import { eachDay } from '../../src/domain/dates';
import type { CareKind, YesNo } from '../../src/domain/types';
const cases: [string, string, string, CareKind, YesNo | null, string | null][] = [
  ['W-01 chore, dzień przed 14. urodzinami', '2013-03-15', '2027-03-14', 'sick', 'no', 'a'],
  ['W-02 chore, dzień 14. urodzin', '2013-03-15', '2027-03-15', 'sick', 'no', 'b'],
  ['W-04 chore 15 lat', '2012-01-10', '2027-02-01', 'sick', 'no', 'b'],
  ['W-07 chore 6 lat z orzeczeniem', '2020-06-01', '2027-01-07', 'sick', 'yes', 'a'],
  ['W-08 chore 15 lat z orzeczeniem', '2012-01-10', '2027-02-01', 'sick', 'yes', 'c'],
  ['W-09 zdrowe 10 lat z orzeczeniem', '2016-06-01', '2027-01-07', 'healthy', 'yes', 'c'],
  ['W-10 dzień 18. urodzin z orzeczeniem', '2009-09-01', '2027-09-01', 'sick', 'yes', 'b'],
  ['W-11 zdrowe 5 lat', '2021-06-01', '2027-01-07', 'healthy', 'no', 'a'],
  ['W-12 zdrowe 9 lat', '2017-06-01', '2027-01-07', 'healthy', 'no', null],
  ['W-13 zdrowe, dzień 8. urodzin', '2019-05-10', '2027-05-10', 'healthy', 'no', null],
  ['dzień przed 8. urodzinami', '2019-05-10', '2027-05-09', 'healthy', 'no', 'a'],
];
test.each(cases)('%s', (_n, birth, day, kind, dis, row) => expect(rowForDay(birth, day, kind, dis)).toBe(row));
const rows = (birth: string, from: string, to: string) => eachDay({ from, to, zla: '' }).map((d) => rowForDay(birth, d, 'sick', 'no')).join('');
test('W-03 urodziny w środku okresu dzielą dni (interpretacja podziału)', () => expect(rows('2013-03-15', '2027-03-12', '2027-03-18')).toBe('aaabbbb'));
test('W-19 przykład z „Rzeczpospolitej” (interpretacja)', () => expect(rows('1999-07-22', '2013-07-17', '2013-08-05')).toBe('a'.repeat(5) + 'b'.repeat(15)));
