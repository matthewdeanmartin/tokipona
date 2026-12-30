import { MODIFIERS, NOUNS, TRANSITIVE } from "./data/glosses.ts";
import { pickFrom, type Rng } from "./random.ts";

const MODALS = ["awen", "kama", "ken", "open", "pini", "wile"];
const PREPOSITIONS = ["kepeken", "lon", "poka", "sama", "tan", "tawa"];
/** Pronouns would need rules of their own, and a question word makes a statement strange. */
const KEEP_OUT = new Set(["mi", "sina", "ona", "ni", "seme", "anu", "taso", "ala", "o", "a", "kin", "mu", ...PREPOSITIONS]);
const words = (table: Readonly<Record<string, string>>, out: ReadonlySet<string>): string[] => Object.keys(table).filter((w) => !out.has(w));

const nouns = words(NOUNS, KEEP_OUT);
const modifiers = [...words(MODIFIERS, KEEP_OUT), "mi", "sina", "ona", "ni"];
const verbs = words(TRANSITIVE, new Set([...KEEP_OUT, ...MODALS, "jo"])).concat("jo");

/** When it happened, for the sentences that say so. */
const TIMES: readonly [below: number, words: string][] = [
  [0.05, "tenpo pini la "], [0.1, "tenpo lili la "], [0.15, "tenpo kama la "],
  [0.17, "tenpo suno ni la "], [0.18, "tenpo pimeja la "], [0.19, "tenpo ni la "],
];

function nounPhrase(rng: Rng): string {
  const modified = (n: number): string => [pickFrom(nouns, rng), ...Array.from({ length: n }, () => pickFrom(modifiers, rng))].join(" ");
  const few = Math.floor(rng() * 2);
  return rng() < 0.5 ? modified(few) : `${modified(few)} pi ${modified(1)}`;
}

const prepositionalPhrases = (rng: Rng): string =>
  Array.from({ length: Math.floor(rng() * 3) }, () => ` ${pickFrom(PREPOSITIONS, rng)} ${nounPhrase(rng)}`).join("");

function verbPhrase(rng: Rng): string {
  const modal = rng() < 0.5 ? `${pickFrom(MODALS, rng)} ` : "";
  const verb = pickFrom(verbs, rng);
  const objects = rng() < 0.75 ? Array.from({ length: 1 + Math.floor(rng() * 2) }, () => ` e ${nounPhrase(rng)}`).join("") : "";
  return ` li ${modal}${verb}${objects}${prepositionalPhrases(rng)}`;
}

/** Subject and predicate: a noun, a place, or one or two verbs. */
function clause(rng: Rng): string {
  const subject = nounPhrase(rng);
  const kind = rng();
  if (kind < 0.25) return `${subject} li ${nounPhrase(rng)}`;
  if (kind < 0.35) return `${subject} li ${pickFrom(PREPOSITIONS, rng)} ${nounPhrase(rng)}`;
  return subject + Array.from({ length: 1 + Math.floor(rng() * 2) }, () => verbPhrase(rng)).join("");
}

function sentence(rng: Rng): string {
  const when = rng();
  const time = TIMES.find(([below]) => when < below)?.[1] ?? "";
  return `${time}${rng() < 0.25 ? `${clause(rng)} la ` : ""}${clause(rng)}.`;
}

/** Paragraphs of four sentences that obey the grammar and mean nothing. */
export const lorem = (paragraphs: number, rng: Rng): string[] =>
  Array.from({ length: paragraphs }, () => Array.from({ length: 4 }, () => sentence(rng)).join(" "));
