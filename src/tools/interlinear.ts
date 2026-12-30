import { escapeHtml as esc } from "../parser/index.ts";

export interface Interlinear {
  readonly text: string;
  readonly translation: string;
  /** One word per line: the word, a comma, the gloss. */
  readonly dictionary: string;
}

const tokenize = (text: string): string[] => text.split(/\s+/).filter((w) => w !== "");

export function parseDictionary(csv: string): Map<string, string> {
  const entries = new Map<string, string>();
  for (const line of csv.split("\n")) {
    const comma = line.indexOf(",");
    const word = line.slice(0, comma).trim();
    const gloss = line.slice(comma + 1).trim();
    if (comma > 0 && gloss !== "" && !entries.has(word)) entries.set(word, gloss);
  }
  return entries;
}

/** Everything but the translations. */
export const blankDictionary = (text: string): string => [...new Set(tokenize(text))].map((w) => `${w},`).join("\n");

const lines = ({ text, dictionary }: Interlinear): [string, string][] => {
  const entries = parseDictionary(dictionary);
  return tokenize(text).map((w) => [w, entries.get(w) ?? "n/a"]);
};
const width = (s: string): number => [...s].length;

/** Columns made of spaces. Works anywhere that has a fixed width font. */
export function asText(input: Interlinear): string {
  const pairs = lines(input).map(([w, g]) => ({ w, g, size: Math.max(width(w), width(g)) + 3 }));
  const line = (key: "w" | "g"): string => pairs.map((p) => p[key] + " ".repeat(p.size - width(p[key]))).join("").trimEnd();
  return [line("w"), line("g"), input.translation.trim()].join("\n");
}

export const FORMATS = [
  { id: "pre", label: "Fixed width text", html: (i: Interlinear): string => `<pre>${esc(asText(i))}</pre>` },
  {
    id: "table",
    label: "Table",
    html: (i: Interlinear): string => {
      const pairs = lines(i);
      const row = (n: 0 | 1): string => `<tr>${pairs.map((p) => `<td>${esc(p[n])}</td>`).join("")}</tr>`;
      return `<table>\n${row(0)}\n${row(1)}\n<tr><td colspan="${Math.max(1, pairs.length)}">${esc(i.translation.trim())}</td></tr>\n</table>`;
    },
  },
  {
    id: "list",
    label: "List that wraps",
    html: (i: Interlinear): string => {
      const items = lines(i).map(([w, g]) => `<li><b><i>${esc(w)}</i></b><br>${esc(g)}</li>`).join("\n");
      return `<ul style="display:flex;flex-wrap:wrap;gap:.5em 1em;list-style:none;margin:0;padding:0">\n${items}\n</ul>\n<p>${esc(i.translation.trim())}</p>`;
    },
  },
] as const;

export const GUINNESS: Interlinear = {
  text: "mi wile moku e telo nasa pi pan pimeja",
  translation: "I want to drink Guinness beer.",
  dictionary: "mi,1S\nwile,want\nmoku,eat\ne,DO\ntelo,water\nnasa,strange\npi,of\npan,bread\npimeja,black",
};
