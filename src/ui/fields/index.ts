import type { GroupId } from '../groups';
import { addressView } from './address';
import { dateView, disabilityView, householdView, notesView, parentCareView, payerChangeView, sharedView } from './answers';
import type { FieldView } from './context';
import { rel1View, rel2View, spouseView } from './extra';
import { payerView } from './payer';
import { accountView, childView, meView, parentView } from './people';
import { periodView } from './period';

export type { FieldContext, FieldView } from './context';
export const VIEWS: Record<GroupId, FieldView> = {
  me: meView, address: addressView, payer: payerView, account: accountView, period: periodView, child: childView, disability: disabilityView, household: householdView, shared: sharedView,
  payerChange: payerChangeView, parent: parentView, parentCare: parentCareView, spouse: spouseView, rel1: rel1View, rel2: rel2View, notes: notesView, date: dateView,
};
