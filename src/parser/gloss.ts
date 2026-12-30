import type { Chain, ComplexChain, Fragment, HeadedPhrase, Predicate, PrepositionalPhrase, Sentence, Word } from "./ast.ts";
import type { Dialect } from "./dialect.ts";
import { fail } from "./errors.ts";
import {
  checkToken, COMPOUNDS, isNeologism, isPomanNumber, looksLikeProperModifier, lookupForm, startsUpper, WORDS,
} from "./lexicon.ts";
import { pluralize } from "./plural.ts";
import { fragmentText, isPlural } from "./render.ts";
import { swap, trimChars, upper } from "./strings.ts";

/**
 * Picks one meaning out of several. The original rolled dice on every word, on
 * purpose: seeing "good friend" and then "simple person" for the same text is
 * the lesson. Pass `() => 0` for the first dictionary meaning every time.
 */
export type Pick = (count: number) => number;
export const firstMeaning: Pick = () => 0;
export const randomMeaning: Pick = (count) => Math.floor(Math.random() * count);

export interface GlossOptions {
  readonly dialect: Dialect;
  readonly partsOfSpeech?: boolean;
  readonly pick?: Pick;
}

type Pos = "noun" | "vi" | "vt" | "interj" | "adj" | "adv" | "prep" | "pronoun" | "kama" | "conditional" | "conj";

/** If a word isn't in the dictionary as an adjective, then try it as a noun, and so on. */
const FALLBACKS: Partial<Record<Pos, readonly Pos[]>> = {
  adj: ["noun", "vi", "vt", "adv"],
  vi: ["vi", "vt", "noun", "adv", "adj"],
  vt: ["vi", "noun", "adv", "adj"],
  noun: ["adv", "adj", "vi", "vt"],
};
const LAST_RESORTS: readonly Pos[] = [
  "kama", "conj", "pronoun", "prep", "interj", "conditional", "adv", "noun", "adj", "vi", "vt",
];

const BODY_VALUES: Record<string, number> = {
  ala: 0, nena: 1, wan: 1, oko: 2, tu: 2, kute: 3, uta: 4, luka: 5, insa: 6, monsi: 7, palisa: 8, lupa: 8, noka: 9,
};
const SUM_VALUES: Record<string, number> = { ala: 0, wan: 1, tu: 2, luka: 5, mute: 20, ali: 100, ale: 100 };
const POMAN_VALUES: Record<string, number> = { W: 1, T: 2, L: 5, M: 20, A: 100 };

const isInteger = (s: string): boolean => /^[+-]?\d+$/.test(s) && Math.abs(Number(s)) <= 2147483647;

/** The value of a number word: 243 for AAMMTW, 123 for nena-oko-kute (Body) and 7 for luka-tu (Half Stupid). */
export function numberValue(text: string, dialect: Dialect): string {
  const legacy = dialect.bugCompatible;
  const n = text.startsWith("#") ? text.slice(1) : text;
  if (n.length === 1 && !/\d/.test(n) && legacy) fail("Argument", `Too short to be a number: ${n}`);
  if (isInteger(n)) return n;
  if (isPomanNumber(n)) {
    const values = legacy ? { ...POMAN_VALUES, M: 100 } : POMAN_VALUES;
    return String([...n].reduce((sum, c) => sum + (values[c] ?? fail("ArgumentOutOfRange", `Unexpected letter ${c}`)), 0));
  }
  const parts = n.split("-");
  const lookup = (table: Record<string, number>, part: string) =>
    table[part] ?? fail(table === BODY_VALUES ? "KeyNotFound" : "ArgumentOutOfRange", `“${part}” isn't a ${dialect.numberType} number, maybe pick another number system?`);
  if (dialect.numberType === "Half Stupid" || dialect.numberType === "Stupid" || (dialect.numberType === "Poman" && !legacy)) {
    const values = legacy ? { ...SUM_VALUES, ali: 5, ale: 5 } : SUM_VALUES;
    return String(parts.reduce((sum, p) => sum + lookup(values, p), 0));
  }
  if (legacy) {
    // In C#, 10 ^ i is exclusive or.
    return String(parts.reduceRight((sum, p, i) => sum + ((lookup(BODY_VALUES, p) * 10) ^ i), 0));
  }
  return String(Number(parts.map((p) => lookup(BODY_VALUES, p)).join("")));
}

