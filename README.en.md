# Z-15 in a minute

[Polski](README.md) · **English** · [Українська](README.uk.md)

Is your child ill and HR waiting for the application? This website fills in the Polish ZUS form **Z-15**, the application for the care allowance (zasiłek opiekuńczy) for a child or another ill family member. The first time you answer a few questions, later you only enter the days.

### [Open the website](https://pmosko.github.io/z-15/?lang=en) · [Guide](https://pmosko.github.io/z-15/en/)

![Home screen: choosing the person and child, the day counter and recent applications](docs/obrazy/start-en.png)

## Features

- **Question by question.** The first time, a guide takes you through the application and skips what does not apply to you. Later you only enter the days.
- **Editable form.** You see the application just as it will print. Click any field to change it.
- **Not only children.** An application for a husband, wife, parents, parents-in-law, grandparents, siblings, grandchildren and adult children.
- **Parents’ profiles.** Each of you has your own details and employer, while children and used days are shared. Days from one parent’s application count towards the limit and go on the other’s form by themselves.
- **Day counter.** It watches the family’s yearly limit and the separate limit for other ill people, also when you work for two employers.
- **Suggestions.** Employer name and NIP, street, postcode, bank name, sex and date of birth from the PESEL number.
- **Warnings, not blocks.** It says what may be wrong and why, but you always get the PDF.
- **Answers at hand.** A search of questions about the allowance, with the legal basis.
- **Three languages.** Polish, English and Ukrainian. The PDF is always the official Polish form.
- **Offline and on the phone.** After the first visit it works without the internet.

![A question from the guide: can anyone at home look after the child](docs/obrazy/kreator-en.png)

![The form with the child’s details open for editing](docs/obrazy/druk-en.png)

## Where is my data

In your browser. There is no account, server or analytics. You can move it to a phone or to the other parent with an encrypted file, link or QR code.

There are two exceptions and both are up to you: company search (after you click “Search”) and address suggestions (on by default, you can turn them off in Settings) ask public registers and send only the text you typed.

## What it does not do

It does not send the application to ZUS or to your employer, and it does not cover the additional 56 days of care for a newborn. For those you need the blank ZUS form. It is an unofficial tool, not affiliated with ZUS, and not legal advice. Check the application before you sign it.

## Working with the code

TypeScript without a framework, Vite, pdf-lib. You need Node 22.

```
npm ci
npm run dev      # preview
npm run check    # types, tests, guards, build, browser tests
```

The documentation is in Polish: [scenarios](docs/scenariusze.md), [hosting](docs/hosting.md), [changelog](CHANGELOG.md), [wiki](https://github.com/pmosko/z-15/wiki) (with [one page in English](https://github.com/pmosko/z-15/wiki/English)).

**Translations** are in `src/i18n` and `src/help`. The key is the Polish text, and a test points out what is missing. Corrections are welcome.

Never post real personal data in issues or screenshots.

**Licence:** the code is under [EUPL 1.2](LICENSE). You may use and change it, also commercially, but a changed version you make available (also as a website) must be published under the same licence.

The fonts and the form are outside this licence. Fonts Liberation Sans and Figtree: OFL licence (`src/assets/OFL.txt`, `src/assets/figtree/OFL.txt`). The Z-15 form comes from the ZUS website.
