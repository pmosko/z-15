import { tr } from '../i18n';
import { years } from '../i18n';
import { ageOn, existsInCalendar } from './dates';
import type { Identity, IsoDate } from './types';

export const digits = (s: string): string => s.replace(/\D/g, '');
const weighted = (d: string, w: number[]) => w.reduce((s, x, i) => s + x * Number(d[i]), 0);

const CENTURIES: Record<number, number> = { 0: 1900, 1: 2000, 2: 2100, 3: 2200, 4: 1800 };
export function birthDateFromPesel(s: string): IsoDate | null {
  if (!/^\d{11}$/.test(s)) return null;
  const mm = Number(s.slice(2, 4));
  const year = CENTURIES[Math.floor(mm / 20)]! + Number(s.slice(0, 2));
  const d = `${year}-${String(mm % 20).padStart(2, '0')}-${s.slice(4, 6)}`;
  return existsInCalendar(d) ? d : null;
}
export type PeselProblem = 'length' | 'date' | 'checksum';
export function peselProblem(s: string): PeselProblem | null {
  if (!/^\d{11}$/.test(s)) return 'length';
  return birthDateFromPesel(s) === null ? 'date' : isValidPesel(s) ? null : 'checksum';
}
export const sexFromPesel = (s: string): 'male' | 'female' | null => (isValidPesel(s) ? (Number(s[9]) % 2 ? 'male' : 'female') : null);
/** Jeden opis dla pola i dla druku; `whose` np. „dziecka”. */
/** `name`: czyj to numer, np. „Twój PESEL”. */
export function peselMessage(s: string, name = 'PESEL'): string | null {
  switch (peselProblem(s)) {
    case null: return null;
    case 'length': return tr`${name} powinien mieć 11 cyfr, a wpisano ${s.length}.`;
    case 'date': return tr`${name} zawiera datę, której nie ma w kalendarzu. Sprawdź pierwsze sześć cyfr.`;
    case 'checksum': return tr`${name}: suma kontrolna się nie zgadza. Sprawdź, czy nie ma literówki.`;
  }
}
export type Who = 'me' | 'child' | 'parent' | 'spouse' | 'rel1' | 'rel2';
const WHOSE: Record<Exclude<Who, 'child'>, string> = { me: tr('Twoje własne dane'), parent: tr('dane drugiego rodzica'), spouse: tr('dane małżonka'), rel1: tr('dane krewnego, który brał zasiłek'), rel2: tr('dane krewnego, który brał zasiłek') };
/** Pomylone osoby najłatwiej poznać po wieku. */
export function ageMessage(who: Who | 'relative', birth: IsoDate, today: IsoDate): string | null {
  if (birth > today) return tr('Ta data urodzenia jest w przyszłości.');
  if (who === 'relative') return null;
  const age = ageOn(birth, today);
  if (who === 'child') return age >= 18 ? tr`Ta osoba ma ${years(age)}. Sprawdź, czy to na pewno dane dziecka.` : null;
  return age < 18 ? tr`Ta osoba ma ${years(age)}. Sprawdź, czy to na pewno ${WHOSE[who]}.` : null;
}
const SEX: Record<string, 'male' | 'female'> = { syn: 'male', pasierb: 'male', córka: 'female', pasierbica: 'female' };
const KIN_SEX: typeof SEX = { ...SEX, mąż: 'male', żona: 'female', matka: 'female', ojciec: 'male', teściowa: 'female', teść: 'male', babcia: 'female', dziadek: 'male', siostra: 'female', brat: 'male', wnuczka: 'female', wnuk: 'male', macocha: 'female', ojczym: 'male' };
export function sexMismatch(relationship: string, pesel: string, relative = false): string | null {
  const said = (relative ? KIN_SEX : SEX)[relationship.trim().toLocaleLowerCase('pl')], real = sexFromPesel(digits(pesel));
  if (relative) return said && real && said !== real ? tr`Stopień pokrewieństwa to „${tr(relationship.trim().toLocaleLowerCase('pl'))}”, a PESEL należy do ${real === 'male' ? tr('mężczyzny') : tr('kobiety')}.` : null;
  return said && real && said !== real ? tr`Stopień pokrewieństwa to „${tr(relationship.trim().toLocaleLowerCase('pl'))}”, a PESEL dziecka należy do ${real === 'male' ? tr('chłopca') : tr('dziewczynki')}.` : null;
}
export function accountMessage(s: string): string | null {
  if (s.length !== 26) return tr`Numer konta ma 26 cyfr, a wpisano ${s.length}.`;
  if (isZusContributionAccount(s)) return tr('To rachunek do opłacania składek ZUS, a nie konto, na które można dostać zasiłek.');
  return isValidNrb(s) ? null : tr('Numer konta: suma kontrolna się nie zgadza. Sprawdź, czy nie ma literówki.');
}
export function isValidPesel(s: string): boolean {
  if (birthDateFromPesel(s) === null) return false;
  return (10 - (weighted(s, [1, 3, 7, 9, 1, 3, 7, 9, 1, 3]) % 10)) % 10 === Number(s[10]);
}
export function isValidNip(s: string): boolean {
  return /^\d{10}$/.test(s) && !/^0+$/.test(s) && weighted(s, [6, 5, 7, 2, 3, 4, 5, 6, 7]) % 11 === Number(s[9]);
}
export function isValidRegon(s: string): boolean {
  if (!/^(\d{9}|\d{14})$/.test(s) || /^0+$/.test(s)) return false;
  const nine = (weighted(s, [8, 9, 2, 3, 4, 5, 6, 7]) % 11) % 10 === Number(s[8]);
  return s.length === 9 ? nine : nine && (weighted(s, [2, 4, 8, 5, 0, 9, 7, 3, 6, 1, 2, 4, 8]) % 11) % 10 === Number(s[13]);
}
export function isValidNrb(s: string): boolean {
  return /^\d{26}$/.test(s) && BigInt(s.slice(2) + '2521' + s.slice(0, 2)) % 97n === 1n;
}
/** Rachunek do opłacania składek – nie da się na niego dostać zasiłku. */
export const isZusContributionAccount = (s: string): boolean => /^\d{2}60000002/.test(s);

export function birthDateOf(i: Identity): IsoDate | null {
  if (i.pesel) return birthDateFromPesel(digits(i.pesel));
  return i.birthDate && !Number.isNaN(ageOn(i.birthDate, i.birthDate)) ? i.birthDate : null;
}
