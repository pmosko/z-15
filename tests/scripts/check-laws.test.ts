import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { answersCiting, linked, plan, report } from '../../scripts/check-laws.mjs';
import { ENTRIES } from '../../src/help/index';

const real = JSON.parse(readFileSync('scripts/laws.json', 'utf8')), index = readFileSync('src/help/index.ts', 'utf8'), words = readFileSync('src/help/pl.ts', 'utf8');
const laws = { 'DU/1999/636': { name: 'ustawa zasiłkowa', cited: 'ustawy zasiłkowej', ignore: [], known: { 'DU/2026/1123': 'notatka' } } };
const act = (changes: { id: string; date?: string }[], more = {}, inForce = 'IN_FORCE') => ({ 'DU/1999/636': { inForce, references: { 'Akty zmieniające': changes, ...more } } });
type Found = { id: string; type: string; title: string };
const NEW = 'Zmiana prawa: ustawa zasiłkowa, Dz.U. 2027 poz. 50', SOON = 'Wkrótce w życie: ustawa zasiłkowa, Dz.U. 2026 poz. 1123';

describe('H-49 zmiany w ustawach', () => {
  test('nowa nowelizacja daje jedno zgłoszenie, a znana żadnego', () => {
    const a = act([{ id: 'DU/2026/1123', date: '2028-01-01' }, { id: 'DU/2027/50', date: '2027-06-01' }, { id: 'DU/2025/1083', date: '2026-01-01' }]);
    expect(plan(laws, a, [], '2027-02-01')).toMatchObject([{ type: 'new', title: NEW, date: '2027-06-01' }]); expect(plan(laws, a, [NEW], '2027-02-01')).toEqual([]);
  });
  test('przypomnienie 30 dni przed, raz i nie razem z pierwszym zgłoszeniem', () => {
    const a = act([{ id: 'DU/2026/1123', date: '2028-01-01' }]), at = (day: string, titles: string[] = []) => plan(laws, a, titles, day).map((x: Found) => x.title);
    expect(at('2027-12-01')).toEqual([]); expect(at('2027-12-02')).toEqual([SOON]); expect(at('2028-01-01')).toEqual([SOON]); expect(at('2028-01-02')).toEqual([]); expect(at('2027-12-20', [SOON])).toEqual([]);
    expect(plan(laws, act([{ id: 'DU/2027/50', date: '2027-02-10' }]), [], '2027-02-01').map((x: Found) => x.type)).toEqual(['new']);
    expect(plan(laws, act([{ id: 'DU/2027/50', date: '2027-02-10' }]), [NEW], '2027-02-01').map((x: Found) => x.type)).toEqual(['soon']);
  });
  test('tekst jednolity, rozporządzenie i nieznany wykaz też się liczą; Monitor Polski i własne skutki aktu nie', () => {
    const a = act([], { 'Inf. o tekście jednolitym': [{ id: 'DU/2027/1' }], 'Akty wykonawcze': [{ id: 'DU/2027/2' }, { id: 'MP/2027/3' }], 'Coś nowego': [{ id: 'DU/2027/4' }], 'Akty zmienione': [{ id: 'DU/2027/5' }] });
    expect(linked(a['DU/1999/636']).map((x: Found) => x.id)).toEqual(['DU/2027/1', 'DU/2027/2', 'DU/2027/4']); expect(linked(a['DU/1999/636'], ['Akty wykonawcze'])).toHaveLength(2);
  });
  test('uchylenie aktu jest zgłaszane, a inny kształt odpowiedzi to błąd, nie cisza', () => {
    expect(plan(laws, act([], {}, 'NOT_IN_FORCE'), [], '2027-02-01').map((x: Found) => x.type)).toEqual(['ended']);
    for (const bad of [{}, null, { inForce: 'IN_FORCE' }, { inForce: 'IN_FORCE', references: { 'Akty zmieniające': 'x' } }]) expect(() => linked(bad)).toThrow('inny kształt');
  });
  test('zgłoszenie wymienia dokładnie te odpowiedzi, które powołują się na akt', () => {
    for (const law of Object.values<{ cited: string }>(real)) {
      const ids = answersCiting(law.cited, index, words).map((a: { id: string }) => a.id); expect(ids).toEqual(ENTRIES.filter((e) => new RegExp(law.cited).test(e.source ?? '')).map((e) => e.id)); expect(ids.length).toBeGreaterThan(0);
    }
    const [x] = plan(real, { ...act([{ id: 'DU/2026/1123', date: '2028-01-01' }]), 'DU/2026/1316': act([])['DU/1999/636'], 'DU/1964/93': act([])['DU/1999/636'] }, [], '2027-12-10'), law = real['DU/1999/636'];
    const text = report(x!, law, 'Ustawa o zmianie', answersCiting(law.cited, index, words));
    for (const t of ['01.01.2028', 'DU/2026/1123/text.pdf', 'punkt opieki dziennej', 'Zamknęli przedszkole, żłobek lub szkołę. Czy dostanę zasiłek?', 'scripts/laws.json']) expect(text).toContain(t);
  });
});
