import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
const css = readFileSync('src/styles/theme.css', 'utf8');
const vars = (block: RegExp) => Object.fromEntries([...block.exec(css)![1]!.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1]!, m[2]!]));
const light = vars(/:root\s*\{([^}]*)\}/), dark = { ...light, ...vars(/:root\[data-theme=dark\]\s*\{([^}]*)\}/) };
const lum = (h: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
const PAIRS = [['ink', 'bg'], ['ink', 'card'], ['muted', 'bg'], ['muted', 'card'], ['muted', 'soft'], ['ink', 'soft'], ['link', 'card'], ['link', 'bg'], ['link', 'soft'], ['on-main', 'main'], ['on-mark', 'mark'], ['on-strong', 'strong'], ['bad', 'card'], ['bad', 'bg'], ['warn', 'warn-bg'], ['good', 'card'], ['warn', 'card']];
test.each([['jasny', light], ['ciemny', dark]])('kontrast tekstu w motywie: %s', (_n, v) => {
  for (const [a, b] of PAIRS) expect(ratio(v[a!]!, v[b!]!), `${a} na ${b}`).toBeGreaterThanOrEqual(4.5);
});
test('ustawienie systemowe i ręczne mają te same ciemne kolory', () => expect(vars(/prefers-color-scheme: dark\)\s*\{\s*:root:not\(\[data-theme=light\]\)\s*\{([^}]*)\}/)).toEqual(vars(/:root\[data-theme=dark\]\s*\{([^}]*)\}/)));
