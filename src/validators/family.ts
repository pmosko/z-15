import { tr } from '../i18n';
import { careYear, printableDays, secondId, suggestedParentDays } from '../domain/answers';
import { eachDay, yearOf } from '../domain/dates';
import { extraStarted, firstMissing } from '../domain/extra';
import { LIMITS, ROWS, daysMessage, relativesKnown, parentUsed, samePayer, sumDays } from '../domain/ledger';
import { isConcurrent } from '../domain/payers';
import { asEntries, familyRecords } from '../domain/profiles';
import { limitCheck } from '../domain/limits';
import { info, plural, warn, type Validator } from './context';

const previousPayer: Validator = ({ full }) =>
  full.payerChange === 'yes' && sumDays(full.previousPayerDays!) === 0 ? [warn('previous-payer-days', 'decl.payer.yes', tr('Zaznaczono zasiłek u poprzedniego pracodawcy, ale nie podano liczby dni.'))] : [];
const january: Validator = ({ state, draft, others, full }) => {
  if (draft.payerChange !== null || state.payerChange?.year === careYear(full)) return [];
  const year = careYear(full), starts = (r: (typeof others)[number]) => r.draft.periods[0]?.from ?? '';
  if (others.some((r) => yearOf(starts(r)) === year)) return [];
  const last = others.filter((r) => yearOf(starts(r)) === year - 1).sort((a, b) => starts(a).localeCompare(starts(b))).at(-1);
  return last && !samePayer(last.payer, state.payer) && !isConcurrent(state, last.payer) ? [info('payer-january', 'decl.payer.unchanged', tr`Masz innego pracodawcę niż w ${year - 1} r. Jeśli zmiana nastąpiła już w ${year} r., zmień odpowiedź w pytaniu o pracodawcę.`)] : [];
};
const parent: Validator = ({ state, draft, full, child }) => {
  if (!child || (child.otherParentUnknown && !child.relative)) return [];
  const kin = !!child.relative, second = secondId(state, child), p = state.parents.find((x) => x.id === second), at = kin ? 'spouse' : 'parent';
  // Przy innej osobie druk pyta o małżonka; bez niego w Danych pilnuje tego reguła o małżonku.
  if (kin && !p) return [];
  if (!p || !p.firstName.trim() || !p.lastName.trim()) return [kin ? warn('spouse-not-parent', 'spouse.firstName', tr('Brakuje danych małżonka. Przy opiece nad kimś innym niż dziecko druk zawsze o niego pyta.')) : warn('parent-incomplete', 'parent.firstName', tr('Brakuje danych drugiego rodzica. Wpisz to, co znasz. „Nieznany” zaznacz tylko wtedy, gdy to prawda.'))];
  const out = [], known = suggestedParentDays(state, draft), days = full.parentDays!, field = `${at}.received.yes`;
  const changed = full.parentReceived === 'yes' ? ROWS.some((r) => days[r] !== known[r]) && sumDays(days) > 0 : sumDays(known) > 0;
  if (changed) out.push(warn('parent-mismatch', field, kin ? tr`Odpowiedź o małżonku różni się od wpisów w historii (${plural(sumDays(known))}).` : tr`Odpowiedź o drugim rodzicu różni się od wpisów w historii (${plural(sumDays(known))}).`));
  if (full.parentReceived === 'yes' && sumDays(days) === 0) out.push(warn('parent-days', field, kin ? tr('Zaznaczono, że małżonek brał zasiłek, ale nie podano liczby dni.') : tr('Zaznaczono, że drugi rodzic brał zasiłek, ale nie podano liczby dni.')));
  const year = parentUsed({ ...state, applications: [] }, careYear(draft), p.id).total;
  if (draft.parentDays === null && year > sumDays(known)) out.push(info('parent-pending', field, kin ? tr`W historii są dni małżonka po dacie wniosku (${plural(year - sumDays(known))}). Nie trafią na druk.` : tr`W historii są dni drugiego rodzica po dacie wniosku (${plural(year - sumDays(known))}). Nie trafią na druk.`));
  return out;
};
const together: Validator = ({ state, draft, days, child }) => {
  if (child?.relative) return [];
  const known = [...state.manual, ...familyRecords(state).flatMap(({ personId, record }) => asEntries(state, record, personId))];
  const hits = known.filter((m) => m.who === 'parent' && m.period && eachDay(m.period).some((d) => days.includes(d)));
  if (hits.some((m) => m.childId === null || m.childId === draft.childId)) return [warn('same-day-both', 'period', tr('W historii drugi rodzic ma zasiłek za ten sam dzień. Za dany dzień opieki nad dzieckiem zasiłek bierze jedno z rodziców.'))];
  return hits.length ? [info('parents-other-child', 'period', tr('Drugi rodzic ma w tych dniach zasiłek na inną osobę. Upewnij się, że to się zgadza.'))] : [];
};
const relatives: Validator = ({ state, draft, child }) => {
  // Drugi rodzic, który nie jest małżonkiem, przy innej osobie nie ma na druku własnej części.
  const year = careYear(draft), partner = !!child?.relative && state.parents.some((p) => p.id !== secondId(state, child) && parentUsed(state, year, p.id).total > 0), took = partner || relativesKnown(state, year);
  const half = (['rel1', 'rel2'] as const).filter((p) => extraStarted(draft, p) && firstMissing(draft, p));
  if (!half.length && (!took || !firstMissing(draft, 'rel1') || !firstMissing(draft, 'rel2'))) return [];
  // Pierwsza część dotyczy opieki nad tym dzieckiem, druga opieki nad kimś innym.
  const theirs = familyRecords(state).flatMap(({ personId, record }) => asEntries(state, record, personId));
  const same = [...state.manual, ...theirs].some((m) => (m.who === 'other' || (partner && m.who === 'parent')) && m.childId === draft.childId && (m.period ? yearOf(m.period.from) : m.year) === year);
  const part = half[0] ?? (same ? 'rel1' : 'rel2');
  return [warn('other-relative', firstMissing(draft, part), partner && !half.length ? tr('Drugi rodzic Twojego dziecka też brał w tym roku zasiłek. Przy opiece nad kimś innym niż dziecko wpisuje się go na stronie 4 lub 5 jako innego członka rodziny.') : tr('Zasiłek brał też inny członek rodziny. Druk wymaga jego danych na stronie 4 lub 5.'))];
};
const orphans: Validator = ({ state, draft, child }) => {
  const year = careYear(draft), lost = state.manual.filter((m) => m.who === 'parent' && (m.period ? yearOf(m.period.from) : m.year) === year && !state.parents.some((p) => p.id === m.personId));
  return lost.length ? [warn('parent-orphan', child?.relative ? null : 'parent.received.yes', tr('W historii są dni drugiego rodzica, którego nie ma już w danych. Liczą się do limitu, ale nie trafią na druk. Usuń je w historii i dopisz do właściwej osoby.'))] : [];
};
const range: Validator = ({ full }) => {
  const sets: [string, boolean, typeof full.parentDays][] = [[full.kind === 'relative' ? 'spouse' : 'parent', full.parentReceived === 'yes', full.parentDays], ['decl.payer', full.payerChange === 'yes', full.previousPayerDays]];
  return sets.flatMap(([k, on, d]) => (on && d ? ROWS.filter((r) => d[r] !== 0 && daysMessage(r, d[r])).map((r) => warn(printableDays(d[r]) ? 'days-limit' : 'days-range', `${k}.days.${r}`, daysMessage(r, d[r])!)) : []));
};
const limit: Validator = ({ state, draft }) =>
  limitCheck(state, draft).filter((y) => y.over > 0).map((y) => warn('limit', 'period', [
    tr`Limit ${y.year}: ${plural(y.accepted - y.repeated)} mieści się w limicie, ${y.over} ponad.`,
    y.repeated ? tr`Dni z innego wniosku nie liczymy drugi raz: ${y.repeated}.` : '',
    tr`Wcześniej wykorzystano ${plural(y.stopUsed)}.`,
    y.stop === 'b' ? tr`Limit na dziecko od 14 lat i inną chorą osobę to ${LIMITS.b} dni w roku.` : y.stop === 'c' ? tr`Limit na dziecko z orzeczeniem to ${LIMITS.c} dni w roku.`
      : y.ceiling === LIMITS.total ? tr`Łączny limit rodziny to ${y.ceiling} dni w roku.` : tr`Łączny limit rodziny bez opieki nad dzieckiem do 14 lat to ${y.ceiling} dni w roku.`,
  ].filter(Boolean).join(' ')));
export const familyRules: Validator[] = [previousPayer, january, parent, orphans, together, relatives, range, limit];
