import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, test } from 'vitest';

type Row = { title: string; text: string };
/** Skrypt działa w Google, więc tu podstawiamy tylko te usługi, których używa. */
function google({ broken = false, lists = [{ id: 'l1', title: 'Z-15: zgłoszenia' }] as { id: string; title: string }[] } = {}) {
  const tasks: { title: string; notes: string; list: string }[] = [], deleted: string[] = [];
  const box = vm.createContext({ Tasks: {
    Tasklists: { list: () => ({ items: lists }), insert: (l: { title: string }) => { const n = { id: 'nowa', ...l }; lists.push(n); return n; } },
    Tasks: { insert: (t: { title: string; notes: string }, list: string) => { if (broken) throw new Error('awaria'); tasks.push({ ...t, list }); } },
  } });
  vm.runInContext(readFileSync('scripts/zgloszenia.gs', 'utf8'), box);
  const send = (rows: Row[]) => (box.poZgloszeniu as (e: unknown) => void)({
    response: { getId: () => 'r1', getItemResponses: () => rows.map((r) => ({ getItem: () => ({ getTitle: () => r.title }), getResponse: () => r.text })) },
    source: { deleteResponse: (id: string) => deleted.push(id) },
  });
  return { tasks, deleted, lists, send, hide: box.zaslon as (s: string) => string };
}
const row = (text: string): Row => ({ title: 'Co się stało?', text });

describe('H-48 zgłoszenie z formularza', () => {
  test('staje się zadaniem, a odpowiedź znika z formularza', () => {
    const g = google(); g.send([row('Nie działa\nprzycisk'), { title: 'Wersja i ekran', text: 'v1.4.0, #/wniosek/4, pl' }]);
    expect(g.tasks).toEqual([{ title: 'Z-15: Nie działa przycisk', notes: 'Nie działa\nprzycisk\n\nGdzie: v1.4.0, #/wniosek/4, pl\n\nKontakt: nie podano', list: 'l1' }]);
    expect(g.deleted).toEqual(['r1']);
  });
  test('gdy zadanie się nie uda, odpowiedź zostaje', () => { const g = google({ broken: true }); expect(() => g.send([row('x')])).toThrow('awaria'); expect(g.deleted).toEqual([]); });
  test('zakłada listę tylko, gdy jej nie ma', () => { const g = google({ lists: [] }); g.send([row('a')]); g.send([row('b')]); expect(g.lists).toHaveLength(1); });
  test('PESEL i konto są zasłonięte, też w tytule', () => {
    const g = google(), pesel = '1'.repeat(11), konto = '2'.repeat(26);
    g.send([row(`PESEL ${pesel} i konto ${konto}`)]);
    expect(JSON.stringify(g.tasks)).not.toMatch(/\d{3}/);
    expect(g.hide('PL22 2222 2222 2222 2222 2222 2222')).toBe('PL[numer konta usunięty]');
    expect(g.hide('111111 11111')).toBe('[numer usunięty]');
    expect(g.hide('wersja 1.4.0, 07.01.2027, tel. 600 100 200')).toBe('wersja 1.4.0, 07.01.2027, tel. 600 100 200');
  });
});
