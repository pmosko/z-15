/**
 * Formularz „Zgłoś błąd” i zadania z niego. Działa na koncie Google autora strony, za darmo.
 * Wklej do projektu na script.google.com, dodaj usługę „Tasks API”, uruchom raz zalozFormularz().
 * Opis: docs/zgloszenia.md. Testy: tests/scripts/zgloszenia.test.ts.
 */
var LISTA = 'Z-15: zgłoszenia';
var PYTANIA = { co: 'Co się stało?', gdzie: 'Wersja i ekran', kontakt: 'Kontakt (nieobowiązkowy)' };

/** Można uruchomić ponownie: nie założy drugiego formularza ani drugiego wyzwalacza. */
function zalozFormularz() {
  if (typeof Tasks === 'undefined') throw new Error('Najpierw dodaj usługę „Tasks API”: znak + obok „Usługi” po lewej.');
  var pamiec = PropertiesService.getScriptProperties(), id = pamiec.getProperty('formularz');
  var form = id ? FormApp.openById(id) : nowyFormularz();
  pamiec.setProperty('formularz', form.getId());
  listaZadan();
  var jest = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'poZgloszeniu'; });
  if (!jest) ScriptApp.newTrigger('poZgloszeniu').forForm(form).onFormSubmit().create();
  var gdzie = pytanie(form, PYTANIA.gdzie).asTextItem();
  Logger.log('Gotowe. Ten link wyślij Claude albo wpisz w src/ui/report.ts:');
  Logger.log(form.createResponse().withItemResponse(gdzie.createResponse('WERSJA')).toPrefilledUrl());
}

function nowyFormularz() {
  var form = FormApp.create('Z-15 w minutę: zgłoś błąd');
  form.setDescription('Napisz, co nie działa albo czego brakuje. Nie wpisuj prawdziwych danych: numeru PESEL, konta, adresu ani nazwisk. Zgłoszenie czyta tylko autor strony. Konto Google nie jest potrzebne.');
  form.addParagraphTextItem().setTitle(PYTANIA.co).setHelpText('Co klikasz, co widzisz, co powinno być.').setRequired(true);
  form.addTextItem().setTitle(PYTANIA.gdzie).setHelpText('Wypełnia się samo. Jest na dole strony.');
  form.addTextItem().setTitle(PYTANIA.kontakt).setHelpText('E-mail, jeśli chcesz odpowiedź.');
  form.setConfirmationMessage('Dziękuję! Zgłoszenie dotarło.');
  // Nowe formularze mogą być nieopublikowane; starsze konta nie mają tej opcji.
  if (typeof form.setPublished === 'function') form.setPublished(true);
  return form;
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

/** Wyzwalacz. Odpowiedź znika z formularza dopiero, gdy zadanie powstało; błąd Google zgłosi e-mailem. */
function poZgloszeniu(e) {
  var o = {};
  e.response.getItemResponses().forEach(function (r) { o[r.getItem().getTitle()] = zaslon(r.getResponse()).trim(); });
  var co = o[PYTANIA.co] || 'puste zgłoszenie', tytul = co.replace(/\s+/g, ' ');
  Tasks.Tasks.insert({
    title: 'Z-15: ' + (tytul.length > 80 ? tytul.slice(0, 79) + '…' : tytul),
    notes: [co, 'Gdzie: ' + (o[PYTANIA.gdzie] || 'nie podano'), 'Kontakt: ' + (o[PYTANIA.kontakt] || 'nie podano')].join('\n\n').slice(0, 8000)
  }, listaZadan());
  e.source.deleteResponse(e.response.getId());
}
