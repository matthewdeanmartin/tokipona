import { COMPOUNDS } from "./data/compounds.ts";
import { WORDS } from "./data/words.ts";
import { fail, TpError } from "./errors.ts";
import { isBlank, lower, trimChars, upper, words } from "./strings.ts";

export { COMPOUNDS, WORDS };

/** Stands in for the pi of `li pi`, which would otherwise look like a pi with nothing before it. */
export const LI_PI = "XXXXZiXXXX";
/** Implied subject of `x la o moku!`. Everybody's favourite invisible person. */
export const DUMMY_SUBJECT = "jan Sanwan";

/** Words that can be a preposition. All of them can also be something else, which is the whole problem. */
export const PREPOSITIONS = ["kepeken", "tawa", "poka", "sama", "tan", "lon"] as const;
const PREPOSITION_SET: ReadonlySet<string> = new Set(PREPOSITIONS);
export const isPrepositionWord = (w: string): boolean => PREPOSITION_SET.has(w);

/** These can't be content words ever, ever, ever. */
const NON_CONTENT = new Set(["la", "li", "o", "pi", "e"]);
const CONJUNCTIONS = new Set(["en", "anu", "taso"]);
export const isNonContentParticle = (w: string): boolean => NON_CONTENT.has(w);
export const isParticle = (w: string): boolean => NON_CONTENT.has(w) || CONJUNCTIONS.has(w);

/** kama and tawa are deliberately absent: "category of their own". */
const MODALS = ["ken", "awen", "wile", "open", "pini", "seme"];
export const isModal = (w: string): boolean => MODALS.includes(w);

export const TAG_WORDS = ["kin", "ala"];
const EXCLAMATIONS = ["a", "ala", "ike", "jaki", "mu", "o", "pakala", "pona", "toki"];
export const isExclamation = (s: string): boolean => EXCLAMATIONS.includes(trimChars(s, ",«»! "));

export const SEMANTICALLY_PLURAL = ["mute", "kulupu", "tu"];

export const STUPID_NUMBERS = ["ala", "wan", "tu"];
export const HALF_STUPID_NUMBERS = ["ala", "wan", "tu", "luka", "mute", "ali", "ale"];
export const BODY_NUMBERS = [
  "ala", "nena", "wan", "oko", "tu", "kute", "uta", "luka", "insa", "monsi", "palisa", "lupa", "noka",
];
const ALL_NUMBERS = new Set([...HALF_STUPID_NUMBERS, ...BODY_NUMBERS]);

