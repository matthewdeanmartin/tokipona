import { swapQuotes } from "./normalize.ts";
import { swap } from "./strings.ts";

/** Private-use stand-ins for punctuation that doesn't end a sentence. */
const HIDE: Record<string, string> = { "?": "\uE000", ".": "\uE001", ":": "\uE002", "!": "\uE003" };
const SHOW: Record<string, string> = Object.fromEntries(Object.entries(HIDE).map(([k, v]) => [v, k]));
const hide = (s: string): string => s.replace(/[?.:!]/g, (c) => HIDE[c]!);
const show = (s: string): string => s.replace(/[\uE000-\uE003]/g, (c) => SHOW[c]!);

const URL = /\bhttps?:\/\/[^\s"«»<>]*[^\s"«»<>.,!?;:'()[\]]/g;

/** Hide the punctuation inside each "double quoted" stretch. */
function hideInQuotes(line: string): string {
  const parts = line.split('"');
  return parts.length <= 2 ? line : parts.map((p, i) => (i % 2 === 1 ? hide(p) : p)).join('"');
}

/**
 * Cut raw text into raw sentences. A sentence ends with . ? ! or :, and never
 * just because the line did, so titles need a full stop.
 */
export function splitSentences(text: string): string[] {
  let s = swap(swap(swap(text, "\r\n", "\n"), "\n\n", "\n"), "-\n", "");
  s = s.replace(/\/\*[^\n]*?\*\//g, "");
  if (s.includes("‘") && s.includes("’")) s = s.replace(/[‘’]/g, "'");
  s = swapQuotes(s);

  s = s
    .split("\n")
    .map((line) => {
      if (line.startsWith("///")) line = hide(line);
      return hideInQuotes(line).replace(URL, '"URLSNOTSUPPORTED"');
    })
    .join("\n");
  s = swap(s, ";", ":");
  s = swap(s, " o, sina ", " o! sina ");

  return s
    .split(/(?<=[?!.:])/)
    .filter((x) => x.trim() !== "")
    .map((x) => dropOuterQuotes(show(x)));
}

function dropOuterQuotes(line: string): string {
  if (line.length <= 2) return line;
  let s = /^['"]/.test(line) ? line.slice(1) : line;
  if (/['"]$/.test(line)) return s.slice(0, -1);
  if (/['"][.?!:]$/.test(line) && s.length >= 2) s = s.slice(0, -2) + s.slice(-1);
  return s;
}

/**
 * Paragraphs are separated by a blank line. If there are no blank lines and every
 * line looks like it holds a whole sentence, then every line is a paragraph.
 */
export function splitParagraphs(text: string): string[] {
  const clean = swap(text, "\r\n", "\n").trim();
  const blocks = clean.split(/\n[ \t]*\n\s*/).filter((p) => p.trim() !== "");
  if (blocks.length !== 1) return blocks;
  const lines = clean.split("\n").filter((l) => l.trim() !== "");
  return lines.every((l) => /[.?!:]/.test(l)) ? lines : blocks;
}
