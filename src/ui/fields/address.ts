import { tr } from '../../i18n';
import type { Applicant } from '../../domain/types';
import { findCities, findPostcode, findStreets, type City } from '../../lookup/address';
import { wasAborted } from '../../lookup/http';
import { matchCities } from '../../lookup/cities';
import { combo } from '../combo';
import { HINTS_EVENT, hintsOn } from '../consent';
import { button, h, link, selectField, textField, type FieldOptions } from '../dom';
import type { FieldView } from './context';

type Address = Applicant['address'];
const PAUSE = 350;
const abroad = (country: string) => !['', 'polska', 'pl'].includes(country.trim().toLocaleLowerCase('pl'));
/** Zapytanie po przerwie w pisaniu; każde nowe przerywa poprzednie. */
function patient(run: (signal: AbortSignal) => Promise<void>, fail: () => void) {
  let timer = 0, now: AbortController | null = null;
  const stop = () => { clearTimeout(timer); now?.abort(); now = null; };
  return { stop, soon(wait = PAUSE) {
    stop();
    timer = window.setTimeout(() => { const c = new AbortController(); now = c; run(c.signal).catch((e) => { if (!wasAborted(e) && now === c) fail(); }); }, wait);
  } };
}

export const addressView: FieldView = ({ app }) => {
  const now = () => app.store.get().applicant.address, edit = (o: Partial<Address>) => app.save((s) => ({ ...s, applicant: { ...s.applicant, address: { ...s.applicant.address, ...o } } }));
  const on = () => hintsOn() && !abroad(now().country);
  let city: City | null = null, cityFor = '', written = '';
  const note = h('p', { className: 'muted', role: 'status' }), which = h('div'), proposal = h('div', { className: 'proposal' });
  const say = (t: string) => { note.textContent = t; note.hidden = !t; };
  const down = () => say(tr('Rejestr adresów teraz nie odpowiada. Wpisz adres ręcznie.'));
  const field = (label: string, k: keyof Address, typed: () => void, o: FieldOptions = {}) => textField(label, now()[k], (v) => { edit({ [k]: v }); typed(); }, { key: `me.${k}`, ...o });

  /** Która miejscowość: jedna o tej nazwie albo wybór z listy. */
  async function resolveCity(signal: AbortSignal): Promise<City | null> {
    const name = now().city.trim();
    if (name.length < 2) return null;
    if (cityFor === name) return city;
    const found = await findCities(name, signal);
    if (!hintsOn() || now().city.trim() !== name) return null;
    cityFor = name; city = found.length === 1 ? found[0]! : null; say(found.length ? '' : tr('Nie ma takiej miejscowości w rejestrze. Sprawdź pisownię albo wpisz adres ręcznie.'));
    which.replaceChildren(...(found.length > 1 ? [selectField(tr('Która to miejscowość?'), '', [['', tr('wybierz')], ...found.map((c) => [c.simc, `${c.name}, ${c.where}`] as [string, string])], (v) => { city = found.find((c) => c.simc === v) ?? null; streetAsk.soon(0); codeAsk.soon(0); })] : []));
    return city;
  }
  const cityAsk = patient(async (signal) => { await resolveCity(signal); }, down);
  const streetAsk = patient(async (signal) => {
    const part = now().street.trim();
    if (!on() || part.length < 3 || part === written) return streets.hide();
    const c = await resolveCity(signal);
    if (!c) return;
    const found = await findStreets(c.simc, part, signal);
    if (street.isConnected && now().street.trim() === part && document.activeElement === street.querySelector('input')) streets.show(found.filter((x) => x !== part));
  }, down);
  const codeAsk = patient(async (signal) => {
    const a = now();
    proposal.replaceChildren();
    if (!on() || !a.house.trim()) return;
    const c = await resolveCity(signal);
    if (!c) return;
    const code = await findPostcode({ city: c.name, simc: c.simc, street: a.street, house: a.house }, signal), b = now();
    if (!code || !post.isConnected || b.house !== a.house || b.street !== a.street || b.city !== a.city || b.postcode === code) return;
    const put = () => { edit({ postcode: code }); fromRegister = code; post.querySelector('input')!.value = code; proposal.replaceChildren(h('small', {}, tr`Kod z rejestru: ${code}`)); };
    // Kod wpisany ręcznie jest ważniejszy; podmieniamy tylko pusty albo swój własny.
    if (!b.postcode.trim() || b.postcode === fromRegister) put();
    else proposal.replaceChildren(h('small', {}, tr`W rejestrze: ${code}`), button(tr`Wstaw ${code}`, put, 'btn quiet'));
  }, down);
  let fromRegister = '';

  const town = field(tr('Miejscowość'), 'city', () => { city = null; cityFor = ''; which.replaceChildren(); streets.hide(); proposal.replaceChildren(); say(''); if (on()) { towns.show(matchCities(now().city)); codeAsk.soon(1200); } else towns.hide(); });
  const towns = combo(town, (v) => { edit({ city: v }); town.querySelector('input')!.value = v; cityAsk.soon(0); codeAsk.soon(0); });
  town.querySelector('input')!.addEventListener('blur', () => { if (on()) cityAsk.soon(0); });
  const street = field(tr('Ulica'), 'street', () => { written = ''; if (on()) { streetAsk.soon(); codeAsk.soon(1200); } else streets.hide(); });
  const streets = combo(street, (v) => { written = v; edit({ street: v }); street.querySelector('input')!.value = v; streetAsk.stop(); codeAsk.soon(0); });
  const house = field(tr('Numer domu'), 'house', () => { if (on()) codeAsk.soon(); }), post = field(tr('Kod pocztowy'), 'postcode', () => { fromRegister = ''; proposal.replaceChildren(); }, { inputMode: 'numeric', clean: (raw) => (abroad(now().country) ? raw : raw.replace(/\D/g, '').slice(0, 5).replace(/^(\d\d)(?=\d)/, '$1-')) });
  post.append(proposal);
  const source = h('p', { className: 'muted' }, tr('Ulicę i kod podpowiada państwowy rejestr adresów. Podpowiedzi wyłączysz w '), link(tr('Ustawieniach'), '#/ustawienia'), '.'), country = field(tr('Państwo'), 'country', () => refresh(), { hint: tr('Wypełnij, jeśli inne niż Polska') });
  const refresh = () => { source.hidden = !on(); if (!on()) { cityAsk.stop(); streetAsk.stop(); codeAsk.stop(); streets.hide(); towns.hide(); which.replaceChildren(); proposal.replaceChildren(); city = null; cityFor = ''; say(''); } };
  const changed = () => { if (!town.isConnected) return removeEventListener(HINTS_EVENT, changed); refresh(); if (on()) codeAsk.soon(0); };
  addEventListener(HINTS_EVENT, changed); refresh();
  return [h('div', { className: 'grid' }, h('div', {}, town, which), street, house, field(tr('Numer lokalu'), 'flat', () => { /* zostaje w przeglądarce */ }), post, country,
    textField(tr('Telefon'), app.store.get().applicant.phone, (v) => app.save((s) => ({ ...s, applicant: { ...s.applicant, phone: v } })), { hint: tr('Nieobowiązkowe'), key: 'me.phone', inputMode: 'tel', clean: (raw) => raw.replace(/[^\d+ ()-]/g, '') })), note, source];
};
