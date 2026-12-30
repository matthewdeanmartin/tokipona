import { escapeHtml } from "../parser/index.ts";
import { BASIC, MODIFIERS, NOUNS, TRANSITIVE } from "./data/glosses.ts";
import { capitalize, type Table } from "./recode.ts";

export interface Cell {
  /** Empty when the word was left out, like the li after mi and sina. */
  readonly word: string;
  readonly gloss: string;
}
export interface Group {
  readonly label: string;
  readonly cells: readonly Cell[];
}

const lookup = (w: string, ...tables: Table[]): string => {
  for (const t of tables) if (Object.hasOwn(t, w)) return t[w]!;
  return capitalize(w);
};

const splitSentences = (text: string): { words: string[]; end: string }[] =>
  [...text.matchAll(/([^.?!:]+)([.?!:]?)/g)]
    .map(([, body, end]) => ({ words: body!.match(/[\p{L}\p{N}'-]+/gu) ?? [], end: end! }))
    .filter(({ words }) => words.length > 0);

/** The li that is left out after mi and sina, at the start or after a la. */
const IMPLIED = "(li)";
function restoreLi(words: readonly string[]): string[] {
  return words.flatMap((w, i) => {
    const starts = (i === 0 || words[i - 1] === "la") && (w === "mi" || w === "sina") && i + 1 < words.length;
    if (!starts) return [w];
    const until = words.indexOf("la", i);
    const clause = words.slice(i + 1, until === -1 ? undefined : until);
    return clause.length === 0 || clause.includes("li") || clause.includes("o") ? [w] : [w, IMPLIED];
  });
}
const cell = (w: string, gloss: string): Cell => ({ word: w === IMPLIED ? "" : w, gloss: w === IMPLIED ? "(VERB)" : gloss });

/**
 * The first glosser: no parsing, just the word before and the word after. The state it carries
 * from word to word, noun after e or pi, verb after li, is as it was.
 */
export function glossByPosition(text: string): Cell[][] {
  return splitSentences(text).map(({ words: original }) => {
    const words = restoreLi(original.map((w) => (/^[A-Z]/.test(w) ? w : w.toLowerCase())));
    let last = "";
    let next = "noun";
    let foundObject = false;
    return words.map((w, i) => {
      const before = words[i - 1];
      let gloss: string;
      const as = (pos: string, table: Table): void => {
        const known = Object.hasOwn(table, w) && (table !== TRANSITIVE || Object.hasOwn(NOUNS, w));
        gloss = known ? table[w]! : lookup(w, BASIC);
        last = known ? pos : "";
      };
      if (last === "noun" && !["li", "pi", "la", "e"].includes(w)) as("modifier", MODIFIERS);
      else if ((last === "verb" && words[i + 1] === "e") || (next === "verb" && words.includes("e"))) as("verb", TRANSITIVE);
      else if (next === "noun") {
        as("noun", NOUNS);
        if (before === "e" && w === "mi") gloss = "me";
        if (before === "e" && w === "ona") gloss = "it/him/her";
      } else {
        gloss = lookup(w, BASIC);
        last = "";
      }
      if (w === "e") foundObject = true;
      if (w === "li" || w === IMPLIED) next = "verb";
      else if (w === "e" || w === "pi" || w === "o") next = "noun";
      if (foundObject && before === "lon") next = "noun";
      return cell(w, gloss!);
    });
  });
}

const MODALS = new Set(["ken", "wile", "kama", "open", "pini", "awen"]);
const PREPOSITIONS: Table = { kepeken: "with", lon: "at", poka: "beside", sama: "like", tan: "because of", tawa: "to" };
const isPreposition = (w: string): boolean => Object.hasOwn(PREPOSITIONS, w);
const SENTENCE_TYPES: Readonly<Record<string, string>> = { "?": "Question", ":": "Indicative, points to the next", "!": "Exclamation" };

/** A noun with modifiers. Whatever follows pi, en or anu is a noun again. */
function nounPhrase(words: readonly string[]): Cell[] {
  let head = true;
  return words.map((w) => {
    if (w === "pi" || w === "en" || w === "anu") {
      head = true;
      return cell(w, lookup(w, BASIC));
    }
    const gloss = head ? lookup(w, NOUNS, BASIC) : lookup(w, MODIFIERS, BASIC);
    head = false;
    return cell(w, gloss);
  });
}

const splitBefore = (words: readonly string[], starts: (w: string, i: number) => boolean): string[][] => {
  const parts: string[][] = [];
  words.forEach((w, i) => (i === 0 || starts(w, i) ? parts.push([w]) : parts.at(-1)!.push(w)));
  return parts;
};

/** A marker, its verb with modals, then objects and prepositional phrases. */
function predicate(words: readonly string[]): Group[] {
  const [marker, ...rest] = words;
  const groups: Group[] = [];
  const verb: Cell[] = [cell(marker!, marker === "o" ? "O!" : "VERB")];
  const hasObject = rest.includes("e");
  const parts = splitBefore(rest, (w, i) => i > 0 && i + 1 < rest.length && rest[i - 1] !== "e" && rest[i - 1] !== "pi" && !(isPreposition(rest[i - 1]!) && isPreposition(w) && rest[i - 1] !== w) && (w === "e" || (isPreposition(w) && !MODALS.has(rest[i - 1]!))));
  for (const [n, part] of parts.entries()) {
    const [first, ...others] = part;
    if (first === "e") groups.push({ label: "Object", cells: [cell("e", "DO"), ...nounPhrase(others)] });
    else if (isPreposition(first!) && others.length > 0 && !(n === 0 && parts[1]?.[0] === "e")) {
      groups.push({ label: "Prepositional phrase", cells: [cell(first!, PREPOSITIONS[first!]!), ...nounPhrase(others)] });
    } else {
      let i = 0;
      while (i + 1 < part.length && MODALS.has(part[i]!)) verb.push(cell(part[i]!, lookup(part[i++]!, BASIC)));
      verb.push(cell(part[i]!, hasObject ? lookup(part[i]!, TRANSITIVE, BASIC) : lookup(part[i]!, BASIC)));
      let noun = false;
      for (const w of part.slice(i + 1)) {
        verb.push(cell(w, noun ? lookup(w, NOUNS, BASIC) : lookup(w, w === "pi" ? BASIC : MODIFIERS, BASIC)));
        noun = w === "pi";
      }
    }
  }
  return [{ label: "Verb phrase", cells: verb }, ...groups];
}

/** The second glosser: cut the sentence at la, li, e and the prepositions first, then gloss the pieces. */
export function glossByStructure(text: string): { readonly type: string; readonly groups: readonly Group[] }[] {
  return splitSentences(text).map(({ words, end }) => {
    const all = restoreLi(words.map((w) => (/^[A-Z]/.test(w) ? w : w.toLowerCase())));
    const groups: Group[] = [];
    let rest = all;
    for (let at = rest.indexOf("la"); at > 0; at = rest.indexOf("la")) {
      const fragment = clause(rest.slice(0, at));
      const condition = fragment.length === 1 ? [{ label: "Condition", cells: fragment[0]!.cells }] : fragment.map((g) => ({ ...g, label: `If: ${g.label.toLowerCase()}` }));
      const last = condition.pop()!;
      groups.push(...condition, { label: last.label, cells: [...last.cells, cell("la", "IF")] });
      rest = rest.slice(at + 1);
    }
    if (rest.length > 0) groups.push(...clause(rest));
    return { type: SENTENCE_TYPES[end] ?? "Indicative", groups };
  });
}

function clause(words: readonly string[]): Group[] {
  const isMarker = (w: string): boolean => w === "li" || w === IMPLIED || w === "o";
  const parts = splitBefore(words, isMarker);
  return parts.flatMap((part, i) => {
    if (!isMarker(part[0]!)) return [{ label: parts[i + 1]?.join() === "o" ? "Someone to talk to" : "Subject", cells: nounPhrase(part) }];
    return part.length > 1 ? predicate(part) : [{ label: "Address", cells: [cell(part[0]!, "O!")] }];
  });
}

const row = (cells: readonly Cell[], what: keyof Cell): string =>
  `<tr${what === "word" ? ' lang="tok"' : ""}>${cells.map((c) => `<td>${escapeHtml(c[what])}</td>`).join("")}</tr>`;

export const positionHtml = (text: string): string =>
  glossByPosition(text).map((cells) => `<table class="gloss">${row(cells, "word")}${row(cells, "gloss")}</table>`).join("\n");

export const structureHtml = (text: string): string =>
  glossByStructure(text)
    .map(({ type, groups }) => {
      const cells = groups.flatMap((g) => g.cells);
      const labels = groups.map((g) => `<th colspan="${g.cells.length}">${escapeHtml(g.label)}</th>`).join("");
      return `<table class="gloss"><caption>${escapeHtml(type)}</caption><tr>${labels}</tr>${row(cells, "word")}${row(cells, "gloss")}</table>`;
    })
    .join("\n");
