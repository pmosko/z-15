// Zmyślone numery z poprawną sumą kontrolną.
const sum = (d: string, w: number[]) => w.reduce((s, x, i) => s + x * Number(d[i]), 0);
export function makePesel(birth: string, serial = '1234'): string {
  const [y, m, d] = birth.split('-') as [string, string, string];
  const shift = { 18: 80, 19: 0, 20: 20, 21: 40, 22: 60 }[Number(y.slice(0, 2)) as 19]!;
  const b = y.slice(2) + String(Number(m) + shift).padStart(2, '0') + d + serial;
  return b + ((10 - (sum(b, [1, 3, 7, 9, 1, 3, 7, 9, 1, 3]) % 10)) % 10);
}
export function makeNip(nine: string): string {
  const c = sum(nine, [6, 5, 7, 2, 3, 4, 5, 6, 7]) % 11;
  if (c === 10) throw new Error('inny rdzeń');
  return nine + c;
}
export const makeRegon9 = (e: string) => e + ((sum(e, [8, 9, 2, 3, 4, 5, 6, 7]) % 11) % 10);
export const makeRegon14 = (t: string) => t + ((sum(t, [2, 4, 8, 5, 0, 9, 7, 3, 6, 1, 2, 4, 8]) % 11) % 10);
export function makeNrb(bban24: string): string {
  const c = 98n - (BigInt(bban24 + '252100') % 97n);
  return String(c).padStart(2, '0') + bban24;
}
export const breakLast = (s: string) => s.slice(0, -1) + ((Number(s.at(-1)) + 1) % 10);
