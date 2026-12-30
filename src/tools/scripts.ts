import { isWord } from "../parser/lexicon.ts";
import { ENGLISH_LETTERS, GREEK, MILITARY } from "./data/letters.ts";
import { CODES, DINGBATS, HANZI, KANJI } from "./data/scripts.ts";
import { capitalize, recode, type Table } from "./recode.ts";

export { ENGLISH_LETTERS, GREEK, MILITARY };

/** 14 letters, 14 runes. The other 10 runes, and the gods they represent, are snubbed. */
export const RUNES: Table = {
  a: "ᚨ", e: "ᛖ", i: "ᛁ", o: "ᛟ", u: "ᚢ", j: "ᛃ", k: "ᚲ", l: "ᛚ", m: "ᛗ", n: "ᚾ", p: "ᛈ", s: "ᛊ", t: "ᛏ", w: "ᚹ",
};
export const RUNE_NAMES: Table = {
  p: "perþo", t: "tīwaz", k: "kaunan", s: "sōwilō", m: "mannaz", n: "naudiz", l: "laguz", j: "jēra", w: "wunjō",
  a: "ansuz", e: "ehwaz", i: "īsaz", o: "ōþalan", u: "ūruz",
};

const EAST_ASIAN: Table = { ".": "。", ":": "：", "!": "！", "?": "？" };
const RUNIC: Table = { ".": "᛫", ":": "᛬" };
const punctuate = (text: string, table: Table): string => text.replace(/[.:!?]/g, (c) => table[c] ?? c);
const symbols = (table: Table) => (text: string): string => punctuate(recode(text, table), EAST_ASIAN);

export const SCRIPTS = [
  { id: "codes", label: "Two letter codes", encode: (t: string): string => recode(t, CODES, (w) => w.toUpperCase()) },
  { id: "kanji", label: "Japanese kanji and hiragana", encode: symbols(KANJI) },
  { id: "hanzi", label: "Chinese characters", encode: symbols(HANZI) },
  { id: "dingbats", label: "Unicode dingbats", encode: symbols(DINGBATS) },
  { id: "runes", label: "Runes", encode: (t: string): string => punctuate(t.toLowerCase().replace(/[a-z]/g, (c) => RUNES[c] ?? c), RUNIC) },
] as const;
export type ScriptId = (typeof SCRIPTS)[number]["id"];

/** All the spaces out, for the scripts where words can still be told apart without them. */
export const squeeze = (encoded: string): string => encoded.replace(/[ \t]+/g, "");

const reverse = (table: Table): Map<string, string> => {
  const back = new Map<string, string>();
  for (const [word, symbol] of Object.entries(table)) if (!back.has(symbol)) back.set(symbol, word);
  return back;
};
const FROM_SYMBOLS = [KANJI, HANZI, DINGBATS].map(reverse);
const FROM_CODES = reverse(CODES);
const FROM_RUNES = reverse(RUNES);
const FROM_PUNCTUATION = reverse({ ...EAST_ASIAN });

const nameOrWord = (w: string): string => (isWord(w.toLowerCase()) ? w.toLowerCase() : capitalize(w));

/** Put words back in a row, with punctuation stuck to the word before it. */
function join(tokens: readonly string[]): string {
  let out = "";
  for (const t of tokens) out += /^[\p{L}"«(]/u.test(t) && out !== "" && !/[\n(«]$/.test(out) ? ` ${t}` : t;
  return out;
}

/** Turn any of the scripts back into toki pona. Which one it is follows from the symbols in it. */
export function decode(text: string): string {
  const chars = [...text];
  if (chars.some((c) => FROM_RUNES.has(c))) {
    return chars.map((c) => FROM_RUNES.get(c) ?? { "᛫": ".", "᛬": ":" }[c] ?? c).join("");
  }
  const hits = FROM_SYMBOLS.map((back) => chars.filter((c) => c !== "&" && back.has(c)).length);
  const most = Math.max(...hits);
  if (most > 0) {
    const back = FROM_SYMBOLS[hits.indexOf(most)]!;
    const tokens = text.match(/[a-z]+|\n|[^\sa-z]/giu) ?? [];
    return join(tokens.map((t) => back.get(t) ?? FROM_PUNCTUATION.get(t) ?? (/^[a-z]+$/i.test(t) ? nameOrWord(t) : t)));
  }
  // An exclamation mark is the word o, unless it follows a word directly and nothing follows it.
  const tokens = text.match(/[A-Z]+|[a-z]{1,2}|\n|!|\S/g) ?? [];
  let at = 0;
  return join(
    tokens.map((t) => {
      at = text.indexOf(t, at);
      const before = text[at - 1];
      const after = text[at + t.length];
      at += t.length;
      if (t === "!") return before !== undefined && !/\s/.test(before) && (after === undefined || /\s/.test(after)) ? "!" : "o";
      return FROM_CODES.get(t) ?? (/^[A-Z]+$/.test(t) ? nameOrWord(t) : t);
    }),
  );
}

/** Spell a word out loud, letter by letter. */
export const spell = (word: string, table: Table): string =>
  word.trim().split(/\s+/).map((w) => [...w.toLowerCase()].map((c) => table[c] ?? c).join(", ")).join("; ");
