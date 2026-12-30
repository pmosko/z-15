/** Początki numerów rozliczeniowych (cyfry 3–10 konta) według wykazu NBP plewibnra.txt, pobranego 30.12.2026. Pasuje najdłuższy. */
const BANKS: [string, string][] = [
  ['NBP', '101'], ['PKO Bank Polski', '102 144'], ['PKO Bank Hipoteczny', '1020564 269'], ['Citi Handlowy', '103'], ['VeloBank', '1030001 1030002 146 156 229 2480 293'], ['ING Bank Śląski', '105'],
  ['Bank BPH', '1060000'], ['Alior Bank', '106 130 171 249'], ['Erste Bank Polska', '109 150 191'], ['Bank Gospodarstwa Krajowego', '113'], ['mBank', '114'], ['Bank Millennium', '116 147'],
  ['Bank Pekao', '124 195'], ['Pekao Bank Hipoteczny', '1240010 189'], ['Bank Pocztowy', '132'], ['DNB Bank Polska', '137 219'], ['Bank Ochrony Środowiska', '154'], ['BNP Paribas', '160 175 200 203 227 234 235 243'],
  ['SGB-Bank', '161'], ['Plus Bank', '168'], ['Nest Bank', '187 253'], ['Deutsche Bank Polska', '188'], ['Bank Polskiej Spółdzielczości', '193'], ['Credit Agricole', '194'], ['Santander Consumer Bank', '196 212'],
  ['Volkswagen Bank', '213'], ['Toyota Bank', '216'], ['Danske Bank', '236'], ['Citibank Europe', '254'], ['Ikano Bank', '255'], ['Nordea', '256'], ['Raiffeisen Bank International', '279'], ['Bank Nowy', '287'],
  ['Trade Republic', '298'], ['ZUS', '600'], ['Kasa Stefczyka', '7065'], ['SKOK', '7'], ['bank spółdzielczy', '8 9'],
];
const PREFIXES = BANKS.flatMap(([name, list]) => list.split(' ').map((p) => [p, name] as const)).sort((a, b) => b[0].length - a[0].length);
/** Nazwa banku z samego numeru konta, bez pytania kogokolwiek; null = nie ma go na skróconej liście. */
export const bankOf = (nrb: string): string | null => PREFIXES.find(([p]) => nrb.slice(2).startsWith(p))?.[1] ?? null;
