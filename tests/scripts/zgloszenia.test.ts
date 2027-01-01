import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, test } from 'vitest';

type Row = { title: string; text: string };
/** Skrypt działa w Google, więc tu podstawiamy tylko te usługi, których używa. */
function google({ broken = false, lists = [{ id: 'l1', title: 'Z-15: zgłoszenia' }] as { id: string; title: string }[] } = {}) {
  const tasks: { title: string; notes: string; list: string }[] = [], deleted: string[] = [], mails: { to: string; subject: string; body: string; htmlBody: string }[] = [], form = { about: '', thanks: '' };
  const box = vm.createContext({ Session: { getEffectiveUser: () => ({ getEmail: () => 'autor@example.com' }) }, MailApp: { sendEmail: (m: (typeof mails)[number]) => mails.push(m) }, Tasks: {
    Tasklists: { list: () => ({ items: lists }), insert: (l: { title: string }) => { const n = { id: 'nowa', ...l }; lists.push(n); return n; } },
    Tasks: { insert: (t: { title: string; notes: string }, list: string) => { if (broken) throw new Error('awaria'); tasks.push({ ...t, list }); } },
  } });
  vm.runInContext(readFileSync('scripts/zgloszenia.gs', 'utf8'), box);
  const send = (rows: Row[]) => (box.poZgloszeniu as (e: unknown) => void)({
    response: { getId: () => 'r1', getItemResponses: () => rows.map((r) => ({ getItem: () => ({ getTitle: () => r.title }), getResponse: () => r.text })) },
    source: { deleteResponse: (id: string) => deleted.push(id) },
  });
  const describeForm = () => { (box.opisz as (f: unknown) => void)({ setDescription: (s: string) => { form.about = s; }, setConfirmationMessage: (s: string) => { form.thanks = s; } }); return form; };
  return { tasks, deleted, lists, mails, describeForm, send, hide: box.zaslon as (s: string) => string };
}
const row = (text: string): Row => ({ title: 'Co się stało?', text });

describe('H-48 zgłoszenie z formularza', () => {
  test('staje się zadaniem, a odpowiedź znika z formularza', () => {
    const g = google(); g.send([row('Nie działa\nprzycisk'), { title: 'Wersja i ekran', text: 'v1.4.0, #/wniosek/4, pl' }]);
    expect(g.tasks).toMatchObject([{ title: 'Z-15: Nie działa przycisk', list: 'l1' }]);
    expect(g.tasks[0]!.notes).toMatch(/^Nie działa\nprzycisk\n\nGdzie: v1\.4\.0, #\/wniosek\/4, pl\n\nKontakt: nie podano\n\nPrzenieś na GitHub: https:\S+$/);
    expect(g.deleted).toEqual(['r1']);
  });
  test('gdy zadanie się nie uda, odpowiedź zostaje', () => { const g = google({ broken: true }); expect(() => g.send([row('x')])).toThrow('awaria'); expect(g.deleted).toEqual([]); expect(g.mails).toEqual([]); });
  test('zakłada listę tylko, gdy jej nie ma', () => { const g = google({ lists: [] }); g.send([row('a')]); g.send([row('b')]); expect(g.lists).toHaveLength(1); });
  test('PESEL i konto są zasłonięte, też w tytule', () => {
    const g = google(), pesel = '1'.repeat(11), konto = '2'.repeat(26);
    g.send([row(`PESEL ${pesel} i konto ${konto}`)]);
    expect(JSON.stringify([g.tasks, g.mails])).not.toMatch(/1{3}|2{3}/);
    expect(g.hide('PL22 2222 2222 2222 2222 2222 2222')).toBe('PL[numer konta usunięty]');
    expect(g.hide('111111 11111')).toBe('[numer usunięty]');
    expect(g.hide('wersja 1.4.0, 07.01.2027, tel. 600 100 200')).toBe('wersja 1.4.0, 07.01.2027, tel. 600 100 200');
  });
  test('H-55 przychodzi e-mail z linkiem do zgłoszenia na GitHubie i do odpowiedzi', () => {
    const g = google(); g.send([row('Zły <b>limit</b> & reszta'), { title: 'Wersja i ekran', text: 'v1.6.1, #/, pl' }, { title: 'Kontakt (nieobowiązkowy)', text: 'ktos@example.com' }]);
    const m = g.mails[0]!, link = new URL(/https:\S+/.exec(g.tasks[0]!.notes)![0]);
    expect(m).toMatchObject({ to: 'autor@example.com', subject: 'Z-15, nowe zgłoszenie: Zły <b>limit</b> & reszta' }); expect(m.htmlBody).toContain('Zły &lt;b&gt;limit&lt;/b&gt; &amp; reszta'); expect(m.htmlBody).toContain('mailto:ktos@example.com');
    expect(Object.fromEntries(link.searchParams)).toEqual({ template: 'zgloszenie.yml', title: 'Zły <b>limit</b> & reszta', co: 'Zły <b>limit</b> & reszta', gdzie: 'v1.6.1, #/, pl' }); expect(link.href).not.toContain('ktos');
  });
  test('kontakt, który nie jest adresem, nie staje się linkiem', () => { const g = google(); g.send([row('x'), { title: 'Kontakt (nieobowiązkowy)', text: 'a@b.pl?bcc=c@d.pl' }]); expect(g.mails[0]!.htmlBody).not.toContain('mailto:'); });
  test('długa treść nie ucina linków', () => { const g = google(); g.send([row('ą'.repeat(9000))]); const n = g.tasks[0]!.notes; expect(n.length).toBeLessThanOrEqual(8002 + 8); expect(new URL(/https:\S+$/.exec(n)![0]).searchParams.get('co')).toMatch(/^ą{500,}…$/); });
  test('długie pola też są skracane', () => { const g = google(); g.send([row('x'), { title: 'Wersja i ekran', text: 'ą'.repeat(3000) }, { title: 'Kontakt (nieobowiązkowy)', text: 'b'.repeat(3000) }]); expect(g.tasks[0]!.notes.length).toBeLessThan(8010); });
  test('emoji na granicy skracania nie zatrzymuje skryptu', () => { for (const pad of [78, 79, 80]) { const g = google(); g.send([row('a'.repeat(pad) + '😀'.repeat(900))]); expect(g.deleted).toEqual(['r1']); expect(g.mails).toHaveLength(1); } });
  test('formularz mówi, że zgłosić można też na GitHubie i że jest to publiczne', () => { const f = google().describeForm(); expect(f.about).toMatch(/GitHubie.*publicznie: https:\/\/github\.com\/pmosko\/z-15\/issues$/s); expect(f.thanks).toContain('https://github.com/pmosko/z-15/issues'); });
  test('pola szablonu na GitHubie zgadzają się z linkiem', () => { const t = readFileSync('.github/ISSUE_TEMPLATE/zgloszenie.yml', 'utf8'); for (const id of ['co', 'gdzie']) expect(t).toContain(`id: ${id}\n`); });
});
