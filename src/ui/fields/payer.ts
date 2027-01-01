import { tr } from '../../i18n';
import type { Payer } from '../../domain/types';
import { choice, h, numberField, textField } from '../dom';
import { judgeNip, judgePesel, judgeRegon } from '../judge';
import { companySearch } from './companySearch';
import { payerNow, type FieldView } from './context';

const KINDS = [['nip', 'NIP'], ['regon', 'REGON'], ['pesel', 'PESEL'], ['document', tr('Dokument')]] as const;
type Kind = (typeof KINDS)[number][0];
export const PAYER_NOTE = tr('Na druku pracodawca nazywa się „płatnik składek”.');

export const payerView: FieldView = (c) => {
  const edit = (o: Partial<Payer>) => {
    const { app } = c;
    // Poprawiany wniosek zostaje u pracodawcy, u którego był złożony.
    if (!c.data && app.session?.payer) { app.setSession({ ...app.session, touched: true, payer: { ...app.session.payer, ...o } }); return; }
    app.save((s) => ({ ...s, payer: { ...s.payer, ...o } }));
  };
  const p = payerNow(c), box = h('div', { className: 'field' });
  let kind: Kind = KINDS.find(([k]) => p[k])?.[0] ?? 'nip';
  const draw = () => {
    const value = payerNow(c)[kind], key = `payer.${kind}`, commit = (v: string) => edit({ [kind]: v });
    box.replaceChildren(kind === 'document' ? textField(tr('Rodzaj, seria i numer dokumentu'), value, commit, { key })
      : numberField(tr`${KINDS.find(([k]) => k === kind)![1]} pracodawcy`, value, { nip: [3, 3, 2, 2], regon: [14], pesel: [11] }[kind], commit, { key, judge: { nip: judgeNip, regon: judgeRegon, pesel: judgePesel }[kind], hint: kind === 'nip' ? tr('Jest na umowie i na pasku wypłaty') : undefined }));
  };
  draw();
  const name = textField(tr('Nazwa pracodawcy'), p.name, (v) => edit({ name: v }), { wide: true, key: 'payer.name', hint: tr('Pełna nazwa firmy albo imię i nazwisko') });
  const pick = choice<Kind>(tr('Jaki numer pracodawcy podasz?'), [...KINDS] as [Kind, string][], kind, (v) => { kind = v; edit({ nip: '', regon: '', pesel: '', document: '', [v]: payerNow(c)[v] }); draw(); }, h('small', {}, tr('Zwykle NIP. Inny numer wybierz tylko wtedy, gdy pracodawca nie ma NIP-u.')));
  const found = companySearch((x) => {
    kind = 'nip'; pick.set('nip'); edit({ name: x.name, nip: x.nip, regon: '', pesel: '', document: '' }); name.querySelector('input')!.value = x.name; draw();
    if (!x.nip) box.querySelector('input')!.focus();
  });
  return [h('p', { className: 'lead' }, PAYER_NOTE), found, name, pick.el, box];
};
