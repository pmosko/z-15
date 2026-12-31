// Wpisuje najczęstsze pytania z src/help do stron poradnika: npm run guides. Zgodność pilnuje test.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const GUIDES = { pl: 'poradnik/index.html', en: 'en/index.html', uk: 'uk/index.html' };
const safe = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
/** Pytania oznaczone jako najczęstsze. Dawny druk idzie pierwszy, bo tego ludzie szukają w sieci. */
export function renderFaq(entries, words, unsure, lang) {
  const top = entries.filter((e) => e.top).sort((a, b) => Number(b.id === 'dawny-druk') - Number(a.id === 'dawny-druk'));
  const all = top.map((e) => ({ q: words[e.id].q, a: [words[e.id].a, words[e.id].doubt && `${words[e.id].doubt} ${unsure}`].filter(Boolean).join(' ') }));
  return {
    html: all.map(({ q, a }) => `<details><summary>${safe(q)}</summary><p>${safe(a)}</p></details>`).join('\n'),
    // Znak < zamknąłby skrypt na stronie.
    jsonLd: JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: lang, mainEntity: all.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }).replaceAll('<', '\\u003c'),
  };
}
export const apply = (page, { html, jsonLd }) => page
  .replace(/(<!-- faq[^>]*-->\n)[\s\S]*?(<!-- \/faq -->)/, (_, a, b) => `${a}${html}\n${b}`)
  .replace(/(<script type="application\/ld\+json">)[\s\S]*?(<\/script>)/, (_, a, b) => `${a}${jsonLd}${b}`);
/** Gotowe strony. `load` wczytuje moduł TypeScript: w teście Vitest, w skrypcie Vite. */
export async function guides(load) {
  const { ENTRIES, UNSURE, loadHelp } = await load('/src/help/index.ts'), out = {};
  for (const [lang, file] of Object.entries(GUIDES)) {
    const unsure = lang === 'pl' ? UNSURE : (await load(`/src/i18n/${lang}.ts`)).default[UNSURE];
    out[file] = apply(readFileSync(file, 'utf8'), renderFaq(ENTRIES, await loadHelp(lang), unsure, lang));
  }
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { createServer } = await import('vite'), vite = await createServer({ configFile: false, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
  for (const [file, text] of Object.entries(await guides((m) => vite.ssrLoadModule(m)))) writeFileSync(file, text);
  await vite.close();
}
