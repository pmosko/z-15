import { formatPl } from '../domain/dates';
declare const __BUILD__: { version: string; date: string; repo: string };
export const VERSION = { name: `v${__BUILD__.version}`, date: formatPl(__BUILD__.date) };
/** Wydanie z listą zmian. Zakłada je pages.yml po publikacji strony. */
export const releaseUrl = `https://github.com/${__BUILD__.repo}/releases/tag/${VERSION.name}`;
