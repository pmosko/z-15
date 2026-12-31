import { tr } from '../i18n';
import type { Warning } from '../domain/types';
import { careRules } from './care';
import { facts, type Context, type Validator } from './context';
import { dateRules } from './dates';
import { familyRules } from './family';
import { identityRules } from './identity';

export type { Context, Validator } from './context';
export const validators: Validator[] = [...identityRules, ...dateRules, ...careRules, ...familyRules];

/** Reguły tylko ostrzegają. Błąd jednej nie może zatrzymać pozostałych ani utworzenia PDF. */
export function runAll(rules: Validator[], c: Context): Warning[] {
  const f = facts(c);
  return rules.flatMap((rule) => {
    try { return rule(f); }
    catch (e) { console.error(e); return [{ code: 'internal', level: 'info' as const, field: null, message: tr('Jednego ze sprawdzeń nie udało się wykonać. Przejrzyj wniosek uważniej.') }]; }
  });
}
export const validate = (c: Context): Warning[] => runAll(validators, c);
