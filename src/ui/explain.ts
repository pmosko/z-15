import { ENTRIES, entryFor, loadHelp } from '../help';
import { language, tr } from '../i18n';
import { showDialog } from './dialog';
import { button, h } from './dom';
import { answer } from './helpSearch';

let busy = false;
/** Odpowiedź z pomocy w okienku na wierzchu, więc nikt nie wychodzi z wniosku. Jedna naraz, także przy dwukliku. */
async function explain(id: string, from: HTMLElement): Promise<void> {
  if (busy) return;
  busy = true;
  const words = await loadHelp(language()).catch(() => null), e = ENTRIES.find((x) => x.id === id)!, w = words?.[id];
  // W czasie wczytywania ktoś mógł już przejść dalej.
  if (!from.isConnected) { busy = false; return; }
  const d = h('dialog', { className: 'ask why-box', 'aria-labelledby': 'why-title' }, h('div', { className: 'inner' }, h('h2', { id: 'why-title' }, w?.q ?? tr('Dlaczego?')), ...(w ? answer(e, w) : [h('p', {}, tr('Nie udało się wczytać odpowiedzi. Odśwież stronę.'))]),
    h('div', { className: 'actions' }, button(tr('Zamknij'), () => d.close(), 'btn primary'))));
  showDialog(d, () => { busy = false; (from.isConnected ? from : document.querySelector<HTMLElement>(`[data-why="${id}"]`))?.focus({ preventScroll: true }); });
}
/** Przycisk „Dlaczego?” albo null, gdy ostrzeżenie tłumaczy się samo. */
export function whyButton(code: string, message: string): HTMLButtonElement | null {
  const id = entryFor(code);
  if (!id) return null;
  const b = h('button', { type: 'button', className: 'why', 'data-why': id, 'aria-label': tr`Dlaczego? ${message}`, onclick: () => void explain(id, b) }, tr('Dlaczego?'));
  return b;
}
