import type { Lang } from '../i18n';
import { AGE } from '../domain/care';
import { LIMITS } from '../domain/ledger';
import type { IsoDate } from '../domain/types';

export type Topic = 'kto' | 'dni' | 'rodzina' | 'praca' | 'zwolnienie' | 'daty' | 'podpis' | 'strona';
/** `scenarios`: numery z docs/scenariusze.md. `codes`: ostrzeżenia, które odpowiedź wyjaśnia. `sure`: false, gdy przepis nie mówi tego wprost i odpowiedź ma `doubt`; 'said', gdy mówi o tym sama odpowiedź. */
export interface Entry { id: string; topic: Topic; scenarios: string[]; codes: string[]; source: string | null; checkedAt: IsoDate; sure: boolean | 'said'; top?: boolean }
/** `find`: słowa, którymi ktoś może szukać, a których nie ma w pytaniu. */
/** `doubt`: czego dokładnie nie wiadomo. */
export interface Words { q: string; a: string; doubt?: string; find: string }

const LAW = 'ustawy zasiłkowej', DAY = '2026-12-31';
const e = (topic: Topic, id: string, scenarios: string, codes: string, source: string | null, sure: Entry['sure'], top = false): Entry => ({ id, topic, scenarios: scenarios.split(' ').filter(Boolean), codes: codes.split(' ').filter(Boolean), source, checkedAt: DAY, sure, ...(top && { top }) });
export const ENTRIES: readonly Entry[] = [
  e('kto', 'chore-dziecko', 'W-01', '', `art. 12, art. 32 ust. 1 pkt 2, art. 34 i art. 35 ust. 2 ${LAW}`, true),
  e('kto', 'chory-nastolatek', 'W-04 W-05 W-08', 'shared-household', `art. 32 ust. 1 pkt 2a i 3, ust. 2 oraz art. 33 ust. 1 ${LAW}`, true),
  e('kto', 'zamkniete-przedszkole', 'W-11', '', `art. 32 ust. 1 pkt 1 lit. a i art. 34 ${LAW}; informacja na druku Z-15`, true, true),
  e('kto', 'zdrowe-starsze', 'W-09 W-12 W-13', 'no-basis', `art. 32 ust. 1 ${LAW}`, true),
  e('kto', 'orzeczenie', 'W-07 W-08 W-09', 'disability-changed', `art. 32 ust. 1 pkt 2a i 2b oraz art. 33 ust. 1 pkt 1a ${LAW}`, true),
  e('kto', 'chory-opiekun', 'W-15', '', `art. 32 ust. 1 pkt 1 i 2b ${LAW}; § 36 i 38 rozporządzenia Dz.U. 2026 poz. 1316`, true),
  e('kto', 'inny-czlonek', 'W-18 W-20', 'relative-child', `art. 32 ust. 1 pkt 3 i ust. 2 oraz art. 33 ust. 1 pkt 2 i ust. 2 ${LAW}; informacja na druku Z-15`, false, true),
  e('kto', 'pasierb', 'F-06', '', `art. 32 ust. 3 ${LAW}; druk Z-15, strona 3`, 'said'),
  e('kto', 'urodziny', 'W-02 W-03', 'birthday', `art. 32 ust. 1 ${LAW}; art. 112 Kodeksu cywilnego`, false),
  e('dni', 'limit-rodziny', 'G-01 G-03 G-04 G-07', '', `art. 33 ${LAW}`, true, true),
  e('dni', 'ile-wynosi', '', '', `art. 35 ust. 1 i art. 36 ust. 1 i 3 ${LAW}`, true, true),
  e('dni', 'weekendy', 'B-05', '', `art. 11 ust. 4 i art. 35 ust. 2 ${LAW}`, true, true),
  e('dni', 'dwoje-dzieci', 'G-08 G-09', '', `art. 33 ust. 3 ${LAW}`, false),
  e('dni', 'ponad-limit', 'G-02 G-13', 'limit', `art. 33 ${LAW}`, false),
  e('dni', 'przelom-roku', 'C-01 C-02 C-03', 'year-crossing', `art. 33 ust. 1 ${LAW}`, false),
  e('rodzina', 'domownik', 'E-06 E-07 E-22', 'household-risk household-under-2', `art. 34 ${LAW}; informacja na druku Z-15`, false),
  e('rodzina', 'oboje-rodzice', 'F-09 F-10 F-15', 'same-day-both parent-mismatch parent-pending parent-days', `art. 33 ust. 3 ${LAW}; zał. 7 do rozporządzenia Dz.U. 2026 poz. 1316`, false, true),
  e('rodzina', 'rodzice-osobno', 'F-02 F-08 F-20', 'parent-incomplete', `art. 33 ust. 3 ${LAW}; druk Z-15, strona 3`, 'said'),
  e('rodzina', 'nieznany-rodzic', 'F-03 F-04 F-07', '', 'druk Z-15, strona 3', 'said'),
  e('rodzina', 'malzonek-nie-rodzic', 'F-01 F-18', 'spouse-not-parent spouse-unanswered', 'druk Z-15, strona 4', true),
  e('rodzina', 'dni-babci', 'F-17 F-19', 'other-relative', `art. 33 ust. 3 ${LAW}; druk Z-15, strony 4 i 5`, true),
  e('praca', 'zmiana-pracodawcy', 'C-05 E-09 E-10 E-11', 'payer-january previous-payer-days', 'druk Z-15, strona 3, pytanie 3', true),
  e('praca', 'dwoch-pracodawcow', 'E-19', '', 'druk Z-15, strona 2', false),
  e('zwolnienie', 'drukowac-zwolnienie', 'B-04', '', 'zus.pl: niezbędne dokumenty do zasiłku opiekuńczego', true, true),
  e('zwolnienie', 'numer-zwolnienia', 'B-04', '', 'druk Z-15, strona 2', true),
  e('zwolnienie', 'zalaczniki', 'W-11 W-15', '', '§ 35–38 rozporządzenia Dz.U. 2026 poz. 1316; informacja na druku Z-15', true),
  e('daty', 'termin', 'B-14', 'claim-soon claim-late', `art. 67 ust. 1 i 3 ${LAW}`, true, true),
  e('daty', 'przed-koncem', 'B-11 B-12', 'sign-date', 'druk Z-15, strony 2 i 5', 'said'),
  e('daty', 'wyzdrowialo', 'B-18', '', 'druk Z-15, oświadczenie na stronie 5', false),
  e('podpis', 'jak-podpisac', '', '', `art. 61b ust. 1 ${LAW}`, true, true),
  e('podpis', 'komu-oddac', '', '', `art. 61 ust. 1 i art. 61b ust. 5 ${LAW}`, true, true),
  e('podpis', 'poprawka', 'B-15', '', null, 'said'),
  e('strona', 'gdzie-dane', 'H-10 H-11', '', null, true, true),
  e('strona', 'na-telefon', 'H-41', '', null, true),
  e('strona', 'pelny-druk', 'W-17', '', 'druk Z-15', 'said'),
  e('strona', 'dawny-druk', '', '', 'zus.pl: druk Z-15 od 24 października 2026 r.', true, true),
];

