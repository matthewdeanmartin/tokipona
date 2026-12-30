import type { Dialect } from "./dialect.ts";
import { fail } from "./errors.ts";
import {
  BODY_NUMBERS, checkToken, COMPOUNDS, DUMMY_SUBJECT, HALF_STUPID_NUMBERS, isNumber, isPomanNumber, isUnrecognised, isValidPhonology, isWord,
  LI_PI, PREPOSITIONS, splitWords, STUPID_NUMBERS, WORDS,
} from "./lexicon.ts";
import { isBlank, lower, swap, trimChars, upper, wholeWord } from "./strings.ts";

/**
 * Turn human written text into machine parsable text: one sentence at a time,
 * with every guess written down as an explicit marker.
 *
 *   ~tawa      a preposition (as opposed to a noun, verb or modifier)
 *   jan-pona   a compound word
 *   #tu-wan    a number
 *   "foo*bar"  foreign text
 *   mi li ...  the li that everybody leaves out after mi and sina
 *
 * These are ordered string rewrites. Later steps clean up after earlier ones,
 * so think twice before reordering anything, and run the parity tests.
 */
export function normalize(text: string, dialect: Dialect): string {
  if (isNothing(text)) return "";
  if (text.startsWith("///") && !text.includes("\n")) return text;

  let s = tidyEnds(text);
  s = singleSpaces(s);
  s = swap(s, '""', '"');
  s = swap(s, " li pi ", ` li ${LI_PI} `);
  if (s.includes("/*") && s.includes("*/")) s = s.replace(/\/\*[^\n]*?\*\//g, "");
  if (s.includes('"')) s = joinForeignText(s);

  s = dialect.inferMarkers ? markForeignText(s, dialect.bugCompatible) : swapQuotes(needText(s));

  s = swap(s, "-\n", ""); // Hyphenated at the end of a line.
  s = s.replace(/[\n\t]/g, " ");
  if (dialect.inferNumbers) s = markNumbers(s, dialect);
  s = s.replace(/[()]/g, "");

  // `, tawa` is the original way to say "I mean the preposition".
  for (const p of PREPOSITIONS) {
    s = swap(s, `,${p}`, dialect.inferMarkers ? `~${p}` : ` ~${p}`);
    s = swap(s, `, ${p}`, ` ~${p}`);
  }
  if (dialect.inferMarkers) s = dropCommas(s);
  s = singleSpaces(s);
  if (dialect.inferMarkers) {
    s = markCompounds(s, dialect.bugCompatible);
    s = markPrepositions(s);
  }

  // The invisible, implicit subject.
  s = swap(s, " la o ", ` la ${DUMMY_SUBJECT} o `);
  s = restoreLi(s);
  if (dialect.inferMarkers) {
    if (s.includes("~")) s = unmarkImpossiblePrepositions(s);
    s = s.trim();
    // Prepositional phrases need a sentence around them.
    if (!s.includes(" li ") && !s.startsWith("o ")) s = swap(s, "~", "");
  }
  s = s.trim();
  s = repairLiBeforePreposition(s);
  s = repairExtraLi(text, s);
  if (dialect.inferMarkers) {
    for (const verb of ["li ~lon poka e", "li ~tawa tu e"]) s = swap(s, verb, swap(verb, "~", ""));
  }
  if (s.includes("'")) s = directQuotes(s);
  if (s.startsWith("« »")) fail("Normalization", `Quote recognition went wrong: ${text}`);
  s = tidyEnds(singleSpaces(s));
  return dialect.bugCompatible ? s : swap(s, LI_PI, "pi");
}

const NOTHING = "!.', !@#$%^&*())_[]|~`<>?:\n '»";
const isNothing = (s: string): boolean => isBlank(s) || [...s].every((c) => NOTHING.includes(c));
const needText = (s: string): string => {
  if (isBlank(s)) fail("ArgumentNull", "Nothing is left of this sentence.");
  if (s.endsWith(" ")) fail("Argument", "Untrimmed sentence.");
  return s;
};

const singleSpaces = (s: string): string => s.replace(/ {2,}/g, " ");

function tidyEnds(text: string): string {
  let s = trimChars(text, "\n\r ");
  for (const end of [".", "?", "!"]) s = swap(s, ` ${end}`, end);
  return s.replace(/\?{2,}/g, "?").replace(/!{2,}/g, "!");
}

/** "New York" becomes "New*York", a single token. */
function joinForeignText(s: string): string {
  let inside = false;
  let out = "";
  for (const c of s) {
    if (c === '"') inside = !inside;
    out += inside && c === " " ? "*" : c;
  }
  return inside ? `${out}"` : out;
}

/** The sentence ends after the quote, whatever they taught you in school. */
export function swapQuotes(s: string): string {
  for (const d of [".'", '."', "?'", '?"', "!'", '!"']) s = swap(s, d, d[1]! + d[0]!);
  return s;
}

const STRAY = "«»@.! ?\n\r;:<>/&$'\"()";

/** How much of this is toki pona? Returns [recognised, total]. */
function countRecognised(s: string): [number, number] {
  const tokens = splitWords(s.replace(/[!@#$%^&*()_+{}:<>?|,./;'[\]]/g, ""));
  tokens.forEach(checkToken);
  return [tokens.filter((t) => !isUnrecognised(trimChars(t, STRAY))).length, tokens.length];
}

/** 0 to 1. Blank counts as perfect toki pona. */
export function proportionTokiPona(s: string): number {
  const [good, total] = countRecognised(s);
  return total === 0 ? 1 : good / total;
}

function markForeignText(sentence: string, legacy: boolean): string {
  let s = needText(sentence);
  let end = "";
  if (/[.!?]$/.test(s)) {
    end = s.slice(-1);
    s = s.slice(0, -1);
  }
  // A whole sentence of toki pona in double quotes is speech, not foreign text.
  if (s.length > 2 && s.startsWith('"') && s.endsWith('"')) {
    const [good, total] = countRecognised(trimChars(s, STRAY));
    if (total === 0 || good * 5 > total * 4) s = `'${s.slice(1, -1)}'`;
  }
  // SINA WILE E NI?
  if (s !== lower(s)) {
    s = s.split(" ").map((w) => (w === upper(w) && isWord(lower(w)) ? lower(w) : w)).join(" ");
  }
  const [good, total] = countRecognised(s);
  if (total === 0 || good * 5 >= total) {
    s = quoteForeignWords(s, legacy);
  } else if (!s.includes('"')) {
    s = `"${swap(s, " ", "*")}"`;
  }
  return swapQuotes(needText(s)) + end;
}

function quoteForeignWords(text: string, legacy: boolean): string {
  const quoted = swap(text, "\n", " \n ").split(" ").map((word) => {
    if (word.startsWith('"') && word.endsWith('"')) return word;
    // The original put quotes around its own placeholder, which broke li pi for sloppy writers.
    if (word === LI_PI && !legacy) return word;
    // Same for #AAMMTW, and for the ~ and + that a careful writer put there.
    if (!legacy && /^[#~+][a-zA-Z-]+$/.test(word) && !isUnrecognised(word)) return word;
    if (/^[,/#.0-9-]*$/.test(word) || /^[!@#$%^&*()_+\-={}[\]|:,<>/~`]*$/.test(word) || /[\n\r\t]/.test(word)) return word;
    const letters = lower(word).replace(/[^a-z]/g, "");
    if (letters.length === word.length) return isValidPhonology(word) ? word : `"${word}"`;
    if (isValidPhonology(letters)) return word;
    // Put the quotes around the letters, not the punctuation in front.
    if (word.startsWith('"')) return `${word}"`;
    const first = lower(word).search(/[a-z]/);
    const hasQuote = word.includes('"');
    // 16: isn't foreign. The original turned it into 16:""
    if (first < 0) return hasQuote || !legacy ? word : `${word}""`;
    return `${word.slice(0, first)}"${word.slice(first)}${hasQuote ? "" : '"'}`;
  });
  return swap(swap(quoted.join(" "), " \n ", "\n"), '" "', "*");
}

function markNumbers(sentence: string, dialect: Dialect): string {
  if (sentence.length < 2 || sentence.includes("#")) return sentence;
  const end = /[!.?:]$/.test(sentence) ? sentence.slice(-1) : "";
  const tokens = sentence.slice(0, sentence.length - end.length).split(" ").filter((t) => t !== "");
  tokens.forEach(checkToken);
  const digits =
    dialect.numberType === "Body" ? BODY_NUMBERS : dialect.numberType === "Stupid" ? STUPID_NUMBERS : HALF_STUPID_NUMBERS;

  const runs = new Map<number, number>();
  let start = -1;
  tokens.forEach((token, i) => {
    if (isPomanNumber(token)) {
      if (start >= 0) runs.set(start, i);
      start = -1;
      return;
    }
    if (start >= 0) {
      if (!digits.includes(token)) {
        runs.set(start, i - 1);
        start = -1;
      }
    } else if (digits.includes(token)) {
      if (token === "ala") return; // Can't start with 0, and it is nearly always a negative.
      if (i > 0 && "mi|sina|ona".includes(tokens[i - 1]!)) return; // mi tu isn't a number, it's a dual pronoun.
      start = i;
    }
  });
  if (start >= 0) runs.set(start, tokens.length - 1);

  let out = "";
  let runEnd = -1;
  tokens.forEach((token, i) => {
    if (i > runEnd && runs.has(i)) {
      runEnd = runs.get(i)!;
      out += "#";
    }
    out += token + (i < runEnd ? "-" : " ");
  });
  return out.slice(0, -1) + end;
}

function dropCommas(s: string): string {
  if (!s.includes(",")) return s;
  for (const c of [", li ", ", la ", ",la ", " la, ", " la,", ", o ", ",o ", " o, ", "taso, ", "anu, "]) {
    s = swap(s, c, ` ${trimChars(c, " ,")} `);
  }
  return s;
}

/** Longest first. Excludes everything that is a template (verbs, li, e) rather than a fixed phrase. */
const INFERRED_COMPOUNDS = Object.keys(COMPOUNDS)
  .filter(
    (k) =>
      !k.endsWith("-la") && !k.startsWith("pi-") && !k.endsWith("-ala") && !k.startsWith("li-") && !k.includes("-e-") &&
      !/^(ken|awen|wile|open|pini|seme|kepeken|tawa|poka|sama|tan|lon)-/.test(k),
  )
  .sort((a, b) => b.length - a.length)
  .map((key) => ({ key, spaced: swap(key, "-", " "), dashed: trimChars(key, " -") }));

function markCompounds(s: string, legacy: boolean): string {
  for (const { key, spaced, dashed } of INFERRED_COMPOUNDS) {
    if (!s.includes(spaced)) continue;
    // A stray hyphen in the dictionary made `ilo lukin li` into `ilo-lukinli`.
    const matches = spaced.endsWith(" ") ? legacy && /^[\p{L}\p{N}]/u.test(s.slice(s.indexOf(spaced) + spaced.length)) : wholeWord(spaced).test(s);
    if (!matches) continue;
    const joined = swap(s, spaced, dashed);
    // A match that straddles two compounds is an accident.
    if (joined.includes(`-${key}`) || joined.includes(`${key}-`)) continue;
    // A compound that starts with a number word isn't a number: #nena-ma is just a mountain.
    s = legacy || isNumber(dashed) ? joined : swap(joined, `#${dashed}`, dashed);
  }
  return s;
}

/**
 * If the writer marked any preposition at all, trust that they marked every one.
 * Otherwise mark every candidate, and let the next step take back the silly ones.
 */
function markPrepositions(s: string): string {
  let commaMarked = false;
  for (const p of PREPOSITIONS) {
    if (!s.includes(p)) continue;
    commaMarked = s.includes(`, ${p}`) || s.includes(`,${p}`);
    s = swap(swap(s, `,${p}`, ` ~${p}`), `, ${p}`, ` ~${p}`);
    if (s.includes("~ ~")) fail("Normalization", s);
  }
  if (!commaMarked && !s.includes("~")) for (const p of PREPOSITIONS) s = swap(s, ` ${p}`, ` ~${p}`);
  return s;
}

/** Fixed expressions, found the hard way: by reading everything on the internet written in toki pona. */
const NOT_PREPOSITIONS = [
  " li ~tawa wawa e", " li ~lon wawa e ", "tenpo ~tawa ali la", "kon ~tawa seli li", "kon ~tawa lete li",
  "kon ~tawa telo li", "tenpo ~tawa mi", "li ~tawa anpa ", "li ~tawa kon ", "li ~tawa sewi ", "nasin ~sama ala la",
  "li ~sama lili e ", "kon en ~lon en moli", "li ~tawa suli e", "mi ~lon poka e", "li ~lon poka e", "li ~kepeken sin e",
  "li ~tawa jo wawa e", "tenpo pi mi ~lon sike", "o ~tawa kon e", "li ~kepeken selo pi len kule ala",
];

function unmarkImpossiblePrepositions(s: string): string {
  const unmark = (pattern: string) => {
    if (s.includes(pattern)) s = swap(s, pattern, swap(pattern, "~", ""));
  };
  const each = (patterns: (p: string) => string[]) => PREPOSITIONS.forEach((p) => patterns(p).forEach(unmark));
  const pairs = (f: (a: string, b: string) => void) =>
    PREPOSITIONS.forEach((a) => PREPOSITIONS.forEach((b) => { f(a, b); f(b, a); }));

  NOT_PREPOSITIONS.forEach(unmark);
  unmark(" ~sama o ");
  unmark(" ~sama o, ");
  for (const end of [" ~sama o", " ~sama o!", " ~sama o?", " ~sama o."]) if (s.endsWith(end)) unmark(end);

  each((p) => [` li ~${p} e `]);
  each((p) => [` la ~${p} `]);
  each((p) => [` li ~${p} ala e `]);
  each((p) => [` o ~${p} ala e `]);
  each((p) => [` ~${p} e `]);
  each((p) => [` li ken ~${p}`]);
  each((p) => [`~${p}-`]); // Inside a compound, so opaque.
  each((p) => [`~${p} pi `]);
  for (const p of PREPOSITIONS) if (s.startsWith(`~${p} `)) s = `${p} ${s.slice(p.length + 1)}`;
  each((p) => [` pi ~${p} `]);
  each((p) => [":", "!", "?", "."].map((end) => `~${p}${end}`));
  each((p) => [`~${p} o `, `~${p} li `]);
  each((p) => [`~${p} la `]);
  each((p) => [`~${p}, o `, `~${p}, li `]);
  each((p) => ["anu", "taso"].map((c) => `${c} ~${p}`).filter((start) => s.startsWith(start)));
  for (const p of PREPOSITIONS) if (s.endsWith(`~${p}`)) s = s.slice(0, -p.length - 1) + p;
  each((p) => [` e ~${p}`]);
  // lon poka ma ni: only the first of two is a preposition.
  pairs((a, b) => { s = swap(s, `~${a} ~${b}`, `~${a} ${b}`); });
  pairs((a, b) => { s = swap(s, `~${a} en ~${b}`, `${a} ${b}`); });
  pairs((a, b) => unmark(` li ~${a} en ${b} li `));
  pairs((a, b) => unmark(` li ${a} en ~${b} li `));
  each((p) => [` li ~${p} ala ${p} e `]);
  return s;
}

const VERBS = Object.entries(WORDS).filter(([, g]) => g.vt || g.vi).map(([w]) => w);
/** mi mute isn't "I am many", at least not usually. */
const PRONOUN_MODIFIERS = ["wan", "tu", "mute", "suli"];
const COMPLEX_PRONOUNS = [
  ...["mi", "sina"].flatMap((p) => PRONOUN_MODIFIERS.map((m) => `${p} ${m}`)),
  "mi en sina",
];

/** Put back the li that is missing after mi and sina. */
function restoreLi(s: string): string {
  for (const pronoun of ["mi", "sina"]) {
    if (!s.includes(pronoun)) continue;
    for (const before of ["", "'", "«", "' ", "« ", "taso ", "anu ", "taso, ", "anu, "]) {
      if (!s.startsWith(`${before}${pronoun} `) || s.startsWith(`${before}${pronoun} li `)) continue;
      const rest = s.slice(before.length + pronoun.length + 1);
      const modified = ["suli", "mute", "tu"].some((m) => rest.startsWith(m));
      if (pronoun === "sina" && !modified && s.includes(`sina li ${rest}`)) continue;
      s = `${before}${pronoun} li ${rest}`;
    }
    for (const verb of VERBS) {
      if (!COMPLEX_PRONOUNS.includes(`${pronoun} ${verb}`)) s = swap(s, ` ${pronoun} ${verb} `, ` ${pronoun} li ${verb} `);
    }
  }
  for (const p of COMPLEX_PRONOUNS) {
    if (p !== "mi en sina") s = swap(s, `${p.replace(" ", " li ")} li `, `${p} li `);
  }
  s = swap(s, "mi li en sina li", "mi en sina li ");
  for (const pronoun of ["mi", "sina"]) {
    if (!s.includes(`la ${pronoun}`) || COMPLEX_PRONOUNS.some((p) => s.includes(`la ${p}`))) continue;
    s = s.replace(wholeWord(`la ${pronoun}`), `la ${pronoun} li`);
    if (s.includes(" li li ")) s = s.replace(wholeWord("li li"), "li");
  }
  return s;
}

function repairLiBeforePreposition(s: string): string {
  s = swap(s, "sina ~tawa", " sina li ~tawa");
  s = swap(s, "mi ~tawa", "mi li ~tawa");
  s = swap(s, "mi li ~tawa lon", "mi li tawa ~lon");
  s = swap(s, "e mi li ~tawa", "e mi ~tawa");
  s = swap(s, "sina li ~tawa mi", "sina ~tawa mi");
  return swap(s, "sina li o ", "sina o ");
}

function repairExtraLi(original: string, s: string): string {
  s = swap(s, "taso, sina soweli", "taso, sina li soweli");
  s = swap(s, "taso mi pilin", "taso mi li pilin");
  s = swap(s, "mi li mute o ", "mi mute o ");
  s = swap(s, "mama pi mi li mute o", "mama pi mi mute o");
  if (original.startsWith("mi la ") && s.startsWith("mi li ")) s = `mi la ${s.slice(9)}`;
  for (const [wrong, right] of [
    ["sina li en ", "sina en "], ["mi li en ", "mi en "], ["mi li la ", "mi la "],
    ["taso mi li la ", "taso mi la "], ["sina li la ", "sina la "],
  ] as const) {
    if (s.startsWith(wrong)) s = right + s.slice(wrong.length);
  }
  s = swap(s, "e mi li mute", "e mi mute");
  return swap(s, "mi tu e", "mi li tu e"); // To split something in two.
}

function directQuotes(s: string): string {
  let open = true;
  return s.replace(/'/g, () => {
    open = !open;
    return open ? "»" : "«";
  });
}
