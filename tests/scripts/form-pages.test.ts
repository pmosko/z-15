import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from 'vitest';
const dir = 'src/assets/druk';
test('obrazy stron pochodzą z obecnego szablonu', () => {
  const info = JSON.parse(readFileSync(`${dir}/szablon.json`, 'utf8'));
  expect(createHash('sha256').update(readFileSync('src/assets/z15.pdf')).digest('hex'), 'uruchom: npm run form-pages').toBe(info.sha256);
  expect(readdirSync(dir).filter((f) => f.endsWith('.svg')).sort()).toEqual(['1.svg', '2.svg', '3.svg', '4.svg', '5.svg', '6.svg', '7.svg', '8.svg', '9.svg']);
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
    const svg = readFileSync(`${dir}/${n}.svg`, 'utf8');
    expect(svg).toContain(`viewBox="0 0 ${info.width} ${info.height}"`); expect(svg).not.toMatch(/<script|href="http|@import/);
  }
});