/** Klucz tłumaczenia; ten sam tekst idzie do poradnika. */
export const UNSURE = 'Jeśli od tego zależą pieniądze, zapytaj kadry albo ZUS.';
const BY_CODE = new Map(ENTRIES.flatMap((x) => x.codes.map((c) => [c, x.id] as const)));
/** Odpowiedź, która wyjaśnia dane ostrzeżenie. */
export const entryFor = (code: string): string | null => BY_CODE.get(code) ?? null;

const NUMBERS: Record<string, number> = { total: LIMITS.total, ceiling: LIMITS.totalWithoutA, older: LIMITS.b, disabled: LIMITS.c, under: AGE.householdExemption, healthy: AGE.healthy, sick: AGE.sick, adult: AGE.adult };
/** Limity i wiek pochodzą z tych samych stałych co licznik, więc odpowiedź nie rozjedzie się z wynikiem. */
export const fill = (text: string) => text.replace(/\{(\w+)\}/g, (whole, k: string) => (k in NUMBERS ? String(NUMBERS[k]) : whole));
const filled = (all: Record<string, Words>): Record<string, Words> => Object.fromEntries(Object.entries(all).map(([id, w]) => [id, { q: fill(w.q), a: fill(w.a), find: fill(w.find), ...(w.doubt && { doubt: w.doubt }) }]));
const FILES: Record<Lang, () => Promise<{ default: Record<string, Words> }>> = { pl: () => import('./pl'), en: () => import('./en'), uk: () => import('./uk') };
export const loadHelp = async (l: Lang): Promise<Record<string, Words>> => filled((await FILES[l]()).default);
