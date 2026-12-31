import { tr } from '../i18n';
import { addMonths, daysBetween, formatPl, isValidDate, nextDay, yearOf } from '../domain/dates';
import { isConcurrent } from '../domain/payers';
import { info, warn, type Validator } from './context';

const period: Validator = ({ draft }) => {
  if (draft.periods.length === 0) return [warn('period-missing', 'period', tr('Nie podano dni opieki.'))];
  return draft.periods.flatMap((p) =>
    !isValidDate(p.from) || !isValidDate(p.to) ? [warn('date-invalid', 'period', tr('Okres opieki zawiera pustą lub niemożliwą datę.'))]
    : p.to < p.from ? [warn('date-order', 'period', tr('Koniec opieki jest przed początkiem.'))] : []);
};
const neighbours: Validator = ({ state, draft, others, days }) => {
  // Dwóch obecnych pracodawców to dwa wnioski na te same dni.
  const same = others.filter((r) => r.draft.childId === draft.childId && !isConcurrent(state, r.payer)).flatMap((r) => r.draft.periods);
  const hit = same.find((p) => days.some((d) => d >= p.from && d <= p.to));
  if (hit) return [warn('overlap', 'period', tr`Część dni jest już w innym wniosku na to dziecko (${formatPl(hit.from)}–${formatPl(hit.to)}).`)];
  const prev = same.find((p) => isValidDate(p.to) && draft.periods.some((n) => n.from === nextDay(p.to)));
  return prev ? [info('adjacent', 'period', tr('Okres zaczyna się zaraz po poprzednim. Przy ciągłej opiece nad tym samym dzieckiem i bez zmiany okoliczności nowy wniosek zwykle nie jest potrzebny.'))] : [];
};
const years: Validator = ({ days }) =>
  days.length && yearOf(days[0]!) !== yearOf(days.at(-1)!)
    ? [warn('year-crossing', 'period', tr('Okres przechodzi przez Nowy Rok. Limit i pytania dotyczą jednego roku: rozważ dwa wnioski. Teraz odpowiedzi dotyczą roku, w którym opieka się zaczyna.'))] : [];
const signature: Validator = ({ draft, today, days }) => {
  if (!isValidDate(draft.date)) return [warn('date-invalid', 'date', tr('Data wniosku jest pusta lub niemożliwa.'))];
  if (draft.date > today) return [warn('sign-date', 'date', tr('Data wniosku jest w przyszłości.'))];
  return days[0] && draft.date < days[0] ? [warn('sign-date', 'date', tr('Data wniosku jest wcześniejsza niż początek opieki.'))] : [];
};
const deadline: Validator = ({ draft, days }) => {
  const last = days.at(-1);
  if (!last || !isValidDate(draft.date)) return [];
  const limit = addMonths(last, 6);
  if (draft.date > limit) return [warn('claim-late', 'date', tr`Termin na zasiłek za te dni minął ${formatPl(limit)} (6 miesięcy od końca opieki).`)];
  return daysBetween(draft.date, limit) < 30 ? [warn('claim-soon', 'date', tr`Termin na zasiłek za te dni mija ${formatPl(limit)}.`)] : [];
};
export const dateRules: Validator[] = [period, neighbours, years, signature, deadline];