/**
 * Gloss a sentence into something English-like. "Yeah, I know, it ain't google
 * translate." Words are put in English order, but no grammar is attempted.
 */
export function gloss(sentence: Sentence, options: GlossOptions): string {
  const { dialect } = options;
  const legacy = dialect.bugCompatible;
  const withPos = options.partsOfSpeech ?? false;
  const pick = options.pick ?? randomMeaning;
  const out: string[] = [];

  const choose = (meanings: readonly string[]): string => meanings[pick(meanings.length)] ?? meanings[0]!;
  const label = (text: string, pos: Pos, show = withPos): string => (show ? `${text}(${pos})` : text);
  const isError = (s: string): boolean => s.startsWith("[Error");

  function compoundMeaning(raw: string): string {
    checkToken(raw);
    const text = trimChars(raw, ",«»");
    if (!text.includes("-") || text.includes(" ")) fail("ArgumentNull", `Compound words must have dashes, but no spaces: ${text}`);
    if (/[. ?!]/.test(text)) fail("InvalidLetterSet", `Words must not have spaces or punctuation: ${text}`);
    const meanings = COMPOUNDS[lookupForm(text)];
    return meanings ? choose(meanings) : `[missing map for ${text}]`;
  }

  /** Dictionary meaning of one untagged word. */
  function meaning(text: string, pos: Pos): string {
    const isMarkedNumber = text.startsWith("#");
    // #tu-wan used to be mistaken for a compound word.
    if (text.includes("-") && (legacy || !(isMarkedNumber || isInteger(text)))) {
      const known = compoundMeaning(text);
      return legacy || !known.startsWith("[") ? known : text;
    }
    if (isMarkedNumber || isInteger(text)) return numberValue(text, dialect);
    const lookup = lookupForm(text);
    if (isNeologism(lookup)) return legacy ? text : text.replace(/^\+/, "");
    if (startsUpper(lookup)) {
      const name = trimChars(text, ",«»");
      if (looksLikeProperModifier(lookup)) return name;
      if (legacy) checkForeign(name);
      return legacy ? `"${name}"` : swap(name, "*", " ");
    }
    const entry = Object.hasOwn(WORDS, lookup) ? WORDS[lookup]! : undefined;
    if (!entry) return legacy ? `[missing map for ${text}]` : text;
    const meanings = entry[pos];
    if (meanings) return choose(meanings);
    return upper(text[0]!) === text[0] ? text : `[Error ${pos} ${text} en]`;
  }

  function wordAs(w: Word, pos: Pos, show = withPos): string {
    if (w.head === undefined || !w.tags) return label(meaning(w.text, pos), pos, show);
    const tag = (t: string): string => {
      const m = label(meaning(t, pos), pos, show);
      return legacy || !isError(m) ? m : bestMeaning({ type: "word", text: t }, pos);
    };
    return [label(meaning(w.head, pos), pos, show), ...w.tags.map(tag)].join(" ");
  }

  function bestMeaning(w: Word, pos: Pos): string {
    const first = wordAs(w, pos);
    if (!isError(first)) return first;
    for (const alternative of [...(FALLBACKS[pos] ?? []), ...LAST_RESORTS]) {
      const attempt = wordAs(w, alternative);
      if (!isError(attempt)) return attempt;
    }
    return legacy ? first : w.text;
  }

  function phrase(p: HeadedPhrase): void {
    for (const m of p.modifiers) out.push(bestMeaning(m, "adj"));
    // jan Mato is Mato, not "person Mato".
    if (p.head.text === "jan" && p.modifiers.some((m) => m.text[0] === upper(m.text[0]!))) return;
    let noun = bestMeaning(p.head, "noun");
    if (isPlural(p) && !["I", "we", "he", "she", "it", "they"].includes(legacy ? noun : noun.replace(/\(.*/, ""))) {
      noun = legacy ? pluralize(noun) : noun.replace(/^[^(]+/, pluralize);
    }
    out.push(noun);
    if (!legacy) p.prepositional.forEach(prepositional);
  }

  const joiner = (particle: ComplexChain["particle"]): string => label(particle === "pi" ? "of" : "and", "conj");
  function chain(c: Chain | ComplexChain): void {
    if (c.type === "chain") {
      c.phrases.forEach((p, i) => {
        if (i > 0 && !legacy) out.push(joiner(c.particle));
        phrase(p);
      });
      return;
    }
    c.chains.forEach((sub, i) => {
      // The original asked the wrong chain for its particle, so that "jan en meli" was "man of woman".
      if (i > 0) out.push(joiner(legacy ? sub.particle : c.particle));
      chain(sub);
    });
  }

  function prepositional(p: PrepositionalPhrase): void {
    out.push(bestMeaning(p.preposition, "prep"));
    chain(p.complement);
  }

  function fragment(f: Fragment): void {
    // tenpo-ni-la and friends have an entry of their own.
    const text = swap(fragmentText(f), " ", "-");
    const key = (legacy ? text.endsWith("la") : text.endsWith("-la")) ? text : `${text}-la`;
    const known = legacy ? compoundMeaning(key) : Object.hasOwn(COMPOUNDS, key) ? choose(COMPOUNDS[key]!) : "[";
    if (!known.startsWith("[")) out.push(known);
    else if (Array.isArray(f)) (f as readonly PrepositionalPhrase[]).forEach(prepositional);
    else chain(f as ComplexChain);
  }

  function predicate(p: Predicate, index: number): void {
    // The original meant to say "please, you must", but compared objects by reference and never did.
    out.push(index > 0 ? "and" : p.particle === "o" && !legacy ? "please, you must" : "is");
    if (p.verb) {
      const { head, modals, adverbs } = p.verb;
      const pos: Pos = p.directs ? "vt" : "vi";
      const asVerb = wordAs(head, pos, false);
      if (asVerb.includes("Error") && modals.length === 0) {
        // Not a verb, so it must be a noun, or an adjective: jan li laso.
        for (const a of adverbs) out.push(bestMeaning(a, "adj"));
        out.push(bestMeaning(head, wordAs(head, "noun").includes("Error") ? "adj" : "noun"));
      } else {
        for (const m of modals) out.push(bestMeaning(m, "vi"));
        for (const a of adverbs) out.push(bestMeaning(a, "adv"));
        out.push(legacy ? asVerb : bestMeaning(head, pos));
      }
    }
    if (p.nominal) chain(p.nominal);
    if (p.possessive && !legacy) {
      out.push(joiner("pi"));
      chain(p.possessive);
    }
    p.directs?.chains.forEach((c, i) => {
      if (i > 0) out.push("and");
      chain(c);
    });
    p.prepositional?.forEach(prepositional);
  }

  function simple(s: Sentence): void {
    if (s.type === "comment" || s.type === "symbols" || s.type === "conditional") return;
    if (legacy && s.type !== "exclamation" && s.type !== "sentence") chain(s.nominal);
    if (legacy && s.type === "exclamation") phrase(s.phrase);
    if (!legacy && s.type === "sentence") {
      if (s.conjunction) out.push(bestMeaning({ type: "word", text: s.conjunction }, "conj"));
      for (const v of s.headVocatives) {
        chain(v);
        out.push(",");
      }
    }
    (legacy ? s.fragments : s.fragments.toReversed()).forEach(fragment);
    if (!legacy && (s.type === "vocative" || s.type === "fragment")) chain(s.nominal);
    if (!legacy && s.type === "exclamation") phrase(s.phrase);
    if (s.type !== "sentence") return;
    if (s.subjects) chain(s.subjects);
    s.predicates.forEach(predicate);
    if (!legacy && s.tagQuestion) out.push(", right");
  }

  if (sentence.type === "conditional") {
    for (const p of legacy ? sentence.preconditions.toReversed() : sentence.preconditions) {
      out.push("if");
      simple(p);
    }
    out.push(", then");
    simple(sentence.conclusion);
  } else {
    simple(sentence);
  }

  let text = out.filter((t) => t !== "" && !/^[<>{}[\]()#]$/.test(t)).join(" ");
  if (!legacy) text = swap(text, " ,", ",");
  if (!legacy && sentence.type === "conditional") text += sentence.conclusion.punctuation ?? ".";
  text += sentence.punctuation ?? (sentence.type === "sentence" && sentence.tagQuestion ? "?" : "");
  return legacy ? swap(text, "and of of", "") : text;
}

function checkForeign(text: string): void {
  if (!(text.startsWith('"') && text.endsWith('"'))) fail("InvalidLetterSet", `Foreign text must be in double quotes: ${text}`);
}
