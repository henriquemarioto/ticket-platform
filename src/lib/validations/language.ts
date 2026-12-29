import { z } from "zod";

export const INAPPROPRIATE_LANGUAGE_MESSAGE =
  "Este texto tem linguagem imprópria. Reescreva para continuar.";

/** Termos ambíguos, como "pinto", "rola" e "veado", ficam de fora de propósito (UC31, RN15). */
const TERMS = [
  "porra", "caralho caralhos caralha karalho karalhos kralho caralio caraio krl",
  "puta putas puto putos putinha putinhas putinho putinhos putao putona putaria putarias",
  "putaquepariu putaqpariu pqp filhodaputa filhodeputa filhadaputa fdp fdps",
  "cu cuzao cuzoes cuzona cuzonas cuzinho cuzinhos",
  "tomarnocu vaitomarnocu vtnc vtmnc tmnc vsf vaisefoder",
  "foda fodas fodase fodao fodona foder foderam fodeu fodam fodendo fodido fodida fodidos fodidas",
  "fuder fuderam fudeu fudendo fudido fudida fudidos fudidas",
  "merda merdas merdinha bosta bostas cagar cagada cagadas cagao",
  "arrombado arrombada arrombados arrombadas escroto escrota escrotos escrotas babaca babacas",
  "buceta bucetas boceta bocetas bucetinha bucetuda xoxota xoxotas xota xotas xereca xerecas xereka",
  "piroca pirocas pirocudo pirocuda",
  "punheta punhetas punheteiro punheteiros siririca siriricas boquete boquetes boqueteira boqueteiro",
  "suruba surubas porno pornos hentai",
  "viado viados viadao viadinho viadinhos viadagem boiola boiolas baitola baitolas bichona bichonas traveco travecos",
  "retardado retardada retardados retardadas mongoloide mongoloides debiloide debiloides",
  "fuck fucks fucked fucker fuckers fucking fuckin fuckyou motherfucker motherfuckers motherfucking stfu gtfo",
  "shit shits shitty shithead bullshit bitch bitches asshole assholes dickhead dickheads",
  "cunt cunts whore whores slut sluts pussy pussies wanker wankers twat twats",
  "cocksucker cocksuckers blowjob blowjobs handjob handjobs creampie cumshot cumshots gangbang jizz dildo dildos porn",
  "nigger niggers nigga niggas faggot faggots chink chinks wetback wetbacks tranny trannies retarded",
].flatMap((line) => line.split(" "));

const PHRASES = [
  "filho da puta",
  "chupa meu pau",
  "chupa meu pinto",
  "chupa minha rola",
  "sexo anal",
  "debil mental",
  "preto imundo",
  "preta imunda",
  "preto fedido",
  "preta fedida",
  "negro imundo",
  "negra imunda",
  "negro fedido",
  "negra fedida",
];

const MAX_PHRASE_WORDS = 3;
const MIN_SPELLED_LETTERS = 3;
const MAX_TERM_LETTERS = Math.max(...TERMS.map((term) => term.length));

const LEET: Record<string, string> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "@": "a",
  $: "s",
};

function groupRepeatedLetters(text: string) {
  const letters: string[] = [];
  const counts: number[] = [];
  for (const char of text) {
    if (char === letters.at(-1)) {
      counts[counts.length - 1]++;
    } else {
      letters.push(char);
      counts.push(1);
    }
  }
  return { letters: letters.join(""), counts };
}

const TERM_COUNTS = new Map<string, number[][]>();
for (const term of [...TERMS, ...PHRASES]) {
  const { letters, counts } = groupRepeatedLetters(term);
  TERM_COUNTS.set(letters, [...(TERM_COUNTS.get(letters) ?? []), counts]);
}

/** O texto pode repetir mais letras que o termo, nunca menos: "Ponta Porã" e "Níger" são aceitos. */
function isListed({ letters, counts }: ReturnType<typeof groupRepeatedLetters>) {
  const termCounts = TERM_COUNTS.get(letters) ?? [];
  return termCounts.some((minimums) => minimums.every((minimum, i) => counts[i] >= minimum));
}

function trimDigits(word: string) {
  let start = 0;
  let end = word.length;
  while (start < end && /\d/.test(word[start])) start++;
  while (end > start && /\d/.test(word[end - 1])) end--;
  return word.slice(start, end);
}

function readLeet(word: string) {
  return /\p{L}/u.test(word) ? word.replace(/[013457@$]/g, (char) => LEET[char]) : word;
}

/** Procura termos dentro de sequências de letras soltas, como "a p u t a". */
function hasSpelledTerm(words: string[]) {
  const runs = [""];
  for (const word of words) {
    if (word.length === 1) runs[runs.length - 1] += word;
    else if (runs[runs.length - 1]) runs.push("");
  }

  return runs.some((run) => {
    const { letters, counts } = groupRepeatedLetters(readLeet(run));
    for (let start = 0; start < letters.length; start++) {
      const maxEnd = Math.min(letters.length, start + MAX_TERM_LETTERS);
      for (let end = start + MIN_SPELLED_LETTERS; end <= maxEnd; end++) {
        if (isListed({ letters: letters.slice(start, end), counts: counts.slice(start, end) })) return true;
      }
    }
    return false;
  });
}

function hasListedTerm(words: string[]) {
  return words.some((_, start) =>
    Array.from({ length: MAX_PHRASE_WORDS }, (_, extra) =>
      words.slice(start, start + extra + 1).join(" ")
    ).some((text) => isListed(groupRepeatedLetters(text)))
  );
}

export function hasInappropriateLanguage(text: string) {
  const plainText = text.normalize("NFKD").replace(/[\p{M}\p{Cf}]/gu, "").toLowerCase();
  const symbolsAsLetters = plainText.replace(/([\p{L}\d@$])!(?=[\p{L}\d@$])/gu, "$1i");

  // Os símbolos ora separam palavras ("puta@email.com"), ora substituem letras ("put@").
  const readings = [plainText.split(/[^\p{L}\d]+/u), symbolsAsLetters.split(/[^\p{L}\d@$]+/u)];

  return readings.some((parts) => {
    const words = parts.filter(Boolean);
    return (
      hasListedTerm(words.map(readLeet)) ||
      hasListedTerm(words.map(trimDigits).map(readLeet)) ||
      hasSpelledTerm(words)
    );
  });
}

export const appropriateLanguage = z.refine<string>(
  (text) => !hasInappropriateLanguage(text),
  INAPPROPRIATE_LANGUAGE_MESSAGE
);
