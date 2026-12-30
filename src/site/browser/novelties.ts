import { ENGLISH, ICELANDIC, LATIN, RUSSIAN } from "../../tools/data/relex.ts";
import type { Table } from "../../tools/recode.ts";
import { transliterate } from "../../tools/transliterate.ts";
import { LETTERS, mutate, randomMapping, relex } from "../../tools/words.ts";
import { cussHtml, linesHtml, mutantsHtml } from "../tool-html.ts";
import { get, live } from "./dom.ts";

const cuss = (): void => {
  get("out-cuss").innerHTML = cussHtml(Number(get<HTMLSelectElement>("rounds").value), Math.random);
};
get("cuss-again").addEventListener("click", cuss);
live(["rounds"], cuss);

const box = (letter: string): HTMLInputElement => get<HTMLInputElement>(`sound-${letter}`);
const drawMutants = (): void => {
  const mapping = Object.fromEntries(LETTERS.map((l) => [l, box(l).value]));
  get("out-mutate").innerHTML = linesHtml(mutate(get<HTMLTextAreaElement>("mutate-source").value, mapping));
  get("mutants").innerHTML = mutantsHtml(mapping);
};
get("remap").addEventListener("click", () => {
  for (const [letter, sound] of Object.entries(randomMapping(Math.random))) box(letter).value = sound;
  drawMutants();
});
live(["mutate-source", ...LETTERS.map((l) => `sound-${l}`)], drawMutants);

const VOCABULARIES: Readonly<Record<string, Table>> = { latin: LATIN, english: ENGLISH, russian: RUSSIAN, icelandic: ICELANDIC };
live(["relex-source", "vocabulary", "force"], () => {
  const vocabulary = VOCABULARIES[get<HTMLSelectElement>("vocabulary").value]!;
  const text = relex(get<HTMLTextAreaElement>("relex-source").value, vocabulary);
  const forced = get<HTMLInputElement>("force").checked;
  get("out-relex").innerHTML = linesHtml(forced ? text.replace(/\p{L}+/gu, (w) => transliterate(w).toLowerCase()) : text);
});
