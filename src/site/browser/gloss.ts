import { positionHtml, structureHtml } from "../../tools/gloss.ts";
import { get, live } from "./dom.ts";

live(["source"], () => {
  const text = get<HTMLTextAreaElement>("source").value;
  get("out-position").innerHTML = positionHtml(text);
  get("out-structure").innerHTML = structureHtml(text);
});
