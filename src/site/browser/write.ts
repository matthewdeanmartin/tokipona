import { decode, SCRIPTS } from "../../tools/scripts.ts";
import { linesHtml, scriptHtml, spellingHtml } from "../tool-html.ts";
import { get, live } from "./dom.ts";

live(["source"], () => {
  for (const s of SCRIPTS) get(`out-${s.id}`).innerHTML = scriptHtml(s.id, get<HTMLTextAreaElement>("source").value);
});
live(["encoded"], () => {
  get("out-decoded").innerHTML = linesHtml(decode(get<HTMLTextAreaElement>("encoded").value));
});
live(["word"], () => {
  get("out-spelling").innerHTML = spellingHtml(get<HTMLInputElement>("word").value);
});
