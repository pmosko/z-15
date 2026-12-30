import type { Payer } from '../../domain/types';
import { choice, h, textField } from '../dom';
import { payerNow, type FieldView } from './context';

const KINDS = [['nip', 'NIP'], ['regon', 'REGON'], ['pesel', 'PESEL'], ['document', 'Dokument']] as const;
type Kind = (typeof KINDS)[number][0];
export const PAYER_NOTE = 'Na druku pracodawca nazywa się „płatnik składek”.';

export const payerView: FieldView = (c) => {
  const edit = (o: Partial<Payer>) => {
    const { app } = c;
    // Poprawiany wniosek zostaje u pracodawcy, u którego był złożony.
    if (!c.data && app.session?.payer) { app.setSession({ ...app.session, touched: true, payer: { ...app.session.payer, ...o } }); return; }
    app.save((s) => ({ ...s, payer: { ...s.payer, ...o } }));
  };
  const p = payerNow(c), box = h('div', { className: 'field' });
  let kind: Kind = KINDS.find(([k]) => p[k])?.[0] ?? 'nip';
  const draw = () => box.replaceChildren(textField(kind === 'document' ? 'Rodzaj, seria i numer dokumentu' : `${KINDS.find(([k]) => k === kind)![1]} pracodawcy`, payerNow(c)[kind], (v) => edit({ [kind]: kind === 'document' ? v : v.replace(/\D/g, '') }), { inputMode: kind === 'document' ? undefined : 'numeric', key: `payer.${kind}`, hint: kind === 'nip' ? 'Jest na umowie i na pasku wypłaty' : undefined }));
  draw();
  const pick = choice<Kind>('Numer pracodawcy', [...KINDS] as [Kind, string][], kind, (v) => { kind = v; edit({ nip: '', regon: '', pesel: '', document: '', [v]: payerNow(c)[v] }); draw(); }, h('small', {}, 'Inny niż NIP tylko wtedy, gdy pracodawca go nie ma.'));
  return [h('p', { className: 'lead' }, PAYER_NOTE), textField('Nazwa pracodawcy', p.name, (v) => edit({ name: v }), { wide: true, key: 'payer.name', hint: 'Pełna nazwa firmy albo imię i nazwisko' }), pick.el, box];
};
