import { tr } from '../i18n';
import type { FieldKey, FormAnswers, Warning } from '../domain/types';
import { FIELDS } from '../pdf/fields';

export type GroupId = 'me' | 'address' | 'payer' | 'account' | 'period' | 'child' | 'disability' | 'household' | 'shared' | 'payerChange'
  | 'parent' | 'parentCare' | 'spouse' | 'rel1' | 'rel2' | 'notes' | 'date';
export interface Group { id: GroupId; page: number; title: string; keys: FieldKey[]; saves: 'data' | 'draft' | 'mixed' }

/** Kolejność druku. Wzorce wykluczają się: o przynależności decyduje pierwszy pasujący. */
const DEFS: [GroupId, string, Group['saves'], RegExp][] = [
  ['me', tr('Twoje dane'), 'data', /^me\.(firstName|lastName|pesel|birthDate|document)$/],
  ['address', tr('Adres i telefon'), 'data', /^me\./],
  ['payer', tr('Pracodawca'), 'data', /^payer\./],
  ['account', tr('Konto do wypłaty'), 'data', /^account$/],
  ['period', tr('Dni opieki'), 'draft', /^period$/],
  ['child', tr('Dziecko'), 'data', /^child\.(?!disability)/],
  ['disability', tr('Orzeczenie dziecka'), 'draft', /^child\.disability/],
  ['household', tr('Domownik'), 'draft', /^decl\.household/],
  ['shared', tr('Wspólne gospodarstwo'), 'draft', /^decl\.shared/],
  ['payerChange', tr('Zmiana pracodawcy'), 'draft', /^decl\.payer/],
  ['parent', tr('Drugi rodzic'), 'data', /^parent\.(?!received|days|row)/],
  ['parentCare', tr('Zasiłek drugiego rodzica'), 'draft', /^parent\.(received|days|row)/],
  ['spouse', tr('Małżonek'), 'mixed', /^spouse\./],
  ['rel1', tr('Inny członek rodziny: opieka nad tą samą osobą'), 'draft', /^rel1\./],
  ['rel2', tr('Inny członek rodziny: opieka nad kimś innym'), 'draft', /^rel2\./],
  ['notes', tr('Uwagi'), 'draft', /^notes$/],
  ['date', tr('Data i miejscowość'), 'draft', /^date(\.place)?$/],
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
/** Przy innej osobie z rodziny część o dziecku nazywa się inaczej. */
export const titleOf = (g: Group, relative: boolean): string => (relative && g.id === 'child' ? tr('Osoba pod opieką') : g.title);
export const GROUP = new Map(GROUPS.map((g) => [g.id, g]));
export const groupOf = (key: FieldKey): Group => GROUP.get(idOf(key))!;

/** Przy poprawianiu wniosek ma własnego pracodawcę, więc zmiana nie dotyka danych. */
export function savesTo(g: Group, correcting: boolean): string {
  if (g.saves === 'mixed') return tr('Odpowiedź o małżonku zmieni się też w Twoich danych');
  return g.saves === 'draft' || (g.id === 'payer' && correcting) ? tr('Tylko w tym wniosku') : tr('Zmieni się też w Twoich danych');
}

const NAMES: Record<string, string> = {
  firstName: tr('Imię'), lastName: tr('Nazwisko'), pesel: 'PESEL', birthDate: tr('Data urodzenia'), document: tr('Dokument tożsamości'), relationship: tr('Stopień pokrewieństwa'),
  street: tr('Ulica'), house: tr('Numer domu'), flat: tr('Numer lokalu'), postcode: tr('Kod pocztowy'), city: tr('Miejscowość'), country: tr('Państwo'), phone: tr('Telefon'),
  nip: 'NIP', regon: 'REGON', name: 'Nazwa', caregiverRelation: tr('Pokrewieństwo opiekuna'), caredRelation: tr('Pokrewieństwo osoby pod opieką'),
  'received.yes': tr('Zasiłek w tym roku, TAK,'), 'received.no': tr('Zasiłek w tym roku, NIE,'), unknown: tr('Drugi rodzic nieznany'), days: tr('Dni zasiłku'),
  'days.a': tr('Dni na dzieci do 14 lat'), 'days.b': tr('Dni na chorych od 14 lat'), 'days.c': tr('Dni na dziecko z orzeczeniem'), 'row.a': tr('Krzyżyk: dzieci do 14 lat'), 'row.b': tr('Krzyżyk: chorzy od 14 lat'), 'row.c': tr('Krzyżyk: dziecko z orzeczeniem'),
};
const OWNER: Record<string, string> = { payer: tr('pracodawcy'), child: tr('dziecka'), parent: tr('drugiego rodzica'), spouse: tr('małżonka'), rel1: tr('innego członka rodziny (część 1)'), rel2: tr('innego członka rodziny (część 2)'), 'decl.payer': tr('u poprzedniego pracodawcy') };
const WHOLE: Record<string, string> = {
  account: tr('Numer konta'), period: tr('Okres opieki'), notes: tr('Uwagi'), date: tr('Data wniosku'), 'date.place': tr('Miejsce podpisania'), 'spouse.none': tr('Nie mam małżonka'), 'parent.unknown': tr('Drugi rodzic nieznany'),
  'child.disability.yes': tr('Orzeczenie dziecka, TAK'), 'child.disability.no': tr('Orzeczenie dziecka, NIE'), 'decl.household.yes': tr('Domownik może zapewnić opiekę, TAK'), 'decl.household.no': tr('Domownik może zapewnić opiekę, NIE'), 'decl.household.days': tr('Dni domownika'),
  'decl.shared.yes': tr('Wspólne gospodarstwo, TAK'), 'decl.shared.no': tr('Wspólne gospodarstwo, NIE'), 'decl.payer.yes': tr('Zmiana pracodawcy, był zasiłek'), 'decl.payer.no': tr('Zmiana pracodawcy, bez zasiłku'), 'decl.payer.unchanged': tr('Pracodawca bez zmian'),
};
export function fieldName(key: FieldKey, relative = false): string {
  if (WHOLE[key]) return WHOLE[key];
  const owner = key.startsWith('decl.payer.') ? 'decl.payer' : key.split('.')[0]!, name = NAMES[key.slice(owner.length + 1)]!;
  if (relative && owner === 'child') return `${name} ${tr('osoby pod opieką')}`;
  return owner === 'me' ? tr`${name} (Ty)` : `${name} ${OWNER[owner]}`;
}

/** Ostrzeżenia, które znaczą „tu jest pusto”. Reszta to błędy i uwagi. */
export const MISSING: ReadonlySet<string> = new Set(['child-missing', 'field-missing', 'identity-missing', 'relationship-missing', 'answer-missing', 'period-missing', 'spouse-unanswered', 'spouse-not-parent', 'other-relative', 'parent-incomplete', 'parent-days', 'previous-payer-days', 'household-days']);
export const isMissing = (w: Warning, a: FormAnswers = { text: {}, checks: [] }) => MISSING.has(w.code) || (w.code === 'date-invalid' && !!w.field && !a.text[w.field]);
export interface Missing { key: FieldKey; group: Group; /** Jest odpowiedź, brakuje tylko dni. */ days: boolean }
/** Jedna pozycja na grupę, w kolejności druku. */
export function missingFields(warnings: Warning[], a?: FormAnswers): Missing[] {
  const found = new Map<GroupId, FieldKey>(), days = new Set<GroupId>();
  for (const w of warnings) {
    if (!isMissing(w, a)) continue;
    const key = w.field ?? 'child.firstName', id = groupOf(key).id;
    if (!found.has(id)) found.set(id, key);
    if (/^(parent|previous-payer|household)-days$/.test(w.code)) days.add(id);
  }
  return GROUPS.filter((g) => found.has(g.id)).map((group) => ({ group, key: found.get(group.id)!, days: days.has(group.id) }));
}
