export type IsoDate = string; // RRRR-MM-DD
export type YesNo = 'yes' | 'no';
export type Row = 'a' | 'b' | 'c';
export type RowDays = Record<Row, number>;
export type CareKind = 'sick' | 'healthy';

export interface Period { from: IsoDate; to: IsoDate; zla: string }
export interface Identity { pesel: string; birthDate: IsoDate | ''; document: string }
export interface Person { id: string; firstName: string; lastName: string; identity: Identity }
export interface Address { street: string; house: string; flat: string; postcode: string; city: string; country: string }
export interface Applicant extends Person {
  address: Address; phone: string; account: string;
  marital: 'single' | 'married' | null;
  spouseId: string | null; // osoba z `parents`; null przy małżeństwie = ktoś spoza listy
}
export interface Child extends Person {
  relationship: string; sharedHousehold: boolean;
  otherParentId: string | null; otherParentUnknown: boolean;
  lastDisabilityAnswer: YesNo | null;
}
export interface Payer { nip: string; regon: string; pesel: string; document: string; name: string }
