import { AGE, rowForDay } from '../domain/care';
import { ageOn, formatPl } from '../domain/dates';
import { info, plural, warn, type Validator } from './context';

const birthday: Validator = ({ birth, days, full }) => {
  if (!birth) return [];
  const matters: [number, boolean][] = [[AGE.householdExemption, full.household === 'yes' && full.kind === 'sick'], [AGE.healthy, full.kind === 'healthy'], [AGE.sick, full.kind === 'sick'], [AGE.adult, full.disability === 'yes']];
  return matters.filter(([, on]) => on).flatMap(([n]) => {
    const day = days.find((d) => ageOn(birth, d) === n && ageOn(birth, new Date(Date.parse(d) - 86_400_000).toISOString().slice(0, 10)) === n - 1);
    return day ? [warn('birthday', 'period', `${formatPl(day)} dziecko kończy ${n} ${n === 2 ? 'lata' : 'lat'}. Od tego dnia obowiązują inne zasady, więc część dni liczy się inaczej.`)] : [];
  });
};
const basis: Validator = ({ birth, days, full }) => {
  if (!birth) return [];
  const none = days.filter((d) => rowForDay(birth, d, full.kind, full.disability) === null).length;
  return none ? [warn('no-basis', 'period', `Zdrowe dziecko od 8 lat bez orzeczenia nie daje prawa do zasiłku (dotyczy: ${plural(none)}).`)] : [];
};
const shared: Validator = ({ birth, days, full, child }) => {
  if (!birth || !child || !days.length) return [];
  const older = days.some((d) => ageOn(birth, d) >= AGE.sick);
  if (older && full.shared === 'no') return [warn('shared-household', 'decl.shared.no', child.sharedHousehold ? 'Odpowiedź o wspólnym gospodarstwie jest inna niż w danych dziecka.' : 'Bez wspólnego gospodarstwa zasiłek na dziecko od 14 lat może nie przysługiwać.')];
  if (older && full.shared === 'yes' && !child.sharedHousehold) return [warn('shared-household', 'decl.shared.yes', 'Odpowiedź o wspólnym gospodarstwie jest inna niż w danych dziecka.')];
  return !older && full.shared === 'yes' ? [warn('shared-household', 'decl.shared.yes', 'Pytanie 2 dotyczy dziecka powyżej 14 lat. Dla młodszego zwykle zaznacza się NIE.')] : [];
};
const household: Validator = ({ full, birth, days }) => {
  if (full.household !== 'yes') return [];
  const out = [], key = 'decl.household.days';
  if (!full.householdDays.trim()) out.push(warn('household-days', key, 'Zaznaczono, że domownik może zapewnić opiekę, ale nie podano, w które dni.'));
  const typed = [...full.householdDays.matchAll(/(\d{1,2})\.(\d{1,2})\.(\d{4})/g)].map((m) => `${m[3]}-${m[2]!.padStart(2, '0')}-${m[1]!.padStart(2, '0')}`);
  if (typed.some((d) => days.length && !days.includes(d))) out.push(warn('household-dates', key, 'Dni domownika wykraczają poza okres opieki.'));
  if (birth && days.length) {
    const exempt = full.kind === 'sick' && days.every((d) => ageOn(birth, d) < AGE.householdExemption);
    out.push(exempt ? info('household-under-2', 'decl.household.yes', 'Przy chorym dziecku do 2 lat obecność domownika nie odbiera prawa do zasiłku.')
      : warn('household-risk', 'decl.household.yes', 'Za dni, w które opiekę może zapewnić domownik, zasiłek może nie przysługiwać.'));
  }
  return out;
};
const answers: Validator = ({ full, state, child, birth }) => {
  const q: [string, boolean, string][] = [
    ['child.disability.yes', full.disability === null, 'orzeczenie o niepełnosprawności dziecka'], ['decl.household.yes', full.household === null, 'czy domownik może zapewnić opiekę'],
    ['decl.shared.yes', full.shared === null && !!child, 'wspólne gospodarstwo'], ['decl.payer.yes', full.payerChange === null, 'zmiana pracodawcy'],
    ['parent.received.yes', full.parentReceived === null && !!child && !child.otherParentUnknown && state.parents.some((p) => p.id === child.otherParentId), 'zasiłek drugiego rodzica'],
  ];
  return q.filter(([, empty]) => empty).map(([k, , n]) => warn('answer-missing', k, `Brak odpowiedzi: ${n}.${k === 'decl.shared.yes' && !birth ? ' Wyliczymy ją sami, gdy PESEL dziecka będzie poprawny.' : ''}`));
};
const disability: Validator = ({ full, child }) =>
  child?.lastDisabilityAnswer && full.disability && full.disability !== child.lastDisabilityAnswer
    ? [warn('disability-changed', `child.disability.${full.disability}`, `Odpowiedź o orzeczeniu jest inna niż w poprzednim wniosku na to dziecko (było ${child.lastDisabilityAnswer === 'yes' ? 'TAK' : 'NIE'}).`)] : [];
export const careRules: Validator[] = [answers, disability, birthday, basis, shared, household];
