import { language } from '../i18n';
import { VERSION, repoUrl } from './version';

/** Link do formularza Google ze słowem WERSJA w miejscu odpowiedzi (docs/zgloszenia.md). Pusty: zgłoszenia idą na GitHub. */
export const REPORT_FORM: string = '';
/** `screen` to adres ekranu z hashOf, w którym nigdy nie ma danych. */
export const reportUrl = (screen: string, form = REPORT_FORM): string =>
  form ? form.replace('WERSJA', encodeURIComponent(`${VERSION.name}, ${screen}, ${language()}`)) : `${repoUrl}/issues/new`;
