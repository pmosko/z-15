import { spouseSection } from '../domain/answers';
import { EXTRA_KEYS, EXTRA_PARTS, extraText, firstMissing, isExtraDays, type ExtraPart } from '../domain/extra';
import { digits, isValidNip, isValidNrb, isValidPesel, isValidRegon, isZusContributionAccount } from '../domain/identifiers';
import type { Person } from '../domain/types';
import { info, warn, type Validator } from './context';

const people: Validator = ({ state, child }) => {
  const parent = child && !child.otherParentUnknown ? state.parents.find((p) => p.id === child.otherParentId) : undefined;
  const list: [string, string, Person | undefined][] = [['me', 'Twój', state.applicant], ['child', 'dziecka', child], ['parent', 'drugiego rodzica', parent]];
  return list.flatMap(([key, whose, p]) => {
    if (!p) return [];
    const { pesel, birthDate, document } = p.identity;
    if (digits(pesel)) return isValidPesel(digits(pesel)) ? [] : [warn('checksum', `${key}.pesel`, `PESEL ${whose}: suma kontrolna się nie zgadza. Sprawdź, czy nie ma literówki.`)];
    return birthDate && document.trim() ? [] : [warn('identity-missing', `${key}.pesel`, `Brakuje numeru PESEL (${whose}). Bez niego druk wymaga daty urodzenia i dokumentu tożsamości.`)];
  });
};
const payer: Validator = ({ state: { payer: p } }) => {
  const [nip, regon, pesel] = [digits(p.nip), digits(p.regon), digits(p.pesel)];
  const bad = (f: string, n: string) => [warn('checksum', `payer.${f}`, `${n} pracodawcy: suma kontrolna się nie zgadza.`)];
  if (nip) return isValidNip(nip) ? [] : bad('nip', 'NIP');
  if (regon) return isValidRegon(regon) ? [] : bad('regon', 'REGON');
  if (pesel) return isValidPesel(pesel) ? [] : bad('pesel', 'PESEL');
  return p.document.trim() ? [] : [warn('identity-missing', 'payer.nip', 'Brakuje NIP-u pracodawcy (albo REGON-u, numeru PESEL lub dokumentu).')];
};
const account: Validator = ({ state: { applicant } }) => {
  const raw = applicant.account.replace(/[\s\u00A0]/g, ''), d = digits(raw);
  if (!raw) return [info('no-account', 'account', 'Nie podano konta. Jeśli zasiłek wypłaca ZUS, przyjdzie przekazem pocztowym.')];
  if (/^(?!pl)[a-z]{2}/i.test(raw)) return [warn('foreign-account', 'account', 'Druk mieści tylko polski numer konta (26 cyfr). Ustal z pracodawcą, jak podać konto zagraniczne.')];
  if (isZusContributionAccount(d)) return [warn('zus-account', 'account', 'To rachunek do opłacania składek ZUS, a nie konto, na które można dostać zasiłek.')];
  if (d.length !== 26) return [warn('checksum', 'account', `Numer konta ma 26 cyfr, a wpisano ${d.length}.`)];
  return isValidNrb(d) ? [] : [warn('checksum', 'account', 'Numer konta: suma kontrolna się nie zgadza.')];
};
const address: Validator = ({ state: { applicant }, answers }) =>
  !answers.text['me.country'] && applicant.address.postcode.trim() && !/^\d{2}-\d{3}$/.test(applicant.address.postcode.trim())
    ? [warn('postcode', 'me.postcode', 'Kod pocztowy powinien mieć postać 00-000.')] : [];

const REQUIRED: [string, string][] = [['me.firstName', 'Twoje imię'], ['me.lastName', 'Twoje nazwisko'], ['me.house', 'numer domu'], ['me.postcode', 'kod pocztowy'], ['me.city', 'miejscowość'], ['payer.name', 'nazwa pracodawcy'], ['child.firstName', 'imię dziecka'], ['child.lastName', 'nazwisko dziecka']];
const missing: Validator = ({ answers, child }) => [
  ...(child ? [] : [warn('child-missing', null, 'Nie wybrano dziecka.')]),
  ...REQUIRED.filter(([k]) => !answers.text[k] && (child || !k.startsWith('child'))).map(([k, n]) => warn('field-missing', k, `Puste pole: ${n}.`)),
  ...(child && !child.relationship.trim() ? [warn('relationship-missing', 'child.relationship', 'Nie podano stopnia pokrewieństwa dziecka, np. syn, córka.')] : []),
];
const spouse: Validator = ({ state, child, draft }) => {
  const s = child ? spouseSection(state, child) : null;
  if (s === 'unanswered') return [warn('spouse-unanswered', 'spouse.none', 'W danych nie zaznaczono, czy masz małżonka. Od tego zależy strona 4 druku.')];
  const empty = s === 'notParent' ? firstMissing(draft, 'spouse') : null;
  return empty ? [warn('spouse-not-parent', empty, 'Małżonek nie jest rodzicem tego dziecka, więc druk wymaga jego danych na stronie 4.')] : [];
};
const WHOSE: Record<ExtraPart, string> = { spouse: 'małżonka', rel1: 'innego członka rodziny', rel2: 'innego członka rodziny' };
const extras: Validator = ({ draft, answers }) => EXTRA_PARTS.flatMap((part) => {
  const pesel = answers.text[`${part}.pesel`], out = pesel && !isValidPesel(pesel) ? [warn('checksum', `${part}.pesel`, `PESEL ${WHOSE[part]}: suma kontrolna się nie zgadza. Sprawdź, czy nie ma literówki.`)] : [];
  const days = EXTRA_KEYS.filter((k) => k.startsWith(`${part}.`) && isExtraDays(k) && extraText(draft, k).trim() && !answers.text[k] && (part !== 'spouse' || answers.checks.some((c) => c.startsWith('spouse.received'))));
  return [...out, ...days.map((k) => warn('days-range', k, 'Liczba dni musi być całkowita, od 1 do 99. Pole na druku zostanie puste.'))];
});
export const identityRules: Validator[] = [people, payer, account, address, missing, spouse, extras];
