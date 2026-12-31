const PREFIX = '#/wczytaj/', KEY = 'z15.link';
/** Dane idą po znaku #, którego przeglądarka nie wysyła do serwera. */
export const linkFor = (code: string) => `${location.origin}${location.pathname}${PREFIX}${code}`;
let memory: string | null = null;
/** Zabiera dane z adresu, żeby nie zostały w pasku ani w historii. Przeżywają odświeżenie strony, np. przy zmianie języka. */
export function takeLink(): boolean {
  if (!location.hash.startsWith(PREFIX)) return false;
  memory = location.hash.slice(PREFIX.length);
  try { sessionStorage.setItem(KEY, memory); } catch { /* zostaje do odświeżenia */ }
  history.replaceState(null, '', '#/dane/kopia');
  return true;
}
export function pendingLink(): string | null { try { return memory ?? sessionStorage.getItem(KEY); } catch { return memory; } }
export function dropLink() { memory = null; try { sessionStorage.removeItem(KEY); } catch { /* nic */ } }
