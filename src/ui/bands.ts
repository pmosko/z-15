import type { GroupId } from './groups';

/** Dół i góra każdej części druku w punktach PDF, razem z podpisami pod polami. Krawędź nie przecina żadnego napisu; pilnuje tego test. */
export const BANDS: Record<GroupId, [number, number]> = {
  me: [250.2, 413.1],
  address: [63.2, 249.7],
  payer: [571.5, 731.4],
  account: [475.9, 519.7],
  period: [368.9, 424.8],
  child: [122.3, 317.8],
  disability: [70.7, 109.5],
  household: [653.1, 727.8],
  shared: [625.6, 653.1],
  payerChange: [444.7, 625.6],
  parent: [208.1, 396.3],
  parentCare: [53.9, 208.1],
  spouse: [390.2, 723.8],
  rel1: [120.8, 307.0],
  rel2: [393.1, 713.5],
  notes: [267.5, 352.8],
  date: [129.5, 166.9],
};
