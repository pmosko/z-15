import type { ApplicationRecord, Child, Draft, ManualEntry, Period, State } from '../../src/domain/types';
import { makeNip, makeNrb, makePesel } from './ids';
export const NIP = makeNip('123456785');
export const NIP2 = makeNip('987654321');
export const ACCOUNT = makeNrb('101000000000123456789012');
export const PESEL = { me: makePesel('1990-05-17', '1111'), parent: makePesel('1991-08-02', '2222'), ola: makePesel('2021-06-01', '3332'), jan: makePesel('2019-02-03', '4443') };
export const noDays = () => ({ a: 0, b: 0, c: 0 });
export const child = (o: Partial<Child> = {}): Child => ({
  id: 'ola', firstName: 'Ola', lastName: 'Kowalska', identity: { pesel: PESEL.ola, birthDate: '', document: '' },
  relationship: 'córka', sharedHousehold: true, otherParentId: 'ewa', otherParentUnknown: false, lastDisabilityAnswer: 'no', lastHouseholdAnswer: 'no', ...o,
});
/** Wzór bazowy (WB) z docs/scenariusze.md. */
export const baseState = (o: Partial<State> = {}): State => ({
  version: 1,
  applicant: { id: 'me', firstName: 'Adam', lastName: 'Kowalski', identity: { pesel: PESEL.me, birthDate: '', document: '' },
    address: { street: 'Lipowa', house: '3', flat: '', postcode: '00-950', city: 'Warszawa', country: '' }, phone: '', account: ACCOUNT, marital: 'married', spouseId: 'ewa' },
  payer: { nip: NIP, regon: '', pesel: '', document: '', name: 'Firma Testowa sp. z o.o.' },
  parents: [{ id: 'ewa', firstName: 'Ewa', lastName: 'Kowalska', identity: { pesel: PESEL.parent, birthDate: '', document: '' } }],
  children: [child()], applications: [], manual: [], payerChange: null, ...o,
});
export const period = (from: string, to = from, zla = ''): Period => ({ from, to, zla });
export const draft = (o: Partial<Draft> = {}): Draft => ({
  childId: 'ola', periods: [period('2027-01-07')], kind: 'sick', date: '2027-01-07', household: 'no', householdDays: '', shared: 'no',
  payerChange: 'unchanged', previousPayerDays: null, disability: 'no', parentReceived: null, parentDays: null, notes: '', ...o,
});
let n = 0;
export const record = (d: Partial<Draft>, o: Partial<ApplicationRecord> = {}): ApplicationRecord => ({
  id: `r${++n}`, draft: draft(d), payer: baseState().payer, childBirthDate: '2021-06-01', childName: 'Ola Kowalska',
  answers: { text: {}, checks: [] }, createdAt: '2027-01-01T00:00:00.000Z', replacedBy: null, ...o,
});
export const manual = (o: Partial<ManualEntry>): ManualEntry => ({
  id: `m${++n}`, who: 'parent', personId: 'ewa', childId: null, label: '', year: 2027, days: noDays(), period: null, row: 'a', lastDay: null, atPreviousPayer: false, ...o,
});
