import { type Dialect, looseyGoosey, type NumberType, randomMeaning, strict } from "../parser/index.ts";
import { renderViews, VIEWS, type ViewId } from "./results.ts";

const get = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

const source = get<HTMLTextAreaElement>("source");
const mode = get<HTMLSelectElement>("mode");
const numbers = get<HTMLSelectElement>("numbers");
const status = get("status");
const tabs = VIEWS.map((v) => get<HTMLButtonElement>(`tab-${v.id}`));

const dialect = (): Dialect => ({
  ...(mode.value === "strict" ? strict : looseyGoosey),
  numberType: numbers.value as NumberType,
});

function update(): void {
  const views = renderViews(source.value, dialect(), randomMeaning);
  for (const v of VIEWS) get(`out-${v.id}`).innerHTML = views[v.id];
  get("tab-errors").textContent = views.errorCount > 0 ? `Errors (${views.errorCount})` : "Errors";
  const n = views.sentenceCount;
  status.textContent = n === 0 ? "" : `${n} sentence${n === 1 ? "" : "s"}, ${views.errorCount} error${views.errorCount === 1 ? "" : "s"}.`;
}

function show(id: ViewId, focus = false): void {
  VIEWS.forEach((v, i) => {
    const on = v.id === id;
    tabs[i]!.setAttribute("aria-selected", String(on));
    tabs[i]!.tabIndex = on ? 0 : -1;
    get(`view-${v.id}`).hidden = !on;
    if (on && focus) tabs[i]!.focus();
  });
}

/** The text lives in the part of the address after #, which browsers never send to a server. */
function readAddress(): void {
  const params = new URLSearchParams(location.hash.slice(1));
  const text = params.get("text");
  if (text === null) return;
  source.value = text;
  mode.value = params.get("mode") === "strict" ? "strict" : "loose";
  const wanted = params.get("numbers");
  if (wanted && [...numbers.options].some((o) => o.value === wanted)) numbers.value = wanted;
}

let timer = 0;
source.addEventListener("input", () => {
  clearTimeout(timer);
  timer = window.setTimeout(update, 200);
});
mode.addEventListener("change", update);
numbers.addEventListener("change", update);
get("reroll").addEventListener("click", update);
window.addEventListener("hashchange", () => {
  readAddress();
  update();
});

get("share").addEventListener("click", async () => {
  const params = new URLSearchParams({ text: source.value, mode: mode.value, numbers: numbers.value });
  history.replaceState(null, "", `#${params}`);
  try {
    await navigator.clipboard.writeText(location.href);
    status.textContent = "Link copied.";
  } catch {
    status.textContent = "The link is in your address bar.";
  }
});

tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => show(VIEWS[i]!.id));
  tab.addEventListener("keydown", (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (step) show(VIEWS[(i + step + VIEWS.length) % VIEWS.length]!.id, true);
  });
});

document.documentElement.classList.add("js");
readAddress();
show("colorized");
update();
