import type { Chain, ComplexChain, Fragment, HeadedPhrase, Predicate, PrepositionalPhrase, Sentence, VerbPhrase, Word } from "./ast.ts";
import type { Dialect } from "./dialect.ts";
import { looseyGoosey } from "./dialect.ts";
import { fail } from "./errors.ts";
import {
  isCompound, isForeign, isMarkedPreposition, isNeologism, isNumber, isParticle, isProperModifier, LI_PI, SEMANTICALLY_PLURAL,
} from "./lexicon.ts";
import { lettersOnly, swap } from "./strings.ts";

/**
 * text: ordinary toki pona. brackets: the sentence diagram. html: colorized by
 * part of speech, and escaped, so it is safe to put in a page.
 */
export type Format = "text" | "brackets" | "html";

export const escapeHtml = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const span = (cls: string, text: string): string => `<span class="${cls}">${escapeHtml(text)}</span>`;

const DELIMITERS = "<>{}[]()#";

function join(tokens: readonly string[], format: Format): string {
  if (format === "html") return tokens.join(" ");
  if (format === "text") return tokens.filter((t) => t !== "" && !(t.length === 1 && DELIMITERS.includes(t))).join(" ");
  return tightenBrackets(tokens.join(" "));
}

/** Close up the spaces just inside brackets, and just inside pairs of pipes. */
function tightenBrackets(s: string): string {
  let out = "";
  let expectOpeningPipe = true;
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== " ") {
      out += s[i];
      continue;
    }
    const before = s[i - 1];
    const after = s[i + 1];
    if (i === 0 || (i > 1 && before === " ")) continue;
    if ("<{[(#\\".includes(before!)) continue;
    if (after !== undefined && ">}])/".includes(after)) continue;
    if ((expectOpeningPipe && before === "|") || (!expectOpeningPipe && after === "|")) {
      expectOpeningPipe = !expectOpeningPipe;
      continue;
    }
    out += " ";
  }
  return out;
}

const particle = (p: string, format: Format): string => (format === "html" ? span("function", p) : p);
const bracketed = (format: Format, open: string, tokens: string[], close: string): string[] =>
  format === "brackets" ? [open, ...tokens, close] : tokens;

/** The part of speech markers, seen as CSS classes. */
export function wordClass(text: string): string | undefined {
  if (isMarkedPreposition(text)) return "prep";
  if (text.startsWith("#") && isNumber(text)) return "number";
  if (isCompound(text)) return "compound";
  if (isProperModifier(text)) return "proper";
  if (isForeign(text)) return "foreign";
  if (isNeologism(text)) return "neologism";
  return undefined;
}

function plainWord(text: string, format: Format): string {
  if (format !== "html") return text;
  const cls = wordClass(text);
  return cls ? span(cls, text) : escapeHtml(text);
}

function wordText(w: Word, format: Format): string {
  if (w.head === undefined || !w.tags) return plainWord(w.text, format);
  const head = plainWord(w.head, format);
  const tags = w.tags.map((t) => plainWord(t, format)).join(" ");
  if (format === "html") return `${head} <span class="conjunction">${tags}</span>`;
  return format === "brackets" ? `${head} |${tags}| ` : `${head} ${tags}`;
}

const PRONOUNS = ["ona", "mi", "sina"];

function phraseText(p: HeadedPhrase, format: Format): string {
  const head = wordText(p.head, format);
  const tokens = [format === "html" && PRONOUNS.includes(p.head.text) ? `<span class="anaphora">${head}</span>` : head];
  if (p.modifiers.length > 0) tokens.push(...bracketed(format, "(", p.modifiers.map((m) => wordText(m, format)), ")"));
  for (const pp of p.prepositional) tokens.push(...bracketed(format, "(", prepositionalTokens(pp, format), ")"));
  return join(tokens, format);
}

