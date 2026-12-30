import { expect, test } from 'vitest';
import { addMonths, ageOn, eachDay, formatPl, isValidDate, todayLocal } from '../../src/domain/dates';
const p = (from: string, to: string) => ({ from, to, zla: '' });
test('B-05 piątek–poniedziałek to 4 dni', () => expect(eachDay(p('2027-01-08', '2027-01-11'))).toEqual(['2027-01-08', '2027-01-09', '2027-01-10', '2027-01-11']));
test('B-07 odwrócony okres nie ma dni', () => expect(eachDay(p('2027-01-11', '2027-01-08'))).toEqual([]));
test('okres przez zmianę czasu nie gubi dnia', () => expect(eachDay(p('2027-03-27', '2027-03-29'))).toHaveLength(3));
test('ogromny lub błędny okres nie zawiesza aplikacji', () => {
  expect(eachDay(p('0207-01-01', '2027-01-01'))).toEqual([]);
  expect(eachDay(p('2027-02-31', '2027-03-01'))).toEqual([]);
  expect(eachDay(p('', ''))).toEqual([]);
});
test('wiek zmienia się w dniu urodzin', () => {
  expect(ageOn('2013-03-15', '2027-03-14')).toBe(13);
  expect(ageOn('2013-03-15', '2027-03-15')).toBe(14);
});
test('urodzony 29 lutego kończy rok 28 lutego w roku zwykłym', () => {
  expect(ageOn('2012-02-29', '2026-02-27')).toBe(13);
  expect(ageOn('2012-02-29', '2026-02-28')).toBe(14);
  expect(ageOn('2012-02-29', '2020-02-28')).toBe(7);
});
test('daty niemożliwe są odrzucane', () => {
  expect(isValidDate('2027-02-31')).toBe(false);
  expect(isValidDate('0207-01-01')).toBe(false);
  expect(isValidDate('2028-02-29')).toBe(true);
});
test('B-19 pół godziny po północy to już dzisiejszy dzień lokalny', () => expect(todayLocal(new Date('2027-01-07T00:30:00+01:00'))).toBe('2027-01-07'));
test('dodawanie miesięcy trzyma się końca miesiąca', () => {
  expect(addMonths('2026-07-08', 6)).toBe('2027-01-08');
  expect(addMonths('2026-08-31', 6)).toBe('2027-02-28');
});
test('zapis polski', () => { expect(formatPl('2027-01-07')).toBe('07.01.2027'); expect(formatPl('')).toBe(''); });
