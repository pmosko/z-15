import { button, choice, h, textField, tip } from '../dom';
import { TIPS } from '../tips';
import { draftOf, type FieldView } from './context';

export const periodView: FieldView = (c) => {
  const box = h('div', { className: 'periods' }), list = () => draftOf(c).periods;
  const starts = () => [...box.querySelectorAll<HTMLInputElement>('.dates .field:first-child input')];
  const draw = () => {
    const many = list().length > 1;
    box.replaceChildren(...list().map((p, i) => {
      const change = (o: Partial<typeof p>) => c.app.setDraft({ periods: list().map((x, j) => (j === i ? { ...x, ...o } : x)) });
      const from = textField('Pierwszy dzień', p.from, (v) => {
        const now = list()[i]!, follow = !now.to || now.to === now.from;
        change({ from: v, ...(follow ? { to: v } : {}) });
        if (follow) to.querySelector('input')!.value = v;
      }, { type: 'date', key: i ? undefined : 'period' });
      const to: HTMLElement = textField('Ostatni dzień', p.to, (v) => change({ to: v }), { type: 'date' });
      const zla = textField('Seria i numer zwolnienia', p.zla, (v) => change({ zla: v }), { hint: 'Nieobowiązkowe, zwykle jest w aplikacji IKP' });
      const more = tip(button('+ Dodaj numer zwolnienia', () => { zla.hidden = false; more.hidden = true; zla.querySelector('input')!.focus(); }, 'btn quiet'), TIPS.zla);
      zla.hidden = !p.zla; more.hidden = !!p.zla;
      const remove = many && button('✕ Usuń', () => {
        c.app.setDraft({ periods: list().filter((_, j) => j !== i) }); draw();
        starts()[Math.min(i, list().length - 1)]?.focus();
      }, 'btn quiet danger');
      if (remove) remove.setAttribute('aria-label', `Usuń okres ${i + 1}`);
      return h('div', many ? { className: 'period many', role: 'group', 'aria-label': `Okres ${i + 1}` } : { className: 'period' },
        remove && h('div', { className: 'actions between' }, h('strong', {}, `Okres ${i + 1}`), remove), h('div', { className: 'dates' }, from, to), more, zla);
    }), tip(button('+ Dodaj kolejny okres', () => { c.app.setDraft({ periods: [...list(), { from: '', to: '', zla: '' }] }); draw(); starts().at(-1)?.focus(); }, 'btn add'), TIPS.period));
  };
  draw();
  return [box, choice('Dlaczego?', [['sick', 'Dziecko jest chore, mam zwolnienie'], ['healthy', 'Dziecko jest zdrowe, ale np. zamknięto przedszkole lub szkołę']], draftOf(c).kind, (v) => c.app.setDraft({ kind: v }), h('small', {}, 'To nie trafia na druk. Zależy od tego, które limity obowiązują.')).el];
};