/** Roman-ish numerals built from the initials of wan, tu, luka, mute, ale. */
export const isPomanNumber = (w: string): boolean => /^[WTLMA]*$/.test(w.replace(/[#"]/g, ""));

export const isWord = (w: string): boolean => Object.hasOwn(WORDS, w);
export const lookupForm = (w: string): string => trimChars(w, "~,«»! ");

export const startsUpper = (w: string): boolean => {
  const bare = trimChars(w, "~#'");
  return !isBlank(w) && bare !== "" && upper(bare[0]!) === w[0];
};

const TP_LETTERS = /^[jklmnpstwaeiou]+$/;
const FORBIDDEN_SYLLABLES = /ji|wu|wo|ti|nm|nn/;
const SYLLABLES = new RegExp(
  [
    String.raw`([0-9-]+)`,
    String.raw`(#[0-9-]+)`,
    String.raw`["][a-zA-Z0-9\*\?.!]*["]`,
    String.raw`\b([JKLMNPSTW]?[aeiou][n]?([jklmnpstw][aeiou][n]?-?)*)\b`,
    String.raw`\b([AEIOU][n]?([jklmnpstw][aeiou][n]?-?)*)\b`,
    String.raw`\b([aeiou])\b`,
    String.raw`\b(([jklmnpstw]?[aeiou][n]?-?)*)\b`,
    String.raw`\b([aeiou][n]?-?)\b`,
    String.raw`\b([AEIOU][n]?-?)\b`,
  ].join("|"),
  "g",
);

const phonologyMemo = new Map<string, boolean>();
/** Could this be a toki pona word: right letters, legal syllables, sane capitals. */
export function isValidPhonology(value: string): boolean {
  let ok = phonologyMemo.get(value);
  if (ok === undefined) {
    const low = lower(value);
    ok =
      TP_LETTERS.test(low) &&
      !FORBIDDEN_SYLLABLES.test(low) &&
      [...value.matchAll(SYLLABLES)].some((m) => m[0] === value);
    if (phonologyMemo.size > 20000) phonologyMemo.clear();
    phonologyMemo.set(value, ok);
  }
  return ok;
}

/** Marked with ~, the explicit preposition marker. */
export const isMarkedPreposition = (w: string): boolean => w.startsWith("~") && PREPOSITION_SET.has(w.slice(1));

export function isNumber(value: string): boolean {
  const v = value.startsWith("#") ? value.slice(1) : value;
  return /^[0-9.-]*$/.test(v) || /^[WTLMA]*$/.test(v) || v.split("-").every((p) => ALL_NUMBERS.has(p));
}

export const isForeign = (s: string): boolean =>
  !s.includes(" ") && ((s.startsWith('"') && s.endsWith('"')) || s.includes("*"));

export function isCompound(value: string): boolean {
  return value.includes("-") && value.split("-").every((part) => canBeWord(part));
}

export function isProperModifier(value: string): boolean {
  if (value === "") fail("ArgumentOutOfRange", "An empty word, probably a stray comma.");
  if (value[0] !== upper(value[0]!)) return false;
  if (/^[#"~]/.test(value)) return false;
  return isValidPhonology(value) && value.slice(1) === lower(value.slice(1));
}

/** Weak test, only checks capitalization, not phonotactics. */
export const looksLikeProperModifier = (w: string): boolean => TP_LETTERS.test(lower(w)) && startsUpper(w);

/** Valid toki pona that isn't in the dictionary. An explicit neologism starts with +. */
export function isNeologism(value: string): boolean {
  const v = value.startsWith("+") ? value.slice(1) : value;
  return !isWord(v) && !startsUpper(v) && isValidPhonology(v);
}

/** A word that passes no check at all: not in the dictionary, and not any recognised special token. */
function failsAllChecks(value: string): boolean {
  return !(
    isWord(lookupForm(value)) ||
    isMarkedPreposition(value) ||
    isNumber(value) ||
    isCompound(value) ||
    isProperModifier(value) ||
    isForeign(value) ||
    isNeologism(value)
  );
}

const stripBrackets = (value: string): string => trimChars(trimChars(value, "«»"), "[]");

export const isUnrecognised = (value: string): boolean => failsAllChecks(stripBrackets(value));

/** Reject things that cannot be a single token, whatever kind of token it is. */
export function checkToken(text: string): void {
  if (text.endsWith(" ") && text !== " ") fail("InvalidOperation", "Untrimmed word.");
  if (isBlank(text)) fail("ArgumentNull", "Expected a word, found nothing.");
  if (text.includes(" ") && !looksTagged(text)) {
    fail("ArgumentNull", `A single word can't contain a space. Use *, - or other punctuation to join: ${text}`);
  }
  if (/[\n\t]/.test(text)) fail("ArgumentNull", `A single word can't contain a line break or tab: ${text}`);
}

const looksTagged = (s: string): boolean => {
  if (s.includes("ala") || s.includes("kin")) return true;
  const parts = s.split(" ");
  return new Set(parts).size !== parts.length;
};

/** Check and clean one word, or throw. */
export function validWord(raw: string): string {
  checkToken(raw);
  const text = trimChars(raw, ",");
  const bare = stripBrackets(text);
  if (/[. ?!\n\r]/.test(bare) && !isForeign(bare)) {
    fail("InvalidLetterSet", `Words must not have spaces or punctuation (other than the preposition marker ~): ${bare}`);
  }
  if (failsAllChecks(bare)) {
    fail("InvalidOperation", `“${bare}” isn't a word, name, number, compound or anything else I recognise.`);
  }
  return text;
}

function canBeWord(raw: string): boolean {
  try {
    validWord(raw);
    return true;
  } catch (e) {
    if (e instanceof TpError) return false;
    throw e;
  }
}

/** Rejoin compounds whose hyphens were typed with spaces around them. */
export function splitWords(phrase: string): string[] {
  const parts = words(phrase);
  if (!parts.some((p) => p.includes("-"))) return parts;
  const merged: string[] = [];
  let compound: string[] = [];
  parts.forEach((word, i) => {
    if (word === "-" || parts[i + 1] === "-" || (i > 1 && parts[i - 1] === "-")) {
      compound.push(word);
    } else if (compound.length > 0) {
      merged.push(compound.join(""));
      compound = [];
    } else {
      merged.push(word);
    }
  });
  if (compound.length > 0) merged.push(compound.join(""));
  return merged;
}
