import { tr } from '../i18n';
export const TIPS = {
  zla: tr('Seria i numer e-zwolnienia, np. z aplikacji mojeIKP. Nie musisz ich podawać, bo druk prosi o nie, „jeśli pamiętasz”.'),
  period: tr('Gdy opieka miała przerwę, np. 4–5 i 11 stycznia. Wszystkie okresy trafią na jeden wniosek.'),
  restart: tr('Usuwa dni i odpowiedzi z tego wniosku. Najpierw poprosimy o potwierdzenie.'),
  reuse: tr('Nowy wniosek z tymi samymi odpowiedziami. Dni podasz od nowa.'),
  correct: tr('Poprawiony wniosek zastąpi ten, a dni policzą się raz.'),
  pdf: tr('Pobiera ten sam plik jeszcze raz, bez zmian.'),
  remove: tr('Usuwa wniosek z „Dni opieki”. Jego dni przestaną się liczyć.'),
  profile: tr('Osoba zostaje w danych jako rodzic, a dni z jej wniosków w „Dniach opieki”. Znikną jej adres, konto i pracodawca.'),
} as const;
