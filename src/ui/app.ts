import type { Draft, State } from '../domain/types';
import { todayLocal } from '../domain/dates';
import type { Store } from '../store/store';
import type { Route } from './router';
import type { Session } from './session';

export const ZUS_PAGE = 'https://www.zus.pl/-/oswiadczenie-zus-z-15';
/** Wspólny kontekst ekranów. */
export interface App {
  store: Store; session: Session | null;
  go(r: Route): void;
  /** Buduje bieżący ekran od nowa. */
  refresh(): void;
  notify(text: string): void;
  save(fn: (s: State) => State): boolean;
  /** Zmiana w szkicu wniosku; pierwsza zmiana otwiera sesję na dobre. */
  setDraft(o: Partial<Draft>): void;
  setSession(s: Session | null): void;
  /** Po zakończeniu edycji dni; true = zaczął się nowy wniosek. */
  settle(): boolean;
  /** Pyta o porzucenie niedokończonego wniosku; bez niego od razu „tak”. */
  abandon(): Promise<boolean | null>;
  /** Czy ta osoba ma odłożony, niedokończony wniosek. */
  waiting(id: string): boolean;
  /** Zamyka zaczęte wnioski wszystkich osób, np. po usunięciu danych. */
  forget(): void;
  /** „Zacznij od nowa”: porzuca wniosek, a w pierwszym także to, co wpisano po drodze. */
  restart(): void;
  /** Zaczyna nowy wniosek; przy niedokończonym najpierw pyta. */
  begin(s: Session, r: Route): void;
  /** Wywołuje `fn` po każdej zmianie danych lub szkicu, dopóki ekran jest otwarty. Zwraca odłączenie. */
  live(fn: () => void): () => void;
}
export const today = () => todayLocal(new Date());
/** Godzina do nazwy pliku, np. 1140. */
export const timeNow = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`; };
/** Ten sam warunek co w form.css: wąski ekran albo telefon trzymany poziomo. */
export const isPhone = () => matchMedia('(max-width: 719.98px), (max-height: 500px) and (pointer: coarse)').matches;
export const newId = () => crypto.randomUUID();
/** Zwykłe strony obok aplikacji, po jednej na język. */
export const GUIDE = { pl: './poradnik/', en: './en/', uk: './uk/' };
