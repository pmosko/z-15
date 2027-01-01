/**
 * Formularz „Zgłoś błąd” i zadania z niego. Działa na koncie Google autora strony, za darmo.
 * Wklej do projektu na script.google.com, dodaj usługę „Tasks API”, uruchom raz zalozFormularz().
 * Opis: docs/zgloszenia.md. Testy: tests/scripts/zgloszenia.test.ts.
 */
var LISTA = 'Z-15: zgłoszenia';
var GITHUB = 'https://github.com/pmosko/z-15/issues';
var PYTANIA = { co: 'Co się stało?', gdzie: 'Wersja i ekran', kontakt: 'Kontakt (nieobowiązkowy)' };

/** Można uruchomić ponownie, np. po zmianie skryptu: odświeży opis, ale nie założy drugiego formularza ani wyzwalacza. */
function zalozFormularz() {
  if (typeof Tasks === 'undefined') throw new Error('Najpierw dodaj usługę „Tasks API”: znak + obok „Usługi” po lewej.');
  var pamiec = PropertiesService.getScriptProperties(), id = pamiec.getProperty('formularz');
  var form = id ? FormApp.openById(id) : nowyFormularz();
  pamiec.setProperty('formularz', form.getId());
  opisz(form);
  listaZadan();
  var jest = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'poZgloszeniu'; });
  if (!jest) ScriptApp.newTrigger('poZgloszeniu').forForm(form).onFormSubmit().create();
  powiadom('Z-15: powiadomienia działają', ['Tak będą przychodzić nowe zgłoszenia.'], []);
  var gdzie = pytanie(form, PYTANIA.gdzie).asTextItem();
  Logger.log('Gotowe. Przy pierwszym uruchomieniu wpisz ten link w src/ui/report.ts:');
  Logger.log(form.createResponse().withItemResponse(gdzie.createResponse('WERSJA')).toPrefilledUrl());
}

function nowyFormularz() {
  var form = FormApp.create('Z-15 w minutę: zgłoś błąd');
  form.addParagraphTextItem().setTitle(PYTANIA.co).setHelpText('Co klikasz, co widzisz, co powinno być.').setRequired(true);
  form.addTextItem().setTitle(PYTANIA.gdzie).setHelpText('Wypełnia się samo. Jest na dole strony.');
  form.addTextItem().setTitle(PYTANIA.kontakt).setHelpText('E-mail, jeśli chcesz odpowiedź.');
  // Nowe formularze mogą być nieopublikowane; starsze konta nie mają tej opcji.
  if (typeof form.setPublished === 'function') form.setPublished(true);
  return form;
}

function opisz(form) {
  form.setDescription('Napisz, co nie działa albo czego brakuje. Nie wpisuj prawdziwych danych: numeru PESEL, konta, adresu ani nazwisk. Zgłoszenie czyta tylko autor strony. Konto Google nie jest potrzebne.\n\nMasz konto na GitHubie? Możesz zgłosić to tam, publicznie: ' + GITHUB);
  form.setConfirmationMessage('Dziękuję! Zgłoszenie dotarło. Publiczne zgłoszenia i postęp prac: ' + GITHUB);
}

function pytanie(form, tytul) {
  var x = form.getItems().filter(function (i) { return i.getTitle() === tytul; })[0];
  if (!x) throw new Error('W formularzu brakuje pytania: ' + tytul);
  return x;
}

function listaZadan() {
  var strona, wszystkie = [];
  do { var r = Tasks.Tasklists.list({ maxResults: 100, pageToken: strona }); wszystkie = wszystkie.concat(r.items || []); strona = r.nextPageToken; } while (strona);
  var jest = wszystkie.filter(function (l) { return l.title === LISTA; })[0];
  return (jest || Tasks.Tasklists.insert({ title: LISTA })).id;
}

