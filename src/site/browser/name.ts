import { namesHtml } from "../tool-html.ts";
import { get, live } from "./dom.ts";

live(["name"], () => {
  get("out").innerHTML = namesHtml(get<HTMLInputElement>("name").value);
});
