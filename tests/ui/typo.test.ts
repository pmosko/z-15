import { expect, test } from 'vitest';
import { typo } from '../../src/i18n/typo';

test('jednoliterowe słowa trzymają się następnego, a reszta tekstu jest bez zmian', () => {
  expect(typo('Dni w roku i u rodzica, z a w tym')).toBe('Dni w\u00a0roku i\u00a0u\u00a0rodzica, z\u00a0a\u00a0w\u00a0tym');
  expect(typo('W domu (w szkole) „z kimś” №')).toBe('W\u00a0domu (w\u00a0szkole) „z\u00a0kimś” №'); expect(typo('Це в домі і з ним')).toBe('Це в\u00a0домі і\u00a0з\u00a0ним');
  for (const same of ['Ala ma kota', 'raz dwa', '', 'a', 'https://a.pl/w x', '12 345']) expect(typo(same)).toBe(same);
});
test('e-dowód się nie dzieli', () => { expect(typo('przyłożenie e-dowodu')).toBe('przyłożenie e-\u2060dowodu'); expect(typo('Z-15, NIP-u, mail e-')).toBe('Z-15, NIP-u, mail e-'); });
