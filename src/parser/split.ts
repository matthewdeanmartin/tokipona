import { fail } from "./errors.ts";
import { PREPOSITIONS } from "./lexicon.ts";
import { END, START, swap, wholeWord } from "./strings.ts";

const need = (s: string): string => (s === "" ? fail("Argument", "Impossible to parse an empty phrase.") : s);
const trimmed = (parts: string[]): string[] => parts.map((p) => p.trim());
const nonEmpty = (parts: string[]): string[] => trimmed(parts).filter((p) => p !== "");

const BEFORE_E = new RegExp(String.raw`\s(?=${START}e${END})`, "u");
const BEFORE_LA = new RegExp(String.raw`\s(?=${START}la${END})`, "u");
const BEFORE_LI_OR_O = new RegExp(String.raw`\s(?=li${END}|o${END})`, "u");
const BEFORE_PREPOSITION = new RegExp(String.raw`\s(?=${PREPOSITIONS.map((p) => `~${p}${END}`).join("|")})`, "u");

/** Particles stay attached to the front of the part they introduce. */
export const splitOnE = (s: string): string[] => s.split(BEFORE_E);
export const splitOnLa = (s: string): string[] => nonEmpty(need(s).split(BEFORE_LA));
export function splitOnLiOrO(s: string): string[] {
  const parts = nonEmpty(need(s).split(BEFORE_LI_OR_O));
  return parts.length === 0 ? fail("InvalidOperation", `Nothing to parse in: ${s}`) : parts;
}

/** Particles are dropped. */
export const splitOnO = (s: string): string[] => nonEmpty(need(s).split(wholeWord("o")));
export function splitOnEn(s: string): string[] {
  need(s);
  if (s.includes("-en-") && !s.includes(" en ")) return [s];
  return trimmed(s.split(wholeWord("en")));
}

/** pi inside a compound (tomo-pi-telo-nasa) or foreign text (*pi*) is opaque. */
const HIDDEN_DASH = "ZZZZZZZZZZZZ";
const HIDDEN_STAR = "VVVVVVVVVVV";
export function splitOnPi(s: string): string[] {
  const hidden = swap(swap(need(s), "-pi-", HIDDEN_DASH), "*pi*", HIDDEN_STAR);
  const parts = trimmed(hidden.split(wholeWord("pi")));
  if (parts.includes("")) fail("TpSyntax", `There is a pi with nothing before or after it: ${s}`);
  return parts.map((p) => swap(swap(p, HIDDEN_DASH, "-pi-"), HIDDEN_STAR, "*pi*"));
}

/**
 * Explicit markers are what make this possible: only a word marked with ~ starts
 * a prepositional phrase.
 */
export function splitOnPrepositions(s: string): string[] {
  const parts = nonEmpty(need(s).split(BEFORE_PREPOSITION));
  if (parts.some((p) => p.includes(" ~"))) fail("InvalidOperation", `~ marks something that isn't a preposition: ${s}`);
  if (parts.length === 0) fail("InvalidOperation", `Nothing to parse in: ${s}`);
  // Change our mind: a "preposition" with a direct object, or with nothing after it, was a verb all along.
  return parts.map((p) => (p.includes(" e ") || !p.includes(" ") ? swap(p, "~", "") : p));
}
