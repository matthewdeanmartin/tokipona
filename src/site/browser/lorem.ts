import { lorem } from "../../tools/lorem.ts";
import { loremHtml } from "../tool-html.ts";
import { copy, get, live } from "./dom.ts";

let paragraphs: string[] = [];
const update = (): void => {
  const wanted = Math.min(50, Math.max(1, Math.floor(Number(get<HTMLInputElement>("paragraphs").value)) || 1));
  paragraphs = lorem(wanted, Math.random);
  get("out").innerHTML = loremHtml(paragraphs);
  get("status").textContent = "";
};
live(["paragraphs"], update);
get("again").addEventListener("click", update);
get("copy").addEventListener("click", () => copy(paragraphs.join("\n\n"), get("status")));
get("copy-html").addEventListener("click", () => copy(loremHtml(paragraphs), get("status")));
