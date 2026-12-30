import { formatPl } from '../domain/dates';
declare const __BUILD__: { hash: string; date: string; repo: string };
export const VERSION = { hash: __BUILD__.hash.slice(0, 7), date: formatPl(__BUILD__.date) };
export const commitUrl = `https://github.com/${__BUILD__.repo}/commit/${__BUILD__.hash}`;
