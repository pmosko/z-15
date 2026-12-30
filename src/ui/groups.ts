import type { FieldKey, FormAnswers, Warning } from '../domain/types';
import { FIELDS } from '../pdf/fields';

export type GroupId = 'me' | 'address' | 'payer' | 'account' | 'period' | 'child' | 'disability' | 'household' | 'shared' | 'payerChange'
  | 'parent' | 'parentCare' | 'spouse' | 'rel1' | 'rel2' | 'notes' | 'date';
export interface Group { id: GroupId; page: number; title: string; keys: FieldKey[]; saves: 'data' | 'draft' | 'mixed' }

/** Kolejność druku. Wzorce wykluczają się: o przynależności decyduje pierwszy pasujący. */
const DEFS: [GroupId, string, Group['saves'], RegExp][] = [
  ['me', 'Twoje dane', 'data', /^me\.(firstName|lastName|pesel|birthDate|document)$/],
  ['address', 'Adres i telefon', 'data', /^me\./],
  ['payer', 'Pracodawca', 'data', /^payer\./],
  ['account', 'Konto do wypłaty', 'data', /^account$/],
  ['period', 'Dni opieki', 'draft', /^period$/],
  ['child', 'Dziecko', 'data', /^child\.(?!disability)/],
  ['disability', 'Orzeczenie dziecka', 'draft', /^child\.disability/],
  ['household', 'Domownik', 'draft', /^decl\.household/],
  ['shared', 'Wspólne gospodarstwo', 'draft', /^decl\.shared/],
  ['payerChange', 'Zmiana pracodawcy', 'draft', /^decl\.payer/],
  ['parent', 'Drugi rodzic', 'data', /^parent\.(?!received|days|row)/],
  ['parentCare', 'Zasiłek drugiego rodzica', 'draft', /^parent\.(received|days|row)/],
  ['spouse', 'Małżonek', 'mixed', /^spouse\./],
  ['rel1', 'Inny krewny: opieka nad tym dzieckiem', 'draft', /^rel1\./],
  ['rel2', 'Inny krewny: opieka nad kimś innym', 'draft', /^rel2\./],
  ['notes', 'Uwagi', 'draft', /^notes$/],
  ['date', 'Data i miejscowość', 'draft', /^date(\.place)?$/],
];
const idOf = (key: FieldKey): GroupId => {
  const def = DEFS.find(([, , , re]) => re.test(key));
  if (!def) throw new Error(`Pole bez grupy: ${key}`);
  return def[0];
};
export const GROUPS: readonly Group[] = DEFS.map(([id, title, saves]) => {
  // Tak, jak czyta się druk: z góry na dół, a w wierszu od lewej.
  const own = FIELDS.filter((f) => idOf(f.key) === id).sort((a, b) => (Math.abs(a.rect[3]! - b.rect[3]!) < 6 ? a.rect[0]! - b.rect[0]! : b.rect[3]! - a.rect[3]!));
  return { id, title, saves, page: own[0]!.page, keys: own.map((f) => f.key) };
});
export const GROUP = new Map(GROUPS.map((g) => [g.id, g]));
export const groupOf = (key: FieldKey): Group => GROUP.get(idOf(key))!;

/** Przy poprawianiu wniosek ma własnego pracodawcę, więc zmiana nie dotyka danych. */
export function savesTo(g: Group, correcting: boolean): string {
  if (g.saves === 'mixed') return 'Odpowiedź o małżonku zmieni się też w Twoich danych';
  return g.saves === 'draft' || (g.id === 'payer' && correcting) ? 'Tylko w tym wniosku' : 'Zmieni się też w Twoich danych';
}

