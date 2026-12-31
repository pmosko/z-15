import { tr } from '../i18n';
import { bankOf } from '../domain/banks';
import { ageOn, formatPl } from '../domain/dates';
import { accountMessage, ageMessage, birthDateFromPesel, isValidNip, isValidRegon, peselMessage, sexFromPesel, type Who } from '../domain/identifiers';
import { daysMessage } from '../domain/ledger';
import type { Row } from '../domain/types';
import { today } from './app';
import type { Verdict } from './dom';

export function judgePesel(d: string): Verdict {
  const bad = peselMessage(d);
  if (bad) return { ok: false, text: bad };
  const birth = birthDateFromPesel(d)!, young = ageOn(birth, today()) < 18, male = sexFromPesel(d) === 'male';
  return { ok: true, text: tr`${male ? '♂' : '♀'} ${male ? (young ? tr('chłopiec') : tr('mężczyzna')) : young ? tr('dziewczynka') : tr('kobieta')}, ur. ${formatPl(birth)}` };
}
/** Numer konkretnej osoby: `twin` mówi, czy ten sam numer ma już ktoś inny. */
export const judgePerson = (who: Who | 'relative', twin: (d: string) => string | null) => (d: string): Verdict => {
  const v = judgePesel(d), bad = v.ok ? twin(d) ?? ageMessage(who, birthDateFromPesel(d)!, today()) : null;
  return bad ? { ok: false, text: bad } : v;
};
export const judgeDays = (row: Row | null) => (d: string): Verdict | null => { const bad = daysMessage(row, Number(d)); return bad ? { ok: false, text: bad } : null; };
export function judgeAccount(d: string): Verdict {
  const bad = accountMessage(d), bank = bankOf(d);
  return bad ? { ok: false, text: bad } : { ok: true, text: tr`✓ Numer poprawny${bank ? `: ${bank}` : ''}` };
}
const plain = (name: string, valid: (d: string) => boolean, lengths: number[]) => (d: string): Verdict =>
  valid(d) ? { ok: true, text: tr('✓ Numer poprawny') } : { ok: false, text: lengths.includes(d.length) ? tr`${name}: suma kontrolna się nie zgadza. Sprawdź, czy nie ma literówki.` : tr`${name} ma ${lengths.join(tr(' albo '))} cyfr, a wpisano ${d.length}.` };
export const judgeNip = plain('NIP', isValidNip, [10]), judgeRegon = plain('REGON', isValidRegon, [9, 14]);
