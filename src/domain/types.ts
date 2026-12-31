export type IsoDate = string; // RRRR-MM-DD
export type YesNo = 'yes' | 'no';
export type Row = 'a' | 'b' | 'c';
export type RowDays = Record<Row, number>;
/** 'relative': chory członek rodziny, który nie jest dzieckiem w rozumieniu ustawy. */
export type CareKind = 'sick' | 'healthy' | 'relative';

export interface Period { from: IsoDate; to: IsoDate; zla: string }
export interface Identity { pesel: string; birthDate: IsoDate | ''; document: string }
export interface Person { id: string; firstName: string; lastName: string; identity: Identity }
export interface Address { street: string; house: string; flat: string; postcode: string; city: string; country: string }
export interface Applicant extends Person {
  address: Address; phone: string; account: string;
  marital: 'single' | 'married' | null;
  spouseId: string | null; // osoba z `parents`; null przy małżeństwie = ktoś spoza listy
}
/** Osoba pod opieką: dziecko albo, gdy `relative`, ktoś inny z rodziny. */
export interface Child extends Person {
  relative?: true;
  relationship: string; sharedHousehold: boolean;
  otherParentId: string | null; otherParentUnknown: boolean;
  lastDisabilityAnswer: YesNo | null;
  /** Ostatnia odpowiedź o domowniku; brak w starszych danych. */
  lastHouseholdAnswer?: YesNo | null;
}
export interface Payer { nip: string; regon: string; pesel: string; document: string; name: string }

/** Gotowe wpisy na druk; klucze z pola-z15.json. */
export type FieldKey = string;
export interface FormAnswers { text: Record<FieldKey, string>; checks: FieldKey[] }

/** Małżonek spoza rodziców i inni krewni: klucze spouse.*, rel1.*, rel2.*. Daty jako RRRR-MM-DD. */
export interface Extra { text: Record<FieldKey, string>; checks: FieldKey[] }

export interface Draft {
  childId: string; periods: Period[]; kind: CareKind; date: IsoDate;
  // null w shared, payerChange, previousPayerDays, parentReceived i parentDays = wylicz z danych
  household: YesNo | null; householdDays: string;
  shared: YesNo | null;
  payerChange: 'unchanged' | 'no' | 'yes' | null; previousPayerDays: RowDays | null;
  disability: YesNo | null;
  parentReceived: YesNo | null; parentDays: RowDays | null;
  notes: string;
  /** Miejscowość przy podpisie; brak = ta z adresu. */
  place?: string;
  /** Części druku wypełnione wprost; brak = nic nie wpisano. */
  extra?: Extra;
}
/** `draft` zostaje taki, jak go wypełniono: null nadal znaczy „wylicz”. To, co poszło na druk, jest w `answers`. */
export interface ApplicationRecord {
  id: string; draft: Draft; payer: Payer; childBirthDate: IsoDate | null; childName: string;
  parentId?: string | null; // drugi rodzic w chwili składania
  answers: FormAnswers; createdAt: string; replacedBy: string | null;
}
export interface ManualEntry {
  id: string; who: 'me' | 'parent' | 'other'; personId: string | null; childId: string | null; label: string; year: number;
  days: RowDays;                      // używane, gdy nie ma okresu
  period: Period | null; row: Row;    // okres w całości w jednym wierszu
  lastDay: IsoDate | null; atPreviousPayer: boolean;
}
export interface SavedPayer extends Payer { payerChange?: State['payerChange'] }
/** To, co należy do osoby, gdy wniosek składa ktoś inny z rodziny. Imię i numery leżą wtedy w `parents`. */
export interface Profile extends Omit<Applicant, keyof Person> {
  id: string; payer: Payer; otherPayers?: SavedPayer[]; payerChange: State['payerChange']; applications: ApplicationRecord[];
  children: Record<string, ChildLink>;
}
export type ChildLink = Pick<Child, 'relationship' | 'sharedHousehold' | 'otherParentId' | 'otherParentUnknown'>;
export interface State {
  /** 2, gdy są `profiles` albo `otherPayers`: starsza strona zgubiłaby je przy zapisie. */
  version: 1 | 2; applicant: Applicant; payer: Payer; parents: Person[]; children: Child[];
  applications: ApplicationRecord[]; manual: ManualEntry[];
  payerChange: { year: number; answer: 'no' | 'yes' } | null;
  profiles?: Profile[];
  /** Pozostali obecni pracodawcy; `payer` to ten wybrany. */
  otherPayers?: SavedPayer[];
}
export interface Used { rows: RowDays; total: number } // total = różne dni, może być < sumy wierszy
export interface Usage { me: Used; parent: Used; other: Used; all: Used }

export interface Warning { code: string; level: 'warning' | 'info'; field: FieldKey | null; message: string }
