import { isWord } from "../parser/lexicon.ts";

export type Table = Readonly<Record<string, string>>;

export const capitalize = (w: string): string => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();

/** Replace every word that is in the table. Punctuation and spacing stay, names get a capital. */
export const recode = (text: string, table: Table, name: (w: string) => string = capitalize): string =>
  text.replace(/\p{L}+/gu, (w) => (Object.hasOwn(table, w) ? table[w]! : isWord(w) ? w : name(w)));
