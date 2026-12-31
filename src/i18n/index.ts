/** Kluczem tłumaczenia jest polski tekst, a wstawki to {0}, {1}… Brak tłumaczenia pokazuje polski. */
export type Lang = 'pl' | 'en' | 'uk';
export type Dictionary = Readonly<Record<string, string>>;
export const LANGS: readonly [Lang, string][] = [['pl', 'Polski'], ['en', 'English'], ['uk', 'Українська']];
export const LANG_KEY = 'z15.jezyk';

let lang: Lang = 'pl', words: Dictionary = {};
export const language = (): Lang => lang;
export function useWords(l: Lang, d: Dictionary) { lang = l; words = d; }

export function tr(text: string | TemplateStringsArray, ...values: unknown[]): string {
  const key = typeof text === 'string' ? text : text.reduce((all, part, i) => `${all}{${i - 1}}${part}`);
  return (words[key] ?? key).replace(/\{(\d+)\}/g, (whole, i: string) => (Number(i) < values.length ? String(values[Number(i)]) : whole));
}
const FORMS: Record<Lang, Record<'day' | 'year', Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }>> = {
  pl: { day: { one: 'dzień', other: 'dni' }, year: { one: 'rok', few: 'lata', other: 'lat' } },
  en: { day: { one: 'day', other: 'days' }, year: { one: 'year', other: 'years' } },
  uk: { day: { one: 'день', few: 'дні', other: 'днів' }, year: { one: 'рік', few: 'роки', other: 'років' } },
};
const count = (n: number, what: 'day' | 'year') => { const f = FORMS[lang][what]; return `${n} ${f[new Intl.PluralRules(lang).select(n)] ?? f.other}`; };
export const days = (n: number) => count(n, 'day');
export const years = (n: number) => count(n, 'year');

/** Wybrany język, a za pierwszym razem ten z przeglądarki. Polski wygrywa, jeśli ktoś go w ogóle ma na liście. */
export function pickLanguage(saved: string | null, browser: readonly string[]): Lang {
  const known = (l: string) => LANGS.find(([k]) => l.toLowerCase().split('-')[0] === k)?.[0];
  const hit = saved ? known(saved) : undefined;
  if (hit) return hit;
  const all = browser.map(known);
  return all.includes('pl') ? 'pl' : all.find((l) => l !== undefined) ?? 'en';
}
