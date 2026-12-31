import { draw } from './icons';

/** Gęstszy kod telefon czyta z ekranu coraz gorzej. */
export const MAX_QR = 1700;
/** Czarne na białym także w ciemnym motywie, bo odwrócony kod nie każdy aparat przeczyta. */
export async function qrCode(text: string, name: string): Promise<SVGElement> {
  const { encode } = await import('uqr'), { size, data } = encode(text, { ecc: 'L', border: 4 });
  const d = data.flatMap((row, y) => row.flatMap((on, x) => (on ? [`M${x} ${y}h1v1h-1z`] : []))).join('');
  const svg = draw([['rect', { width: String(size), height: String(size), fill: '#ffffff' }], ['path', { d, fill: '#000000' }]], `0 0 ${size} ${size}`);
  svg.classList.add('qr'); svg.setAttribute('role', 'img'); svg.removeAttribute('aria-hidden'); svg.setAttribute('aria-label', name); svg.setAttribute('shape-rendering', 'crispEdges');
  return svg;
}