const NAMES: Record<string, string> = {
  firstName: 'Imię', lastName: 'Nazwisko', pesel: 'PESEL', birthDate: 'Data urodzenia', document: 'Dokument tożsamości', relationship: 'Stopień pokrewieństwa',
  street: 'Ulica', house: 'Numer domu', flat: 'Numer lokalu', postcode: 'Kod pocztowy', city: 'Miejscowość', country: 'Państwo', phone: 'Telefon',
  nip: 'NIP', regon: 'REGON', name: 'Nazwa', caregiverRelation: 'Pokrewieństwo opiekuna', caredRelation: 'Pokrewieństwo osoby pod opieką',
  'received.yes': 'Zasiłek w tym roku, TAK,', 'received.no': 'Zasiłek w tym roku, NIE,', unknown: 'Drugi rodzic nieznany', days: 'Dni zasiłku',
  'days.a': 'Dni na dzieci do 14 lat', 'days.b': 'Dni na chorych od 14 lat', 'days.c': 'Dni na dziecko z orzeczeniem', 'row.a': 'Krzyżyk: dzieci do 14 lat', 'row.b': 'Krzyżyk: chorzy od 14 lat', 'row.c': 'Krzyżyk: dziecko z orzeczeniem',
};
const OWNER: Record<string, string> = { payer: 'pracodawcy', child: 'dziecka', parent: 'drugiego rodzica', spouse: 'małżonka', rel1: 'krewnego (część 1)', rel2: 'krewnego (część 2)', 'decl.payer': 'u poprzedniego pracodawcy' };
const WHOLE: Record<string, string> = {
  account: 'Numer konta', period: 'Okres opieki', notes: 'Uwagi', date: 'Data wniosku', 'date.place': 'Miejscowość podpisania', 'spouse.none': 'Nie mam małżonka', 'parent.unknown': 'Drugi rodzic nieznany',
  'child.disability.yes': 'Orzeczenie dziecka, TAK', 'child.disability.no': 'Orzeczenie dziecka, NIE', 'decl.household.yes': 'Domownik może zapewnić opiekę, TAK', 'decl.household.no': 'Domownik może zapewnić opiekę, NIE', 'decl.household.days': 'Dni domownika',
  'decl.shared.yes': 'Wspólne gospodarstwo, TAK', 'decl.shared.no': 'Wspólne gospodarstwo, NIE', 'decl.payer.yes': 'Zmiana pracodawcy, był zasiłek', 'decl.payer.no': 'Zmiana pracodawcy, bez zasiłku', 'decl.payer.unchanged': 'Pracodawca bez zmian',
};
export function fieldName(key: FieldKey): string {
  if (WHOLE[key]) return WHOLE[key];
  const owner = key.startsWith('decl.payer.') ? 'decl.payer' : key.split('.')[0]!, name = NAMES[key.slice(owner.length + 1)]!;
  return owner === 'me' ? `${name} (Ty)` : `${name} ${OWNER[owner]}`;
}

/** Ostrzeżenia, które znaczą „tu jest pusto”. Reszta to błędy i uwagi. */
export const MISSING: ReadonlySet<string> = new Set(['child-missing', 'field-missing', 'identity-missing', 'relationship-missing', 'answer-missing', 'period-missing', 'spouse-unanswered', 'spouse-not-parent', 'other-relative', 'parent-incomplete', 'parent-days', 'previous-payer-days', 'household-days']);
export const isMissing = (w: Warning, a: FormAnswers = { text: {}, checks: [] }) => MISSING.has(w.code) || (w.code === 'date-invalid' && !!w.field && !a.text[w.field]);
export interface Missing { key: FieldKey; group: Group }
/** Jedna pozycja na grupę, w kolejności druku. */
export function missingFields(warnings: Warning[], a?: FormAnswers): Missing[] {
  const found = new Map<GroupId, FieldKey>();
  for (const w of warnings) {
    if (!isMissing(w, a)) continue;
    const key = w.field ?? 'child.firstName', id = groupOf(key).id;
    if (!found.has(id)) found.set(id, key);
  }
  return GROUPS.filter((g) => found.has(g.id)).map((group) => ({ group, key: found.get(group.id)! }));
}
