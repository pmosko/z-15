import { tr } from '../i18n';
import { secondId, spouseSection } from '../domain/answers';
import { isSpouse } from '../domain/family';
import { EXTRA_KEYS, EXTRA_PARTS, extraNumber, extraText, firstMissing, isExtraDays, type ExtraPart } from '../domain/extra';
import { accountMessage, ageMessage, birthDateFromPesel, digits, isValidNip, isValidPesel, isValidRegon, isZusContributionAccount, peselMessage, sexMismatch, type Who } from '../domain/identifiers';
import { daysMessage } from '../domain/ledger';
import type { Person, Row } from '../domain/types';
import { info, warn, type Validator } from './context';

const people: Validator = ({ state, child }) => {
  const second = secondId(state, child), parent = state.parents.find((p) => p.id === second), kin = !!child?.relative;
  const list: [string, string, string, Person | undefined][] = [['me', tr('Twój PESEL'), tr('Brakuje Twojego numeru PESEL.'), state.applicant], kin ? ['child', tr('PESEL osoby pod opieką'), tr('Brakuje numeru PESEL osoby pod opieką.'), child] : ['child', tr('PESEL dziecka'), tr('Brakuje numeru PESEL dziecka.'), child],
    kin ? ['spouse', tr('PESEL małżonka'), tr('Brakuje numeru PESEL małżonka.'), parent] : ['parent', tr('PESEL drugiego rodzica'), tr('Brakuje numeru PESEL drugiego rodzica.'), parent]];
  return list.flatMap(([key, name, none, p]) => {
    if (!p) return [];
    const { pesel, birthDate, document } = p.identity;
    if (digits(pesel)) { const bad = peselMessage(digits(pesel), name); return bad ? [warn('checksum', `${key}.pesel`, bad)] : []; }
    return birthDate && document.trim() ? [] : [warn('identity-missing', `${key}.pesel`, `${none} ${tr('Bez niego druk wymaga daty urodzenia i dokumentu tożsamości.')}`)];
  });
};
const payer: Validator = ({ state: { payer: p } }) => {
  const [nip, regon, pesel] = [digits(p.nip), digits(p.regon), digits(p.pesel)];
  const bad = (f: string, n: string) => [warn('checksum', `payer.${f}`, tr`${n} pracodawcy: ten numer jest błędny. Sprawdź, czy nie ma w nim pomyłki.`)];
  if (nip) return isValidNip(nip) ? [] : bad('nip', 'NIP');
  if (regon) return isValidRegon(regon) ? [] : bad('regon', 'REGON');
  if (pesel) return isValidPesel(pesel) ? [] : bad('pesel', 'PESEL');
  return p.document.trim() ? [] : [warn('identity-missing', 'payer.nip', tr('Brakuje NIP-u pracodawcy (albo REGON-u, numeru PESEL lub dokumentu).'))];
};
const account: Validator = ({ state: { applicant } }) => {
  const raw = applicant.account.replace(/[\s\u00A0]/g, ''), d = digits(raw);
  if (!raw) return [info('no-account', 'account', tr('Nie podano konta. Jeśli zasiłek wypłaca ZUS, przyjdzie przekazem pocztowym.'))];
  if (/^(?!pl)[a-z]{2}/i.test(raw)) return [warn('foreign-account', 'account', tr('Druk mieści tylko polski numer konta (26 cyfr). Ustal z pracodawcą, jak podać konto zagraniczne.'))];
  const bad = accountMessage(d);
  return bad ? [warn(isZusContributionAccount(d) ? 'zus-account' : 'checksum', 'account', bad)] : [];
};
const address: Validator = ({ state: { applicant }, answers }) =>
  !answers.text['me.country'] && applicant.address.postcode.trim() && !/^\d{2}-\d{3}$/.test(applicant.address.postcode.trim())
    ? [warn('postcode', 'me.postcode', tr('Kod pocztowy powinien mieć postać 00-000.'))] : [];
/** Polski numer ma 9 cyfr. Zagraniczny poznajemy po „+” albo „00”; wg E.164 ma najwyżej 15 cyfr. */
const phone: Validator = ({ state: { applicant } }) => {
  const raw = applicant.phone.trim(), d = digits(raw), foreign = /^(\+|00)(?!\s*48)/.test(raw), n = digits(raw.replace(/^00/, '')).length;
  if (!raw || (foreign ? n >= 8 && n <= 15 : /^((00)?48)?\d{9}$/.test(d))) return [];
  return [warn('phone', 'me.phone', tr('Numer telefonu powinien mieć 9 cyfr, a zagraniczny zaczynać się od + i kierunkowego kraju.'))];
};

