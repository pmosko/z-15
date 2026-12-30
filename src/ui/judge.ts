import { bankOf } from '../domain/banks';
import { ageOn, formatPl } from '../domain/dates';
import { accountMessage, birthDateFromPesel, isValidNip, isValidRegon, peselMessage, sexFromPesel } from '../domain/identifiers';
import { today } from './app';
import type { Verdict } from './dom';

export function judgePesel(d: string): Verdict {
  const bad = peselMessage(d);
  if (bad) return { ok: false, text: bad };
  const birth = birthDateFromPesel(d)!, young = ageOn(birth, today()) < 18, male = sexFromPesel(d) === 'male';
  return { ok: true, text: `${male ? '♂' : '♀'} ${male ? (young ? 'chłopiec' : 'mężczyzna') : young ? 'dziewczynka' : 'kobieta'}, ur. ${formatPl(birth)}` };
}
export function judgeAccount(d: string): Verdict {
  const bad = accountMessage(d), bank = bankOf(d);
  return bad ? { ok: false, text: bad } : { ok: true, text: `✓ Numer poprawny${bank ? `: ${bank}` : ''}` };
}
const plain = (name: string, valid: (d: string) => boolean, lengths: number[]) => (d: string): Verdict =>
  valid(d) ? { ok: true, text: '✓ Numer poprawny' } : { ok: false, text: lengths.includes(d.length) ? `${name}: suma kontrolna się nie zgadza. Sprawdź, czy nie ma literówki.` : `${name} ma ${lengths.join(' albo ')} cyfr, a wpisano ${d.length}.` };
export const judgeNip = plain('NIP', isValidNip, [10]), judgeRegon = plain('REGON', isValidRegon, [9, 14]);
