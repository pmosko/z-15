import { tr } from '../i18n';
import { AGE, rowForDay } from '../domain/care';
import { ageOn, formatPl } from '../domain/dates';
import { years } from '../i18n';
import { info, plural, warn, type Validator } from './context';

const birthday: Validator = ({ birth, days, full }) => {
  if (!birth || full.kind === 'relative') return [];
  const matters: [number, boolean][] = [[AGE.householdExemption, full.household === 'yes' && full.kind === 'sick'], [AGE.healthy, full.kind === 'healthy'], [AGE.sick, full.kind === 'sick'], [AGE.adult, full.disability === 'yes']];
  return matters.filter(([, on]) => on).flatMap(([n]) => {
    const day = days.find((d) => ageOn(birth, d) === n && ageOn(birth, new Date(Date.parse(d) - 86_400_000).toISOString().slice(0, 10)) === n - 1);
    return day ? [warn('birthday', 'period', tr`${formatPl(day)} dziecko kończy ${years(n)}. Od tego dnia obowiązują inne zasady, więc część dni liczy się inaczej.`)] : [];
  });
};
const basis: Validator = ({ birth, days, full }) => {
  if (!birth) return [];
  const none = days.filter((d) => rowForDay(birth, d, full.kind, full.disability) === null).length;
  return none ? [warn('no-basis', 'period', tr`Zdrowe dziecko od 8 lat bez orzeczenia nie daje prawa do zasiłku (dotyczy: ${plural(none)}).`)] : [];
};
const shared: Validator = ({ birth, days, full, child, today }) => {
  if (child?.relative) {
    const young = ['syn', 'córka', 'pasierb', 'pasierbica'].includes(child.relationship.trim().toLocaleLowerCase('pl')) && birth && ageOn(birth, days[0] ?? today) < AGE.adult;
    return [...(full.shared === 'no' ? [warn('shared-household', 'decl.shared.no', tr('Bez wspólnego gospodarstwa w czasie opieki zasiłek na tę osobę nie przysługuje.'))] : []),
      ...(young ? [warn('relative-child', 'child.relationship', tr('To dziecko nie ma jeszcze 18 lat. Zrób wniosek przez „Dodaj dziecko”, bo druk pyta wtedy o więcej, a limit może być inny.'))] : [])];
  }
  if (!birth || !child || !days.length) return [];
  const older = days.some((d) => ageOn(birth, d) >= AGE.sick);
  if (older && full.shared === 'no') return [warn('shared-household', 'decl.shared.no', child.sharedHousehold ? tr('Odpowiedź o wspólnym gospodarstwie jest inna niż w danych dziecka.') : tr('Bez wspólnego gospodarstwa zasiłek na dziecko od 14 lat może nie przysługiwać.'))];
  if (older && full.shared === 'yes' && !child.sharedHousehold) return [warn('shared-household', 'decl.shared.yes', tr('Odpowiedź o wspólnym gospodarstwie jest inna niż w danych dziecka.'))];
  return !older && full.shared === 'yes' ? [warn('shared-household', 'decl.shared.yes', tr('Pytanie 2 dotyczy dziecka powyżej 14 lat. Dla młodszego zwykle zaznacza się NIE.'))] : [];
};
const household: Validator = ({ full, birth, days }) => {
  if (full.household !== 'yes') return [];
  const out = [], key = 'decl.household.days';
  if (!full.householdDays.trim()) out.push(warn('household-days', key, tr('Zaznaczono, że domownik może zapewnić opiekę, ale nie podano, w które dni.')));
  const typed = [...full.householdDays.matchAll(/(\d{1,2})\.(\d{1,2})\.(\d{4})/g)].map((m) => `${m[3]}-${m[2]!.padStart(2, '0')}-${m[1]!.padStart(2, '0')}`);
  if (typed.some((d) => days.length && !days.includes(d))) out.push(warn('household-dates', key, tr('Dni domownika wykraczają poza okres opieki.')));
  if ((birth || full.kind === 'relative') && days.length) {
    const exempt = full.kind === 'sick' && !!birth && days.every((d) => ageOn(birth, d) < AGE.householdExemption);
    out.push(exempt ? info('household-under-2', 'decl.household.yes', tr('Przy chorym dziecku do 2 lat obecność domownika nie odbiera prawa do zasiłku.'))
      : warn('household-risk', 'decl.household.yes', tr('Za dni, w które opiekę może zapewnić domownik, zasiłek może nie przysługiwać.')));
  }
  return out;
};
const answers: Validator = ({ full, state, child, birth }) => {
  const q: [string, boolean, string][] = [
    ['child.disability.yes', full.disability === null && full.kind !== 'relative', tr('orzeczenie o niepełnosprawności dziecka')], ['decl.household.yes', full.household === null, tr('czy domownik może zapewnić opiekę')],
    ['decl.shared.yes', full.shared === null && !!child, tr('wspólne gospodarstwo')], ['decl.payer.yes', full.payerChange === null, tr('zmiana pracodawcy')],
    ['parent.received.yes', full.parentReceived === null && !!child && !child.otherParentUnknown && state.parents.some((p) => p.id === child.otherParentId), tr('zasiłek drugiego rodzica')],
  ];
  return q.filter(([, empty]) => empty).map(([k, , n]) => warn('answer-missing', k, tr`Brak odpowiedzi: ${n}.${k === 'decl.shared.yes' && !birth ? tr(' Wyliczymy ją sami, gdy PESEL dziecka będzie poprawny.') : ''}`));
};
const disability: Validator = ({ full, child }) =>
  !child?.relative && child?.lastDisabilityAnswer && full.disability && full.disability !== child.lastDisabilityAnswer
    ? [warn('disability-changed', `child.disability.${full.disability}`, tr`Odpowiedź o orzeczeniu jest inna niż w poprzednim wniosku na to dziecko (było ${child.lastDisabilityAnswer === 'yes' ? tr('TAK') : tr('NIE')}).`)] : [];
export const careRules: Validator[] = [answers, disability, birthday, basis, shared, household];
