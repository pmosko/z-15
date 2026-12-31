import { tr } from '../i18n';
export const TIPS = {
  zla: tr('Seria i numer e-zwolnienia dziecka, np. z aplikacji mojeIKP. Druk prosi o niego tylko, „jeśli pamiętasz”.'),
  period: tr('Gdy opieka miała przerwę, np. 4–5 i 11 stycznia. Wszystkie okresy trafią na jeden wniosek.'),
  restart: tr('Czyści dni i odpowiedzi z tego wniosku. Zapyta, zanim coś usunie.'),
  reuse: tr('Nowy wniosek z tymi samymi odpowiedziami. Dni podasz od nowa.'),
  correct: tr('Poprawiony wniosek zastąpi ten, a dni policzą się raz.'),
  pdf: tr('Pobiera ten sam plik jeszcze raz, bez zmian.'),
  remove: tr('Usuwa wniosek z historii. Jego dni przestaną się liczyć.'),
  profile: tr('Osoba zostaje w danych jako rodzic, a dni z jej wniosków w historii. Znikną jej adres, konto i pracodawca.'),
  days: tr('Dni drugiego rodzica, innych krewnych albo Twoje sprzed używania tej strony.'),
} as const;