const REQUIRED: [string, string][] = [['me.firstName', tr('Twoje imię')], ['me.lastName', tr('Twoje nazwisko')], ['me.house', tr('numer domu')], ['me.postcode', tr('kod pocztowy')], ['me.city', tr('miejscowość')], ['payer.name', tr('nazwa pracodawcy')], ['child.firstName', tr('imię dziecka')], ['child.lastName', tr('nazwisko dziecka')]];
const KIN: Record<string, string> = { 'child.firstName': tr('imię osoby pod opieką'), 'child.lastName': tr('nazwisko osoby pod opieką') };
const missing: Validator = ({ answers, child, draft }) => [
  ...(child ? [] : [warn('child-missing', null, draft.kind === 'relative' ? tr('Nie podano, kim się opiekujesz.') : tr('Nie wybrano dziecka.'))]),
  ...REQUIRED.filter(([k]) => !answers.text[k] && (child || !k.startsWith('child'))).map(([k, n]) => warn('field-missing', k, tr`Puste pole: ${(child?.relative && KIN[k]) || n}.`)),
  ...(child && !child.relationship.trim() ? [warn('relationship-missing', 'child.relationship', child.relative ? tr('Nie podano stopnia pokrewieństwa, np. matka, mąż, wnuk.') : tr('Nie podano stopnia pokrewieństwa dziecka, np. syn, córka.'))] : []),
];
const spouse: Validator = ({ state, child, draft }) => {
  const s = child ? spouseSection(state, child) : null;
  if (s === 'unanswered') return [warn('spouse-unanswered', 'spouse.none', tr('W danych nie zaznaczono, czy masz małżonka. Od tego zależy strona 4 druku.'))];
  const empty = s === 'notParent' || s === 'cared' ? firstMissing(draft, 'spouse', s === 'cared') : null;
  return empty ? [warn('spouse-not-parent', empty, child?.relative ? tr('Brakuje danych małżonka. Przy opiece nad kimś innym niż dziecko druk zawsze o niego pyta.') : tr('Małżonek nie jest rodzicem tego dziecka, więc druk wymaga jego danych na stronie 4.'))] : [];
};
const WHOSE: Record<ExtraPart, string> = { spouse: tr('PESEL małżonka'), rel1: tr('PESEL innego członka rodziny'), rel2: tr('PESEL innego członka rodziny') };
const extras: Validator = ({ draft, answers }) => EXTRA_PARTS.flatMap((part) => {
  const pesel = answers.text[`${part}.pesel`], out = pesel && !isValidPesel(pesel) ? [warn('checksum', `${part}.pesel`, peselMessage(pesel, WHOSE[part])!)] : [];
  const days = EXTRA_KEYS.filter((k) => k.startsWith(`${part}.`) && isExtraDays(k) && extraText(draft, k).trim() && (part !== 'spouse' || answers.checks.some((c) => c.startsWith('spouse.received'))));
  return [...out, ...days.flatMap((k) => { const bad = daysMessage(/\.days\.([abc])$/.exec(k)?.[1] as Row | undefined ?? null, extraNumber(extraText(draft, k))); return bad ? [warn(answers.text[k] ? 'days-limit' : 'days-range', k, bad)] : []; })];
});
const sex: Validator = ({ child }) => { const bad = child && sexMismatch(child.relationship, child.identity.pesel, child.relative); return bad ? [warn('sex-mismatch', 'child.relationship', bad)] : []; };
const PEOPLE: Who[] = ['me', 'child', 'parent', 'spouse', 'rel1', 'rel2'];
const twice: Validator = ({ answers, child }) => PEOPLE.flatMap((p, i) => {
  const pesel = answers.text[`${p}.pesel`];
  return pesel && PEOPLE.slice(0, i).some((q) => !(q === 'child' && p === 'spouse' && child && isSpouse(child)) && answers.text[`${q}.pesel`] === pesel) ? [warn('duplicate-pesel', `${p}.pesel`, tr('Ten sam PESEL jest już wpisany przy innej osobie na tym druku.'))] : [];
});
/** Liczymy z tego, co stoi na druku, więc bez osób, których wniosek nie dotyczy. */
const ages: Validator = ({ answers, today, child }) => PEOPLE.flatMap((p) => {
  const pesel = answers.text[`${p}.pesel`], box = answers.text[`${p}.birthDate`] ?? '', field = `${p}.${pesel ? 'pesel' : 'birthDate'}`;
  const birth = pesel ? (isValidPesel(pesel) ? birthDateFromPesel(pesel) : null) : box.length === 8 ? `${box.slice(4)}-${box.slice(2, 4)}-${box.slice(0, 2)}` : null, bad = birth && ageMessage(p === 'child' && child?.relative ? 'relative' : p, birth, today);
  return bad ? [warn('age', field, bad)] : [];
});
/** Imiona z ukraińskiego dokumentu wpisuje się tak, jak zapisano je w polskim. */
const alphabet: Validator = ({ answers }) => Object.entries(answers.text).filter(([, v]) => /\p{Script=Cyrillic}/u.test(v)).map(([k]) => warn('cyrillic', k, tr('Użyj liter łacińskich, tak jak w polskim dokumencie. Druk czyta polski urząd.')));
export const identityRules: Validator[] = [people, payer, account, address, phone, missing, spouse, extras, sex, twice, ages, alphabet];
