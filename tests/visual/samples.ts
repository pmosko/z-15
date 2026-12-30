import { readFileSync } from 'node:fs';
import { buildAnswers } from '../../src/domain/answers';
import type { FormAnswers } from '../../src/domain/types';
import { FIELDS } from '../../src/pdf/fields';
import { fillForm } from '../../src/pdf/fill';
import { baseState, draft } from '../helpers/state';
const bytes = (p: string) => new Uint8Array(readFileSync(p));
export const samples: Record<string, () => FormAnswers> = {
  wzor: () => buildAnswers(baseState(), draft({ shared: null, payerChange: null })),
  pelny: () => ({
    text: Object.fromEntries(FIELDS.filter((f) => f.kind === 'text').map((f, i) => [f.key, f.maxLength ? String(12345678901234567890123456n + BigInt(i)).slice(0, f.maxLength) : f.labelLeft.toLocaleUpperCase('pl').slice(-26).trim() || 'ZAŻÓŁĆ GĘŚLĄ JAŹŃ'])),
    checks: FIELDS.filter((f) => f.kind === 'check').map((f) => f.key),
  }),
};
export const samplePdf = async (name: string) => (await fillForm(bytes('src/assets/z15.pdf'), bytes('src/assets/LiberationSans-Regular.ttf'), samples[name]!())).pdf;
