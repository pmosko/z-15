import { expect, test } from 'vitest';
import { addProfile } from '../../src/domain/profiles';
import { MIN_PASSWORD, newPassword } from '../../src/store/crypto';
import { decryptLink, encryptLink } from '../../src/store/link';
import { baseState, period, record } from '../helpers/state';

const PASS = 'bardzo długie hasło';
const family = () => addProfile(baseState({ applications: [1, 2, 3, 4, 5].map((n) => record({ periods: [period(`2027-01-0${n}`)] }, { id: `a${n}` })) }), 'ewa');
test('H-41 dane z linku wracają bez strat, a bez hasła nie da się ich odczytać', async () => {
  const s = family(), code = await encryptLink(s, PASS);
  expect(code).toMatch(/^[\w-]+$/); expect(await decryptLink(code, PASS)).toEqual({ ok: true, state: s }); expect(await decryptLink(code, 'inne długie hasło')).toEqual({ ok: false, reason: 'password' });
  expect(await encryptLink(s, PASS)).not.toBe(code); expect(code.length).toBeLessThan(1500);
});
test('ucięty, zmieniony i nowszy link', async () => {
  const code = await encryptLink(baseState(), PASS);
  for (const bad of ['', 'abc', 'ł!', '%%%']) expect(await decryptLink(bad, PASS), bad).toEqual({ ok: false, reason: 'corrupt' });
  expect(await decryptLink(code.slice(0, -4), PASS)).toEqual({ ok: false, reason: 'password' });
  expect(await decryptLink(`_${code.slice(1)}`, PASS)).toEqual({ ok: false, reason: 'newer' });
});
test('wygenerowane hasło jest długie, czytelne i za każdym razem inne', () => {
  const all = Array.from({ length: 200 }, newPassword);
  for (const p of all) expect(p).toMatch(/^[a-hjkmnp-z2-9]{4}(-[a-hjkmnp-z2-9]{4}){3}$/);
  expect(new Set(all).size).toBe(200); expect(all[0]!.length).toBeGreaterThanOrEqual(MIN_PASSWORD);
});
