import {
  type Dialect, escapeHtml, gloss, type ParseResult, parseText, type Pick, render, type Sentence, splitParagraphs,
} from "../parser/index.ts";
import { readabilityHtml } from "../tools/readability.ts";

/** The tabs of the 2014 site, in the same order, plus JSON, which used to have a page of its own. */
export const VIEWS = [
  { id: "colorized", label: "Colorized" },
  { id: "diagram", label: "Bracketed/Diagram" },
  { id: "normalized", label: "Normalized" },
  { id: "gloss", label: "English Gloss" },
  { id: "pos", label: "Gloss + POS" },
  { id: "echo", label: "Parse & Echo" },
  { id: "readability", label: "Readability" },
  { id: "json", label: "JSON" },
  { id: "errors", label: "Errors" },
] as const;
export type ViewId = (typeof VIEWS)[number]["id"];
export type Views = Record<ViewId, string> & { readonly sentenceCount: number; readonly errorCount: number };

const refused = (text: string): string => `<span class="refused" title="I can't parse this, see Errors">${escapeHtml(text.trim())}</span>`;

/** Parse a text and draw every view of it as HTML. Runs in the browser, and in the build for the examples. */
export function renderViews(text: string, dialect: Dialect, pick: Pick): Views {
  const paragraphs = text.trim() === "" ? [] : splitParagraphs(text).map((p) => parseText(p, dialect));
  const errors: string[] = [];
  const describe = (e: unknown): string => (e instanceof Error ? e.message : String(e));

  const flow = (draw: (s: Sentence, r: ParseResult) => string, reportErrors = false): string =>
    paragraphs
      .map((results) => {
        const sentences = results.map((r) => {
          if (!r.ok) return refused(r.original);
          try {
            return draw(r.sentence, r);
          } catch (e) {
            if (reportErrors) errors.push(errorItem(r.original, describe(e)));
            return refused(r.original);
          }
        });
        return `<p>${sentences.join(" ")}</p>`;
      })
      .join("\n");
  const errorItem = (source: string, message: string): string =>
    `<li><q lang="tok">${escapeHtml(source.trim())}</q> <span>${escapeHtml(message)}</span></li>`;

  const all = paragraphs.flat();
  for (const r of all) if (!r.ok) errors.push(errorItem(r.original, r.error.message));

  const views = {
    colorized: flow((s) => render(s, "html", dialect)),
    diagram: flow((s) => `<span class="line">${escapeHtml(render(s, "brackets", dialect))}</span>`),
    normalized: paragraphs
      .map((rs) => `<p>${rs.map((r) => (r.normalized === undefined ? refused(r.original) : escapeHtml(r.normalized))).join(" ")}</p>`)
      .join("\n"),
    gloss: flow((s) => escapeHtml(gloss(s, { dialect, pick })), true),
    pos: flow((s) => escapeHtml(gloss(s, { dialect, pick, partsOfSpeech: true }))),
    echo: flow((s) => escapeHtml(render(s, "text", dialect))),
    readability: readabilityHtml(text),
    json: `<pre>${escapeHtml(JSON.stringify(all.filter((r) => r.ok).map((r) => r.sentence), null, 2))}</pre>`,
  };
  return {
    ...views,
    errors: errors.length > 0 ? `<ul class="errors">${errors.join("")}</ul>` : "<p>No errors. pona!</p>",
    sentenceCount: all.length,
    errorCount: errors.length,
  };
}