/** Numer PESEL i numer konta nie trafiają do zadania, nawet gdy ktoś je wpisał. */
function zaslon(tekst) {
  return String(tekst || '')
    .replace(/(^|\D)(?:\d[ -]?){25}\d(?!\d)/g, '$1[numer konta usunięty]')
    .replace(/(^|\D)(?:\d[ -]?){10}\d(?!\d)/g, '$1[numer usunięty]');
}

/** Ucina po całych znakach: pół emoji zatrzymałoby budowanie linku. */
function skroc(tekst, ile) {
  var znaki = Array.from(tekst);
  return znaki.length > ile ? znaki.slice(0, ile - 1).join('') + '…' : tekst;
}

/** Otwiera wypełnione zgłoszenie na GitHubie. Wysyłasz je samodzielnie, po przeczytaniu: jest publiczne, więc bez kontaktu. */
function linkGitHub(tytul, co, gdzie) {
  // W adresie polska litera zajmuje 6 znaków, a zadanie mieści około 8000.
  var ile = 1500, tekst = skroc(co, ile);
  while (encodeURIComponent(tekst).length > 4000) tekst = skroc(co, ile -= 100);
  return GITHUB + '/new?template=zgloszenie.yml&title=' + encodeURIComponent(tytul) + '&co=' + encodeURIComponent(tekst) + '&gdzie=' + encodeURIComponent(gdzie);
}

function linkOdpowiedz(kontakt) {
  return /^[^\s@?&<>"]+@[^\s@?&<>"]+\.[^\s@?&<>"]+$/.test(kontakt) ? 'mailto:' + kontakt + '?subject=' + encodeURIComponent('Z-15 w minutę: Twoje zgłoszenie') : '';
}

/** E-mail do właściciela skryptu. Treść pochodzi od obcych, więc w HTML jest zamieniana na zwykły tekst. */
function powiadom(temat, akapity, linki) {
  var html = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  MailApp.sendEmail({
    to: Session.getEffectiveUser().getEmail(), subject: temat,
    body: akapity.concat(linki.map(function (l) { return l.nazwa + ': ' + l.adres; })).join('\n\n'),
    htmlBody: akapity.map(function (a) { return '<p>' + html(a).replace(/\n/g, '<br>') + '</p>'; }).join('') + linki.map(function (l) { return '<p><a href="' + html(l.adres) + '">' + html(l.nazwa) + '</a></p>'; }).join('')
  });
}

/** Wyzwalacz. Odpowiedź znika z formularza dopiero, gdy zadanie powstało; błąd Google zgłosi e-mailem. */
function poZgloszeniu(e) {
  var o = {};
  e.response.getItemResponses().forEach(function (r) { o[r.getItem().getTitle()] = zaslon(r.getResponse()).trim(); });
  var co = o[PYTANIA.co] || 'puste zgłoszenie', gdzie = skroc(o[PYTANIA.gdzie] || 'nie podano', 200), kontakt = skroc(o[PYTANIA.kontakt] || '', 200);
  var tytul = co.replace(/\s+/g, ' ');
  tytul = skroc(tytul, 80);
  var akapity = [co, 'Gdzie: ' + gdzie, 'Kontakt: ' + (kontakt || 'nie podano')], linki = [{ nazwa: 'Przenieś na GitHub', adres: linkGitHub(tytul, co, gdzie) }], adres = linkOdpowiedz(kontakt);
  if (adres) linki.push({ nazwa: 'Odpowiedz', adres: adres });
  // Linki idą pierwsze do limitu: bardzo długa treść jest ucinana, a nie one.
  var stopka = linki.map(function (l) { return l.nazwa + ': ' + l.adres; }).join('\n\n');
  Tasks.Tasks.insert({
    title: 'Z-15: ' + tytul,
    notes: akapity.join('\n\n').slice(0, Math.max(0, 8000 - stopka.length)) + '\n\n' + stopka
  }, listaZadan());
  e.source.deleteResponse(e.response.getId());
  powiadom('Z-15, nowe zgłoszenie: ' + tytul, akapity, linki);
}
