// Porównuje druk Z-15 na stronie ZUS z szablonem w repozytorium. Wynik w GITHUB_OUTPUT: status, touch, report.
import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PDFDocument } from 'pdf-lib';

export function findFormLink(html) {
  const m = /\/documents\/[^"'\s]*Z-15_do[^"'\s]*/.exec(html);
  return m ? `https://www.zus.pl${m[0].replaceAll('&amp;', '&')}` : null;
}
async function fields(bytes) {
  const doc = await PDFDocument.load(bytes), out = new Map();
  const form = doc.getForm();
  form.deleteXFA();
  for (const f of form.getFields()) {
    const r = f.acroField.getWidgets()[0]?.getRectangle();
    out.set(f.getName(), [f.constructor.name, f.getMaxLength?.() ?? '', ...(r ? [r.x, r.y, r.width, r.height].map(Math.round) : [])].join('|'));
  }
  return out;
}
export async function diffFields(oldPdf, newPdf) {
  const [a, b] = [await fields(oldPdf), await fields(newPdf)];
  return { added: [...b.keys()].filter((k) => !a.has(k)), removed: [...a.keys()].filter((k) => !b.has(k)), changed: [...a.keys()].filter((k) => b.has(k) && a.get(k) !== b.get(k)) };
}
export function decide(info, sha, today) {
  if (sha !== info.sha256) return { status: 'changed', touch: false };
  return { status: 'same', touch: (Date.parse(today) - Date.parse(info.lastCheckedAt)) / 86_400_000 >= 28 };
}

async function get(url) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (z-15 form check)' }, signal: AbortSignal.timeout(60_000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return new Uint8Array(await r.arrayBuffer());
    } catch (e) { if (i === 2) throw new Error(`${url}: ${e.message}`); await new Promise((d) => setTimeout(d, 5000 * (i + 1))); }
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const path = 'public/szablon.json', info = JSON.parse(readFileSync(path, 'utf8')), today = new Date().toISOString().slice(0, 10);
  let out = { status: 'error', touch: false }, report = '';
  try {
    const link = findFormLink(new TextDecoder().decode(await get(info.sourcePage)));
    if (!link) throw new Error('Na stronie ZUS nie ma linku do druku „do wypełnienia i wydruku”.');
    const pdf = await get(link), sha = createHash('sha256').update(pdf).digest('hex');
    out = decide(info, sha, today);
    if (out.status === 'changed') {
      const list = (t, l) => (l.length ? `\n**${t}**\n${l.map((x) => `- \`${x}\``).join('\n')}\n` : '');
      const d = await diffFields(new Uint8Array(readFileSync('src/assets/z15.pdf')), pdf).catch((e) => ({ added: [], removed: [], changed: [`nie udało się porównać pól: ${e.message}`] }));
      report = `ZUS podmienił plik druku Z-15.\n\n- plik: ${link}\n- SHA-256: \`${sha}\`\n${list('Nowe pola', d.added)}${list('Usunięte pola', d.removed)}${list('Zmienione pola', d.changed)}\n${d.added.length + d.removed.length + d.changed.length ? '' : 'Pola formularza są takie same, zmieniła się inna część pliku.\n'}\nCo zrobić: \`docs/hosting.md\`, część „Gdy ZUS zmieni druk”.`;
    }
    if (out.touch) writeFileSync(path, `${JSON.stringify({ ...info, lastCheckedAt: today }, null, 2)}\n`);
  } catch (e) { report = `Nie udało się sprawdzić druku Z-15: ${e.message}`; }
  console.log(out.status, report);
  if (process.env.GITHUB_OUTPUT) { appendFileSync(process.env.GITHUB_OUTPUT, `status=${out.status}\ntouch=${out.touch}\n`); writeFileSync('report.md', report); }
}
