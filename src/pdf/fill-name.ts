import type { IsoDate } from '../domain/types';
export function fileName(firstDay: IsoDate, firstName: string): string {
  const name = firstName.replaceAll('ł', 'l').replaceAll('Ł', 'L').normalize('NFD').replace(/\p{M}/gu, '').toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '');
  return `${[firstDay.replaceAll('-', ''), 'Z-15', name].filter(Boolean).join('_')}.pdf`;
}
