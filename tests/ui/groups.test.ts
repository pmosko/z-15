import { expect, test } from 'vitest';
import type { Warning } from '../../src/domain/types';
import { FIELDS } from '../../src/pdf/fields';
import { GROUPS, MISSING, fieldName, groupOf, missingFields, savesTo } from '../../src/ui/groups';
const w = (code: string, field: string | null, level: Warning['level'] = 'warning'): Warning => ({ code, field, level, message: '' });
test('każde z 91 pól należy do dokładnie jednej grupy na swojej stronie', () => {
  expect(FIELDS).toHaveLength(91); expect(GROUPS.flatMap((g) => g.keys).sort()).toEqual(FIELDS.map((f) => f.key).sort());
  for (const f of FIELDS) expect(groupOf(f.key).page, f.key).toBe(f.page);
});
test('grupy idą w kolejności druku', () => expect(GROUPS.map((g) => g.page)).toEqual([...GROUPS.map((g) => g.page)].sort()));
test('pola w grupie idą tak, jak czyta się druk', () => { expect(groupOf('me.street').keys).toEqual(['me.street', 'me.house', 'me.flat', 'me.postcode', 'me.city', 'me.country', 'me.phone']); expect(groupOf('child.pesel').keys.slice(2, 5)).toEqual(['child.firstName', 'child.lastName', 'child.birthDate']); });
test('gdzie zapisuje się zmiana', () => {
  const data = 'Zmieni się też w Twoich danych', draft = 'Tylko w tym wniosku';
  for (const f of FIELDS) {
    const expected = f.key.startsWith('spouse.') ? 'Odpowiedź o małżonku zmieni się też w Twoich danych' : /^(me\.|account|payer\.|child\.(?!disability)|parent\.(?!received|days|row))/.test(f.key) ? data : draft;
    expect(savesTo(groupOf(f.key), false), f.key).toBe(expected);
  }
  expect(savesTo(groupOf('payer.name'), true)).toBe(draft); expect(savesTo(groupOf('me.lastName'), true)).toBe(data);
});
test('każde pole ma własną nazwę', () => {
  const names = FIELDS.map((f) => fieldName(f.key)); expect(new Set(names).size).toBe(91); expect(fieldName('child.lastName')).toBe('Nazwisko dziecka');
  for (const n of names) expect(n).not.toMatch(/undefined|\./);
});
test('braki prowadzą do grupy, po jednym na grupę', () => {
  expect(missingFields([w('field-missing', 'me.firstName'), w('field-missing', 'me.lastName'), w('answer-missing', 'child.disability.yes'), w('child-missing', null)]).map((m) => m.group.id)).toEqual(['me', 'child', 'disability']);
  for (const code of MISSING) expect(missingFields([w(code, code === 'child-missing' ? null : 'period')]), code).toHaveLength(1);
});
test('puste to nie to samo co błędne', () => {
  expect(missingFields([w('checksum', 'me.pesel'), w('no-account', 'account', 'info'), w('limit', 'period')])).toEqual([]);
  expect(missingFields([w('date-invalid', 'period')], { text: {}, checks: [] })).toHaveLength(1); expect(missingFields([w('date-invalid', 'date')], { text: { date: '01012027' }, checks: [] })).toEqual([]);
});
