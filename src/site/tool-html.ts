/** The changing parts of the tool pages. The build and the browser draw them with the same code. */
import { escapeHtml as esc, WORDS } from "../parser/index.ts";
import { FORMATS, type Interlinear } from "../tools/interlinear.ts";
import type { Rng } from "../tools/random.ts";
import type { Table } from "../tools/recode.ts";
import { explain } from "../tools/reading.ts";
import { ENGLISH_LETTERS, GREEK, MILITARY, SCRIPTS, spell, squeeze } from "../tools/scripts.ts";
import { variants } from "../tools/transliterate.ts";
import { commonWords, mutate } from "../tools/words.ts";

export const PLAIN_WORDS = Object.keys(WORDS).filter((w) => /^[a-z]+$/.test(w));

const lines = (text: string): string => esc(text).replaceAll("\n", "<br>");
export const linesHtml = (text: string): string => `<p lang="tok">${lines(text)}</p>`;

export function namesHtml(names: string): string {
  const all = variants(names);
  if (all.length === 0) return "<p>Type a name with some letters in it.</p>";
  const [first, ...others] = all;
  return `<p class="name" lang="tok">jan ${esc(first!.name)}</p>
${others.length > 0 ? `<table>\n<tr><th>Or</th><th>if you prefer</th></tr>\n${others.map((v) => `<tr><td lang="tok">jan ${esc(v.name)}</td><td>${esc(v.label)}</td></tr>`).join("\n")}\n</table>` : ""}`;
}

export const scriptHtml = (id: (typeof SCRIPTS)[number]["id"], text: string): string => {
  const encoded = SCRIPTS.find((s) => s.id === id)!.encode(text);
  return `<p>${lines(encoded)}</p>${id === "runes" ? "" : `\n<p>${lines(squeeze(encoded))}</p>`}`;
};

export const spellingHtml = (word: string): string => `<dl>
<dt>Military</dt><dd lang="tok">${esc(spell(word, MILITARY))}</dd>
<dt>Greek</dt><dd lang="tok">${esc(spell(word, GREEK))}</dd>
<dt>English</dt><dd lang="tok">${esc(spell(word, ENGLISH_LETTERS))}</dd>
</dl>`;

const REAL = new Set(PLAIN_WORDS);
export const markReal = (w: string): string => (REAL.has(w) ? `<b>${w}</b>` : w);

export function cussHtml(howMany: number, rng: Rng): string {
  const words = commonWords(howMany, rng).filter(([, n]) => n > 2).slice(0, 50);
  return `<ol class="words">${words.map(([w, n]) => `<li>${markReal(w)} <i>${n.toLocaleString("en")}</i></li>`).join("")}</ol>`;
}

export const mutantsHtml = (mapping: Table): string =>
  `<ul class="words">${PLAIN_WORDS.map((w): [string, string] => [w, mutate(w, mapping)])
    .sort(([, a], [, b]) => a.localeCompare(b))
    .map(([w, m]) => `<li><b>${esc(m)}</b> <i>${w}</i></li>`)
    .join("")}</ul>`;

export const interlinearHtml = (input: Interlinear): { readonly id: string; readonly html: string }[] =>
  FORMATS.map((f) => ({ id: f.id, html: f.html(input) }));

export const explainHtml = (word: string, phrase?: string): string =>
  `${explain(word, phrase).map((e) => `<p><b lang="tok">${esc(e.term)}</b> ${esc(e.meanings)}</p>`).join("\n")}
<p class="note"><a href="../dictionary/#${esc(word)}">${esc(word)} in the dictionary</a></p>`;

export const loremHtml = (paragraphs: readonly string[]): string => paragraphs.map((p) => `<p>${esc(p)}</p>`).join("\n");
