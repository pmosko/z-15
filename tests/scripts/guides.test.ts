import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { guides, renderFaq } from '../../scripts/guides.mjs';

test('poradnik ma te same odpowiedzi co aplikacja (npm run guides)', async () => {
  const pages: Record<string, string> = await guides((m: string) => import(/* @vite-ignore */ `../..${m}`));
  expect(Object.keys(pages)).toHaveLength(3);
  for (const [file, text] of Object.entries(pages)) { expect(readFileSync(file, 'utf8') === text, `${file}: uruchom npm run guides`).toBe(true); expect(text.match(/<summary>/g)).toHaveLength(11); expect(JSON.parse(/ld\+json">(.*?)<\/script>/s.exec(text)![1]!).mainEntity).toHaveLength(11); }
});
test('znaki HTML są tekstem, a niepewna odpowiedź to mówi', () => {
  const r = renderFaq([{ id: 'x', top: true, sure: false }, { id: 'y', sure: true }], { x: { q: 'A & <b>?', a: '</script>', doubt: 'Nie wiemy.' }, y: { q: 'nie', a: 'nie' } }, 'Zapytaj.', 'pl');
  expect(r.html).toBe('<details><summary>A &amp; &lt;b&gt;?</summary><p>&lt;/script&gt; Nie wiemy. Zapytaj.</p></details>'); expect(r.jsonLd).not.toContain('</script>'); expect(JSON.parse(r.jsonLd).mainEntity[0].acceptedAnswer.text).toBe('</script> Nie wiemy. Zapytaj.');
});
