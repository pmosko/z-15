import { careYear, printableDays, suggestedParentDays } from '../domain/answers';
import { eachDay, yearOf } from '../domain/dates';
import { ROWS, samePayer, sumDays, usage } from '../domain/ledger';
import { limitCheck } from '../domain/limits';
import { info, plural, warn, type Validator } from './context';

const previousPayer: Validator = ({ full }) =>
  full.payerChange === 'yes' && sumDays(full.previousPayerDays!) === 0 ? [warn('previous-payer-days', 'decl.payer.yes', 'Zaznaczono zasiłek u poprzedniego płatnika, ale nie podano liczby dni.')] : [];
const january: Validator = ({ state, draft, others, full }) => {
  if (draft.payerChange !== null || state.payerChange?.year === careYear(full)) return [];
  const year = careYear(full), starts = (r: (typeof others)[number]) => r.draft.periods[0]?.from ?? '';
  if (others.some((r) => yearOf(starts(r)) === year)) return [];
  const last = others.filter((r) => yearOf(starts(r)) === year - 1).sort((a, b) => starts(a).localeCompare(starts(b))).at(-1);
  return last && !samePayer(last.payer, state.payer) ? [info('payer-january', 'decl.payer.unchanged', `Masz innego płatnika niż w ${year - 1} r. Jeśli zmiana nastąpiła już w ${year} r., zmień odpowiedź w pytaniu o płatnika.`)] : [];
};
const parent: Validator = ({ state, draft, full, child }) => {
  if (!child || child.otherParentUnknown) return [];
  const p = state.parents.find((x) => x.id === child.otherParentId);
  if (!p || !p.firstName.trim() || !p.lastName.trim()) return [warn('parent-incomplete', 'parent.firstName', 'Brakuje danych drugiego rodzica. Wpisz to, co znasz. „Nieznany” zaznacz tylko wtedy, gdy to prawda.')];
  const out = [], known = suggestedParentDays(state, draft), days = full.parentDays!;
  const changed = full.parentReceived === 'yes' ? ROWS.some((r) => days[r] !== known[r]) && sumDays(days) > 0 : sumDays(known) > 0;
  if (changed) out.push(warn('parent-mismatch', 'parent.received.yes', `Odpowiedź o drugim rodzicu różni się od wpisów w historii (${plural(sumDays(known))}).`));
  if (full.parentReceived === 'yes' && sumDays(days) === 0) out.push(warn('parent-days', 'parent.received.yes', 'Zaznaczono, że drugi rodzic brał zasiłek, ale nie podano liczby dni.'));
  const year = usage({ ...state, applications: [], manual: state.manual.filter((m) => m.who === 'parent' && m.personId === p.id) }, careYear(draft)).parent.total;
  if (draft.parentDays === null && year > sumDays(known)) out.push(info('parent-pending', 'parent.received.yes', `W historii są dni drugiego rodzica po dacie wniosku (${plural(year - sumDays(known))}). Nie trafią na druk.`));
  return out;
};
const together: Validator = ({ state, draft, days }) => {
  const hits = state.manual.filter((m) => m.who === 'parent' && m.period && eachDay(m.period).some((d) => days.includes(d)));
  if (hits.some((m) => m.childId === null || m.childId === draft.childId)) return [warn('same-day-both', 'period', 'W historii drugi rodzic ma zasiłek za ten sam dzień. Za dany dzień opieki nad dzieckiem zasiłek bierze jedno z rodziców.')];
  return hits.length ? [info('parents-other-child', 'period', 'Drugi rodzic ma w tych dniach zasiłek na inne dziecko. Upewnij się, że to się zgadza.')] : [];
};
const relatives: Validator = ({ state, draft }) =>
  usage(state, careYear(draft)).other.total > 0 ? [warn('other-relative', 'rel1.days', 'Zasiłek brał też inny członek rodziny. Druk wymaga wtedy jego danych na stronie 4 lub 5. Aplikacja jeszcze ich nie wypełnia: dopisz je ręcznie.')] : [];
const orphans: Validator = ({ state, draft }) => {
  const year = careYear(draft), lost = state.manual.filter((m) => m.who === 'parent' && (m.period ? yearOf(m.period.from) : m.year) === year && !state.parents.some((p) => p.id === m.personId));
  return lost.length ? [warn('parent-orphan', 'parent.received.yes', 'W historii są dni drugiego rodzica, którego nie ma już w danych. Liczą się do limitu, ale nie trafią na druk. Usuń je w historii i dopisz do właściwej osoby.')] : [];
};
const range: Validator = ({ full }) => {
  const sets: [string, boolean, typeof full.parentDays][] = [['parent', full.parentReceived === 'yes', full.parentDays], ['decl.payer', full.payerChange === 'yes', full.previousPayerDays]];
  return sets.flatMap(([k, on, d]) => (on && d ? ROWS.filter((r) => d[r] !== 0 && !printableDays(d[r])).map((r) => warn('days-range', `${k}.days.${r}`, 'Liczba dni musi być całkowita, od 1 do 99. Pole na druku zostanie puste.')) : []));
};
const limit: Validator = ({ state, draft }) =>
  limitCheck(state, draft).filter((y) => y.over > 0).map((y) => warn('limit', 'period',
    `Limit ${y.year}: ${plural(y.accepted)} mieści się w limicie, ${y.over} ponad. Wcześniej wykorzystano ${plural(y.usedBefore)}, łączny limit rodziny to ${y.ceiling}.`));
export const familyRules: Validator[] = [previousPayer, january, parent, orphans, together, relatives, range, limit];
