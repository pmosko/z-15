import { button, choice, h, textField } from '../dom';
import { draftOf, type FieldView } from './context';

export const periodView: FieldView = (c) => {
  const box = h('div', { className: 'periods' }), list = () => draftOf(c).periods;
  const draw = () => {
    box.replaceChildren(...list().map((p, i) => {
      const n = list().length > 1 ? ` (${i + 1})` : '', change = (o: Partial<typeof p>) => c.app.setDraft({ periods: list().map((x, j) => (j === i ? { ...x, ...o } : x)) });
      const from = textField(`Pierwszy dzień${n}`, p.from, (v) => {
        const now = list()[i]!, follow = !now.to || now.to === now.from;
        change({ from: v, ...(follow ? { to: v } : {}) });
        if (follow) to.querySelector('input')!.value = v;
      }, { type: 'date', key: i ? undefined : 'period' });
      const to: HTMLElement = textField(`Ostatni dzień${n}`, p.to, (v) => change({ to: v }), { type: 'date' });
      return h('div', { className: 'grid period' }, from, to, textField(`Seria i numer zwolnienia${n}`, p.zla, (v) => change({ zla: v }), { hint: 'Nieobowiązkowe, zwykle jest w aplikacji IKP' }),
        list().length > 1 && button('Usuń okres', () => { c.app.setDraft({ periods: list().filter((_, j) => j !== i) }); draw(); }, 'btn quiet'));
    }), button('+ Kolejny okres', () => { c.app.setDraft({ periods: [...list(), { from: '', to: '', zla: '' }] }); draw(); box.querySelectorAll<HTMLInputElement>('input[type=date]')[2 * (list().length - 1)]?.focus(); }, 'btn quiet'));
  };
  draw();
  return [box, choice('Dlaczego?', [['sick', 'Dziecko jest chore, mam zwolnienie'], ['healthy', 'Dziecko jest zdrowe, ale np. zamknięto przedszkole lub szkołę']], draftOf(c).kind, (v) => c.app.setDraft({ kind: v }), h('small', {}, 'To nie trafia na druk. Zależy od tego, które limity obowiązują.')).el];
};
