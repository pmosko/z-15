/**
 * Łamanie wierszy: „w”, „i” czy „z” nie zostają same na końcu wiersza, a „e-dowód” się nie dzieli.
 * Zmienia tylko tekst na ekranie; PDF, adresy i zapisane dane idą bez tego.
 */
export const typo = (text: string): string => text
  .replace(/(^|[\s(„«])([aiouwzAIOUWZаіїйоувзяєАІЇЙОУВЗЯЄ]) (?=\S)/g, '$1$2\u00a0').replace(/(^|[\s(„«])([aiouwzAIOUWZаіїйоувзяєАІЇЙОУВЗЯЄ]) (?=\S)/g, '$1$2\u00a0')
  .replace(/(^|[\s(„«])([eе])-(?=\p{L})/gu, '$1$2-\u2060');