function chainTokens(c: Chain | ComplexChain, format: Format): string[] {
  const tokens: string[] = [];
  if (c.type === "chain") {
    c.phrases.forEach((p, i) => {
      if (i > 0 && !isParticle(tokens.at(-1)!)) tokens.push(particle(c.particle, format));
      tokens.push(phraseText(p, format));
    });
    return tokens;
  }
  // en and pi go between, e goes in front of every one.
  c.chains.forEach((sub, i) => {
    if (i > 0 || c.particle === "e") tokens.push(particle(c.particle, format));
    tokens.push(...chainTokens(sub, format));
  });
  const simple = c.chains[0]?.type === "chain";
  return bracketed(format, simple ? "(-" : "{", tokens, simple ? "-)" : "}");
}

export const chainText = (c: Chain | ComplexChain, format: Format = "text"): string => join(chainTokens(c, format), format);

const prepositionalTokens = (p: PrepositionalPhrase, format: Format): string[] => [
  wordText(p.preposition, format),
  ...chainTokens(p.complement, format),
];

const isPrepositional = (f: Fragment): f is readonly PrepositionalPhrase[] => Array.isArray(f);
const fragmentTokens = (f: Fragment, format: Format): string[] =>
  isPrepositional(f) ? f.flatMap((p) => prepositionalTokens(p, format)) : chainTokens(f, format);
export const fragmentText = (f: Fragment): string =>
  isPrepositional(f) ? f.map((p) => `${join(prepositionalTokens(p, "text"), "text")} `).join("") : chainText(f);

function verbTokens(v: VerbPhrase, format: Format): string[] {
  const slashed = (ws: readonly Word[]) => (ws.length === 0 ? [] : bracketed(format, "\\", ws.map((w) => (format === "html" ? escapeHtml(w.text) : w.text)), "/"));
  return [
    ...slashed(v.modals),
    (format === "brackets" ? "%" : "") + wordText(v.head, format),
    ...slashed(v.adverbs),
  ];
}

function predicateTokens(p: Predicate, format: Format, dialect: Dialect): string[] {
  const tokens: string[] = [];
  if (p.nominal) tokens.push(...chainTokens(p.nominal, format));
  else if (p.verb) tokens.push(...verbTokens(p.verb, format));
  else if (p.possessive) {
    const possessor = chainTokens(p.possessive, format);
    const braces = dialect.bugCompatible && format === "html"; // They used to leak into the HTML.
    tokens.push(particle("pi", format), ...(braces ? ["{", ...possessor, "}"] : bracketed(format, "{", possessor, "}")));
  }
  if (p.directs) tokens.push(...chainTokens(p.directs, format));
  for (const pp of p.prepositional ?? []) tokens.push(...prepositionalTokens(pp, format));
  return tokens;
}

function sentenceTokens(s: Sentence, format: Format, dialect: Dialect): string[] {
  if (s.type === "symbols") return [format === "html" ? escapeHtml(s.text) : s.text];
  if (s.type === "comment" || s.type === "conditional") return [render(s, format, dialect)];

  const tokens: string[] = [];
  const pipes = (text: string) => {
    if (format === "html") tokens.push(span("conjunction", text));
    else tokens.push(...bracketed(format, "|", [text], "|"));
  };
  const introduce = (parts: string[], p: string) => tokens.push(...bracketed(format, "{", [...parts, particle(p, format)], "}"));
  const fragments = () => {
    for (const f of s.fragments.toReversed()) introduce(fragmentTokens(f, format), "la");
  };

  if (s.type !== "sentence") {
    // The original lost these: `tenpo ni la jan o!` came back as `jan o!`
    if (!dialect.bugCompatible) fragments();
    if (s.type === "exclamation") tokens.push(phraseText(s.phrase, format));
    else tokens.push(...chainTokens(s.nominal, format), particle(s.type === "vocative" ? "o" : "la", format));
    return tokens;
  }

  if (s.conjunction) pipes(s.conjunction);
  for (const v of s.headVocatives) introduce(chainTokens(v, format), "o");
  fragments();

  if (s.subjects) {
    if (s.hortative) tokens.push(particle("o", format));
    const subject = chainText(s.subjects, format);
    const isDummy = subject.includes("jan") && subject.includes("Sanwan");
    tokens.push(...bracketed(format, "[", isDummy ? [] : [subject], "]"));
  }

  const dropLi = isBarePronoun(s);
  const predicates = s.predicates.flatMap((p, i) => [
    ...(i === 0 && dropLi && p.particle === "li" ? [] : [particle(p.particle, format)]),
    ...predicateTokens(p, format, dialect),
  ]);
  tokens.push(...bracketed(format, "<", predicates, ">"));
  if (s.tagQuestion) pipes("anu seme");
  return tokens;
}

