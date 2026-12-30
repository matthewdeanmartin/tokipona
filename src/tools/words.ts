import { isWord } from "../parser/lexicon.ts";
import { capitalize, recode, type Table } from "./recode.ts";
import { pickFrom, type Rng } from "./random.ts";

const ILLEGAL = /ji|wu|wo|ti|nm|nn/;

/** How often each letter turns up in toki pona text, in percent. */
export const CONSONANT_WEIGHTS = { j: 3, k: 5, l: 10.2, m: 4.4, n: 11.6, p: 3.7, s: 4.1, t: 4.6, w: 2.8 } as const;
export const VOWEL_WEIGHTS = { a: 17.2, e: 7.4, i: 14.8, o: 7.7, u: 3.2 } as const;

function weighted(weights: Readonly<Record<string, number>>, rng: Rng): string {
  const entries = Object.entries(weights);
  let r = rng() * entries.reduce((sum, [, w]) => sum + w, 0);
  for (const [letter, w] of entries) if ((r -= w) < 0) return letter;
  return entries.at(-1)![0];
}

const syllable = (rng: Rng): string =>
  weighted(CONSONANT_WEIGHTS, rng) + weighted(VOWEL_WEIGHTS, rng) + (rng() < 0.06 ? "n" : "");

/** A word that could be toki pona: 20% have one syllable, 70% two and 10% three. */
export function randomWord(rng: Rng): string {
  const r = rng();
  const length = r < 0.2 ? 1 : r < 0.9 ? 2 : 3;
  for (;;) {
    const word = Array.from({ length }, () => syllable(rng)).join("");
    if (!ILLEGAL.test(word)) return word;
  }
}

/** Make up words, forget the two letter ones, and see which come up most. */
export function commonWords(howMany: number, rng: Rng): [word: string, count: number][] {
  const counts = new Map<string, number>();
  for (let i = 0; i < howMany; i++) {
    const word = randomWord(rng);
    if (word.length > 2) counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

const SYLLABLES = ["p", "t", "k", "s", "m", "n", "l", "j", "w", ""]
  .flatMap((c) => [..."aeiou"].flatMap((v) => [`${c}${v}n`, c + v]))
  .filter((s) => !ILLEGAL.test(s));
const LATER_SYLLABLES = SYLLABLES.filter((s) => !/^[aeiou]/.test(s));

/** Every possible word, short ones first. */
export function* logotome(): Generator<string> {
  let words = SYLLABLES;
  yield* words;
  for (let n = 2; n <= 3; n++) {
    words = words.flatMap((w) => LATER_SYLLABLES.map((s) => w + s).filter((x) => !ILLEGAL.test(x)));
    yield* words;
  }
}

/** How many possible words there are of one, two and three syllables. */
export function logotomeSize(): number[] {
  const afterN = LATER_SYLLABLES.filter((s) => !/^[mn]/.test(s));
  const inN = (list: readonly string[]): number => list.filter((s) => s.endsWith("n")).length;
  let [closed, open] = [inN(SYLLABLES), SYLLABLES.length - inN(SYLLABLES)];
  const sizes = [closed + open];
  for (let n = 2; n <= 3; n++) {
    const next = closed * inN(afterN) + open * inN(LATER_SYLLABLES);
    open = closed * (afterN.length - inN(afterN)) + open * (LATER_SYLLABLES.length - inN(LATER_SYLLABLES));
    closed = next;
    sizes.push(closed + open);
  }
  return sizes;
}

/** The second words that can't follow the first without breaking a rule for the inside of a word. */
export function sandhi(words: readonly string[]): [first: string, seconds: string[]][] {
  return words
    .map((a): [string, string[]] => [a, words.filter((b) => /[aeiou]{2}/.test(a.slice(-1) + b[0]) || ILLEGAL.test(a.slice(-1) + b.slice(0, 2)))])
    .filter(([, seconds]) => seconds.length > 0);
}

/** Words that differ in one letter, grouped by the two letters that make the difference. */
export function minimalPairs(words: readonly string[]): [letters: string, pairs: [string, string][]][] {
  const groups = new Map<string, [string, string][]>();
  const sorted = [...words].sort();
  for (const [i, a] of sorted.entries()) {
    for (const b of sorted.slice(i + 1)) {
      if (a.length !== b.length) continue;
      const differ = [...a].map((c, k) => [c, b[k]!] as const).filter(([x, y]) => x !== y);
      if (differ.length !== 1) continue;
      const [x, y] = differ[0]!;
      const [key, pair]: [string, [string, string]] = x < y ? [`${x} ${y}`, [a, b]] : [`${y} ${x}`, [b, a]];
      groups.set(key, [...(groups.get(key) ?? []), pair]);
    }
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b));
}

export const LETTERS = [..."aeioujklmnpstw"];

/** A random new sound for every letter. Vowels stay vowels and consonants stay consonants. */
export function randomMapping(rng: Rng): Table {
  const mapping: Record<string, string> = {};
  let consonants = [..."bcdfghjklmnpqrstvwxyz"];
  let vowels = [..."aeiou"];
  for (const letter of LETTERS) {
    const vowel = "aeiou".includes(letter);
    const chosen = pickFrom(vowel ? vowels : consonants, rng);
    mapping[letter] = chosen;
    if (vowel) vowels = vowels.filter((v) => v !== chosen);
    else consonants = consonants.filter((c) => c !== chosen);
  }
  return mapping;
}

export function mutate(text: string, mapping: Table): string {
  const mutated = (w: string): string => [...w].map((c) => mapping[c] ?? c).join("");
  return text.replace(/\p{L}+/gu, (w) => (isWord(w) ? mutated(w) : capitalize(w)));
}

/** Change the vocabulary, keep the grammar. This isn't translation, folks. */
export const relex = (text: string, vocabulary: Table): string => recode(text, vocabulary);
