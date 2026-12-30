import { COMPOUNDS, escapeHtml, WORDS } from "../parser/index.ts";
import { isWord } from "../parser/lexicon.ts";

/** Words that belong together: two or more in a row that the compound dictionary knows. */
export function phrases(words: readonly string[]): string[][] {
  const out: string[][] = [];
  for (let i = 0; i < words.length; ) {
    let length = Math.min(6, words.length - i);
    while (length > 1 && !Object.hasOwn(COMPOUNDS, words.slice(i, i + length).join("-"))) length--;
    out.push(words.slice(i, i + length));
    i += length;
  }
  return out;
}

const link = (w: string): string =>
  isWord(w) ? `<a href="../dictionary/#${w}" data-word="${w}">${w}</a>` : escapeHtml(w);

/** Every word becomes a link to the dictionary, and known phrases are marked. */
export function readingHtml(text: string): string {
  const paragraph = (p: string): string =>
    (p.match(/[^.?!:;,"«»()]+|[.?!:;,"«»()]+/g) ?? [])
      .map((piece) => {
        const words = piece.trim().split(/\s+/);
        if (words[0] === "") return escapeHtml(piece);
        const inner = phrases(words)
          .map((ph) => (ph.length > 1 ? `<span class="phrase" data-phrase="${escapeHtml(ph.join("-"))}">${ph.map(link).join(" ")}</span>` : link(ph[0]!)))
          .join(" ");
        return `${/^\s/.test(piece) ? " " : ""}${inner}${/\s$/.test(piece) ? " " : ""}`;
      })
      .join("");
  return text.trim().split(/\n+/).map((p) => `<p lang="tok">${paragraph(p)}</p>`).join("\n");
}

/** What the panel says about a word and the phrase it is part of. */
export function explain(word: string, phrase?: string): { readonly term: string; readonly meanings: string }[] {
  const tidy = (ms: readonly string[]): string => ms.map((m) => m.trim()).filter((m) => m !== "").join(", ");
  const entry = WORDS[word as keyof typeof WORDS];
  return [
    ...(phrase !== undefined && Object.hasOwn(COMPOUNDS, phrase) ? [{ term: phrase.replaceAll("-", " "), meanings: tidy(COMPOUNDS[phrase]!) }] : []),
    ...(entry ? [{ term: word, meanings: tidy([...new Set(Object.values(entry).flatMap((ms) => ms ?? []))]) }] : []),
  ];
}