function isBarePronoun(s: Sentence): boolean {
  if (s.type !== "sentence" || !s.subjects) return false;
  const subject = chainText(s.subjects);
  return subject === "mi" || subject === "sina";
}

/** Turn a parsed sentence back into a string. */
export function render(s: Sentence, format: Format = "text", dialect: Dialect = looseyGoosey): string {
  if (s.type === "comment") {
    return format === "html" ? `<span class="comment">${escapeHtml(s.text)}</span>` : s.text;
  }
  const tokens =
    s.type === "conditional"
      ? [
          // `S la S la S` used to come back with the conditions swapped and a la short.
          ...(dialect.bugCompatible ? s.preconditions.toReversed() : s.preconditions).flatMap((p, i) => [
            ...(i > 0 && !dialect.bugCompatible ? [particle("la", format)] : []),
            ...sentenceTokens(p, format, dialect),
          ]),
          particle("la", format),
          ...sentenceTokens(s.conclusion, format, dialect),
        ]
      : sentenceTokens(s, format, dialect);
  if (tokens.at(-1) === "li") fail("TpSyntax", "Something went wrong, the sentence ends in li.");

  const punctuation =
    s.type === "conditional" ? (s.conclusion.punctuation ?? ".") : (s.punctuation ?? (asksSeme(s) ? "?" : ""));
  let out = join(tokens, format) + (punctuation ?? "");

  checkMiSinaLi(s, dialect.bugCompatible || format === "text" ? out : render(s, "text", dialect), dialect);

  if (out.includes(LI_PI)) {
    // Only inside foreign text. The original gave up here.
    if (dialect.bugCompatible) fail("TpSyntax", "The marker for li pi shouldn't be here anymore.");
    out = swap(out, LI_PI, "pi");
  }
  out = swap(out, "~", ", ");
  while (out.includes(" , ")) out = swap(out, " , ", ", ");
  if (format === "html") out = swap(out, ' <span class="prep">,', '<span class="prep">,');
  return out;
}

/** `mi li moku` is an error, and this parser will tell you so. */
function checkMiSinaLi(s: Sentence, rendered: string, dialect: Dialect): void {
  if (!/mi|sina/.test(rendered) || !/mi li|sina li/.test(s.original)) return;
  if (lettersOnly(rendered) === lettersOnly(s.original)) return;
  if (dialect.bugCompatible && !(s.type === "sentence" && s.subjects)) fail("NullReference", "There is no subject.");
  if (isBarePronoun(s)) {
    fail("TpSyntax", `li must be skipped when mi or sina is the whole subject. You wrote “${s.original.trim()}”, I expected “${rendered}”.`);
  }
}

const phraseAsks = (p: HeadedPhrase): boolean => p.head.text === "seme" || p.modifiers.some((m) => m.text === "seme");
const chainAsks = (c: Chain | ComplexChain): boolean =>
  c.type === "chain" ? c.phrases.some(phraseAsks) : c.chains.some(chainAsks);

function asksSeme(s: Sentence): boolean {
  if (s.type !== "sentence") return false;
  return (
    (s.subjects !== undefined && chainAsks(s.subjects)) ||
    s.predicates.some(
      (p) =>
        p.verb?.head.text === "seme" ||
        (p.directs !== undefined && chainAsks(p.directs)) ||
        (p.prepositional ?? []).some((pp) => chainAsks(pp.complement)),
    )
  );
}

export const isPlural = (p: HeadedPhrase): boolean => p.modifiers.some((m) => SEMANTICALLY_PLURAL.includes(m.text));
