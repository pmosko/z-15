import { expect, test } from 'vitest';
import { ENTRIES } from '../../src/help';
import { cite } from '../../src/help/refs';

test('każda podstawa ma przypis z linkiem do każdego dokumentu', () => {
  for (const e of ENTRIES) if (e.source) for (const one of e.source.split('; ')) { const { refs, parts } = cite(one); expect(refs.length, `${e.id}: ${one}`).toBe(1); expect(parts.map(([t]) => t).join('')).toBe(one); expect(refs[0]!.url).toMatch(/^https:\/\/(api\.sejm\.gov\.pl|www\.zus\.pl)\//); }
});
test('numer stoi za nazwą aktu, a kolejność idzie za tekstem', () => {
  const r = cite('art. 32 ustawy zasiłkowej; § 36 rozporządzenia Dz.U. 2026 poz. 1316'); expect(r.parts).toEqual([['art. 32 ustawy zasiłkowej', 1], ['; § 36 rozporządzenia Dz.U. 2026 poz. 1316', 2]]); expect(r.refs[0]!.url).toContain('/854/'); expect(r.refs[1]!.url).toContain('/1316/'); expect(cite('coś innego')).toEqual({ parts: [['coś innego', null]], refs: [] });
});
