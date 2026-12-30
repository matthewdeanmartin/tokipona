import { blankDictionary } from "../../tools/interlinear.ts";
import { interlinearHtml } from "../tool-html.ts";
import { copy, get, live } from "./dom.ts";

const value = (id: string): string => get<HTMLInputElement | HTMLTextAreaElement>(id).value;
const results = (): { readonly id: string; readonly html: string }[] =>
  interlinearHtml({ text: value("text"), translation: value("translation"), dictionary: value("dictionary") });

const update = (): void => {
  for (const { id, html } of results()) {
    get(`out-${id}`).innerHTML = html;
    get<HTMLTextAreaElement>(`html-${id}`).value = html;
  }
};
live(["text", "translation", "dictionary"], update);
get("blank").addEventListener("click", () => {
  get<HTMLTextAreaElement>("dictionary").value = blankDictionary(value("text"));
  update();
  get("dictionary").focus();
});
for (const { id } of results()) get(`copy-${id}`).addEventListener("click", () => copy(value(`html-${id}`), get(`status-${id}`)));
