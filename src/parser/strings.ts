import { fail } from "./errors.ts";

/** Replace every occurrence, literally ($ is not special). */
export const swap = (s: string, from: string, to: string): string => s.split(from).join(to);

/** Trim any of the given characters from both ends. */
export function trimChars(s: string, chars: string): string {
  let a = 0;
  let b = s.length;
  while (a < b && chars.includes(s[a]!)) a++;
  while (b > a && chars.includes(s[b - 1]!)) b--;
  return s.slice(a, b);
}

export const isBlank = (s: string): boolean => s.trim() === "";

/** Length-preserving lower/upper casing, so indexes keep lining up. */
const mapCase = (s: string, f: (c: string) => string): string => {
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = f(s[i]!);
    out += c.length === 1 ? c : s[i]!;
  }
  return out;
};
export const lower = (s: string): string => mapCase(s, (c) => c.toLowerCase());
export const upper = (s: string): string => mapCase(s, (c) => c.toUpperCase());

/** Unicode-aware \b, because corpus texts are full of accented foreign words. */
const W = "[\\p{L}\\p{Mn}\\p{Nd}\\p{Pc}]";
export const START = `(?<!${W})`;
export const END = `(?!${W})`;

const wholeWords = new Map<string, RegExp>();
export function wholeWord(text: string): RegExp {
  let re = wholeWords.get(text);
  if (!re) {
    re = new RegExp(START + text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + END, "gu");
    wholeWords.set(text, re);
  }
  re.lastIndex = 0;
  return re;
}
export const hasWholeWord = (s: string, word: string): boolean => wholeWord(word).test(s);

/** True when `word` stands between white space (or the ends of the string). */
export function standsAlone(s: string, word: string): boolean {
  if (s === word) return true;
  for (const white of [" ", "\n"]) {
    if (s.startsWith(word + white) || s.endsWith(white + word) || s.includes(white + word + white)) return true;
  }
  return false;
}

export function dropLeadingWord(s: string, word: string): string {
  for (const white of [" ", "\n"]) {
    if (s.startsWith(word + white)) s = s.slice(word.length + 1);
  }
  return s;
}

/** Everything but the first element. An empty list is a caller bug or malformed input. */
export function tail<T>(items: readonly T[]): T[] {
  if (items.length === 0) fail("IndexOutOfRange", "Expected at least one word here, found nothing.");
  return items.slice(1);
}

export function at<T>(items: ArrayLike<T>, index: number): T {
  const item = items[index];
  return item === undefined ? fail("IndexOutOfRange", "Expected a word or phrase here, found nothing.") : item;
}

export const words = (s: string): string[] => s.split(/\s+/).filter((w) => w !== "");

export const lettersOnly = (s: string): string => lower(s).replace(/[^jklmnpstwaeiou]/g, "");
