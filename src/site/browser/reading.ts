import { readingHtml } from "../../tools/reading.ts";
import { explainHtml } from "../tool-html.ts";
import { get, live } from "./dom.ts";

const out = get("out");
const show = (e: Event): HTMLElement | null => {
  const link = (e.target as HTMLElement).closest<HTMLElement>("[data-word]");
  if (link) get("entry").innerHTML = explainHtml(link.dataset["word"]!, link.closest<HTMLElement>("[data-phrase]")?.dataset["phrase"]);
  return link;
};

live(["source"], () => {
  out.innerHTML = readingHtml(get<HTMLTextAreaElement>("source").value);
});
out.addEventListener("mouseover", show);
out.addEventListener("focusin", show);
// A plain click shows the entry here. Opening it in a new tab still works.
out.addEventListener("click", (e) => {
  if (!(e.ctrlKey || e.metaKey || e.shiftKey) && show(e)) e.preventDefault();
});
