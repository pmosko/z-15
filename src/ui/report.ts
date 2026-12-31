import { language } from '../i18n';
import { VERSION, repoUrl } from './version';

const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLScPERHDbPbNSToHnl__LCJ7GdJ1MC6dBPbzOtGm2Tk7t0kQrA/viewform?usp=pp_url&entry.333480989=WERSJA';
/** Formularz Google (docs/zgloszenia.md). Zgłoszenia z kopii repozytorium idą na jej GitHuba, a nie do autora. */
export const REPORT_FORM: string = repoUrl.endsWith('/pmosko/z-15') ? FORM : '';
/** `screen` to adres ekranu z hashOf, w którym nigdy nie ma danych. */
export const reportUrl = (screen: string, form = REPORT_FORM): string =>
  form ? form.replace('WERSJA', encodeURIComponent(`${VERSION.name}, ${screen}, ${language()}`)) : `${repoUrl}/issues/new`;
