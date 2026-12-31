import { formatPl } from '../domain/dates';
declare const __BUILD__: { version: string; date: string; repo: string };
export const VERSION = { number: __BUILD__.version, name: `v${__BUILD__.version}`, date: formatPl(__BUILD__.date) };
/** Wydanie z listą zmian. Zakłada je pages.yml po publikacji strony. */
export const repoUrl = `https://github.com/${__BUILD__.repo}`;
export const releaseUrl = `${repoUrl}/releases/tag/${VERSION.name}`;
