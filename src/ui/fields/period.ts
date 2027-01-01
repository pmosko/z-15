import { tr } from '../../i18n';
import templateUrl from '../../assets/z15.pdf?url';
import { button, choice, h, link, outside, setDate, textField, tip } from '../dom';
import { TIPS } from '../tips';
import { draftOf, type FieldView } from './context';

export const daysView: FieldView = (c) => {
  const box = h('div', { className: 'periods' }), list = () => draftOf(c).periods;
  const starts = () => [...box.querySelectorAll<HTMLInputElement>('.dates .field:first-child input')];
  const draw = () => {
    const many = list().length > 1;
    box.replaceChildren(...list().map((p, i) => {
      const change = (o: Partial<typeof p>) => c.app.setDraft({ periods: list().map((x, j) => (j === i ? { ...x, ...o } : x)) });
      const from = textField(tr('Pierwszy dzień'), p.from, (v) => {
        const now = list()[i]!, follow = !now.to || now.to === now.from;
        change({ from: v, ...(follow ? { to: v } : {}) });
        if (follow) setDate(to, v);
      }, { type: 'date', key: i ? undefined : 'period' });
      const to: HTMLElement = textField(tr('Ostatni dzień'), p.to, (v) => change({ to: v }), { type: 'date' });
      const zla = textField(tr('Seria i numer zwolnienia'), p.zla, (v) => change({ zla: v }), { hint: tr('Nieobowiązkowe. Znajdziesz go w aplikacji mojeIKP, na pacjent.gov.pl albo na zus.pl') });
      const more = tip(button(tr('+ Dodaj numer zwolnienia'), () => { zla.hidden = false; more.hidden = true; zla.querySelector('input')!.focus(); }, 'btn quiet'), TIPS.zla);
      zla.hidden = !p.zla; more.hidden = !!p.zla;
      const remove = many && button(tr('✕ Usuń'), () => {
        c.app.setDraft({ periods: list().filter((_, j) => j !== i) }); draw();
        starts()[Math.min(i, list().length - 1)]?.focus();
      }, 'btn quiet danger');
      if (remove) remove.setAttribute('aria-label', tr`Usuń okres ${i + 1}`);
      return h('div', many ? { className: 'period many', role: 'group', 'aria-label': tr`Okres ${i + 1}` } : { className: 'period' },
        remove && h('div', { className: 'actions between' }, h('strong', {}, tr`Okres ${i + 1}`), remove), h('div', { className: 'dates' }, from, to), more, zla);
    }), tip(button(tr('+ Dodaj kolejny okres'), () => { c.app.setDraft({ periods: [...list(), { from: '', to: '', zla: '' }] }); draw(); starts().at(-1)?.focus(); }, 'btn add'), TIPS.period));
  };
  draw();
  return [box];
};
const KIND: [string, string][] = [['sick', tr('Dziecko jest chore, mam zwolnienie')], ['healthy', tr('Dziecko jest zdrowe, ale np. zamknięto przedszkole lub szkołę')]];
const healthyHint = () => h('small', {}, tr('To nie trafia na druk, ale od tego zależy, które limity obowiązują.'));
/** Dni razem z powodem: przy kolejnym wniosku i w okienku na druku. */
export const periodView: FieldView = (c) => (draftOf(c).kind === 'relative' ? daysView(c)
  : [...daysView(c), choice(tr('Powód opieki'), KIND, draftOf(c).kind === 'healthy' ? 'healthy' : 'sick', (v) => c.app.setDraft({ kind: v as 'sick' | 'healthy' }), healthyHint()).el]);
/** Jedyny przypadek, którego strona nie wypełni. Ta sama informacja w kreatorze i na druku. */
export const newbornNote = (): HTMLElement[] => [h('p', {}, tr('To dodatkowy zasiłek: osobne 56 dni poza wspólnym limitem, z innymi załącznikami. Tego wniosku strona nie wypełni, więc użyj pustego druku ZUS.')),
  h('p', {}, outside(tr('Otwórz cały druk ZUS (PDF)'), templateUrl), ' · ', link(tr('Kiedy przysługuje'), '#/pomoc/pelny-druk'))];
/** Osobne pytanie kreatora. Tu też wychodzi na jaw jedyny przypadek, którego nie obsługujemy. */
export const reasonView: FieldView = (c) => {
  const ses = () => c.app.session!, stop = h('div', { role: 'status' });
  const see = () => stop.replaceChildren(...(ses().special ? [h('div', { className: 'note' }, ...newbornNote())] : []));
  see();
  return [choice(tr('Powód opieki'), [...KIND, ['newborn', tr('Noworodek do 8 tygodni, którym jego mama nie może się zająć, np. jest w szpitalu')]], ses().special ? 'newborn' : draftOf(c).kind === 'healthy' ? 'healthy' : 'sick', (v) => {
    c.app.setSession({ ...ses(), special: v === 'newborn' }); c.app.setDraft({ kind: v === 'healthy' ? 'healthy' : 'sick' }); see();
  }, h('small', {}, tr('Zdrowe dziecko wybierz też wtedy, gdy choruje jego niania albo gdy drugi rodzic, który się nim zajmuje, choruje, rodzi lub jest w szpitalu.'))).el, stop];
};
