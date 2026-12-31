import type { GroupId } from '../groups';
import { addressView } from './address';
import { dateView, disabilityView, householdView, notesView, parentCareView, payerChangeView, sharedView } from './answers';
import { tr } from '../../i18n';
import { h } from '../dom';
import { draftOf, type FieldView } from './context';
import { rel1View, rel2View, spouseView } from './extra';
import { payerView } from './payer';
import { accountView, childView, meView, parentView } from './people';
import { periodView } from './period';

export type { FieldContext, FieldView } from './context';
/** Przy innej osobie te części druku zostają puste. Klik w nie mówi dlaczego. */
const childOnly = (view: FieldView): FieldView => (c) => (!c.data && draftOf(c).kind === 'relative' ? [h('p', {}, tr('Ta część druku dotyczy tylko opieki nad dzieckiem, więc zostaje pusta.'))] : view(c));
export const VIEWS: Record<GroupId, FieldView> = {
  me: meView, address: addressView, payer: payerView, account: accountView, period: periodView, child: childView, disability: childOnly(disabilityView), household: householdView, shared: sharedView,
  payerChange: payerChangeView, parent: childOnly(parentView), parentCare: childOnly(parentCareView), spouse: spouseView, rel1: rel1View, rel2: rel2View, notes: notesView, date: dateView,
};
