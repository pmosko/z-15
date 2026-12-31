import { tr } from '../i18n';
import { careYear, childOf } from '../domain/answers';
import { birthDateOf } from '../domain/identifiers';
import { firstDay, saveRecord } from '../domain/records';
import type { ApplicationRecord, Draft, State, Warning } from '../domain/types';
import { fileName } from '../pdf/fill-name';
import { newId, type App } from './app';
import { check } from './check';
import { download, makePdf } from './pdf';

/** Co zapamiętać na przyszłość. Poprawka starego wniosku nie zmienia ustawień dla nowych. */
function remembered(s: State, d: Draft, correcting: boolean): Partial<State> {
  if (correcting) return {};
  const year = careYear(d), v = d.payerChange;
  return {
    children: s.children.map((c) => (c.id === d.childId ? { ...c, ...(d.disability && { lastDisabilityAnswer: d.disability }), ...(d.household && { lastHouseholdAnswer: d.household }) } : c)),
    payerChange: v === 'yes' || v === 'no' ? { year, answer: v } : v === 'unchanged' && s.payerChange?.year === year ? null : s.payerChange,
  };
}
/** Pobiera PDF i zapisuje wniosek. `shown` to uwagi o za długim tekście, które użytkownik już widział. */
export async function createPdf(app: App, shown: Warning[]): Promise<'done' | 'check' | 'conflict'> {
  app.settle();
  const ses = app.session!, { s, d, answers } = check(app), child = childOf(s, d);
  const { pdf, warnings } = await makePdf(answers);
  if (warnings.length && JSON.stringify(warnings) !== JSON.stringify(shown)) return 'check';
  download(pdf as Uint8Array<ArrayBuffer>, fileName(firstDay(d), child?.firstName ?? ''), 'application/pdf');
  const id = ses.recordId ?? newId();
  const rec: ApplicationRecord = {
    id, draft: d, payer: { ...s.payer }, parentId: !child || child.otherParentUnknown ? null : child.otherParentId, childBirthDate: child ? birthDateOf(child.identity) : null,
    childName: child ? `${child.firstName} ${child.lastName}`.trim() : '', answers, createdAt: new Date().toISOString(),
    // Wniosek poprawiony w innej karcie nie może znów zacząć się liczyć.
    replacedBy: app.store.get().applications.find((r) => r.id === id)?.replacedBy ?? null,
  };
  if (!app.save((x) => ({ ...saveRecord(x, rec, ses.corrects), ...remembered(x, d, !!ses.payer) }))) {
    app.notify(tr('PDF się pobrał, ale wniosek nie trafił do historii, bo dane zmieniły się w innej karcie. Pobierz PDF jeszcze raz.'));
    return 'conflict';
  }
  // Ktoś mógł w tym czasie zacząć inny wniosek; jego sesji nie ruszamy.
  if (app.session?.id === ses.id) app.setSession({ ...app.session, recordId: id, touched: false });
  else app.notify(tr('PDF się pobrał, a wniosek jest w historii.'));
  void navigator.storage?.persist?.();
  return 'done';
}
export async function downloadAgain(app: App, r: ApplicationRecord): Promise<void> {
  try {
    const { pdf, warnings } = await makePdf(r.answers);
    download(pdf as Uint8Array<ArrayBuffer>, fileName(firstDay(r.draft), r.childName.split(' ')[0] ?? ''), 'application/pdf');
    if (warnings.length) app.notify(warnings.map((w) => w.message).join(' '));
  } catch { app.notify(tr('Nie udało się utworzyć PDF.')); }
}
