import type { Sentence } from "./ast.ts";
import { type Dialect, looseyGoosey } from "./dialect.ts";
import { TpError } from "./errors.ts";
import { normalize } from "./normalize.ts";
import { parseNormalized } from "./parse.ts";
import { render } from "./render.ts";
import { splitSentences } from "./sentences.ts";

export type * from "./ast.ts";
export * from "./dialect.ts";
export { TpError, type TpErrorKind } from "./errors.ts";
export { firstMeaning, gloss, type GlossOptions, numberValue, type Pick, randomMeaning } from "./gloss.ts";
export { COMPOUNDS, PREPOSITIONS, WORDS } from "./lexicon.ts";
export { normalize, proportionTokiPona } from "./normalize.ts";
export { parseNormalized } from "./parse.ts";
export { escapeHtml, type Format, render } from "./render.ts";
export { splitParagraphs, splitSentences } from "./sentences.ts";

/** Normalize and parse a single sentence. Throws TpError. */
export const parse = (sentence: string, dialect: Dialect = looseyGoosey): Sentence =>
  parseChecked(normalize(sentence, dialect), sentence, dialect);

/** `mi li moku` can only be detected by writing the sentence back out, so do that before calling it valid. */
function parseChecked(normalized: string, original: string, dialect: Dialect): Sentence {
  const sentence = parseNormalized(normalized, original, dialect);
  render(sentence, "text", dialect);
  return sentence;
}

export type ParseResult = { readonly original: string; readonly normalized?: string } & (
  | { readonly ok: true; readonly sentence: Sentence }
  | { readonly ok: false; readonly error: TpError }
);

/** Parse a whole text. One bad sentence doesn't spoil the rest. */
export function parseText(text: string, dialect: Dialect = looseyGoosey): ParseResult[] {
  return splitSentences(text).map((original) => {
    let normalized: string | undefined;
    try {
      normalized = normalize(original, dialect);
      return { ok: true, original, normalized, sentence: parseChecked(normalized, original, dialect) };
    } catch (error) {
      if (!(error instanceof TpError)) throw error;
      return { ok: false, original, ...(normalized !== undefined && { normalized }), error };
    }
  });
}
