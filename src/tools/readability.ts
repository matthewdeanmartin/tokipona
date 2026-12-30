export interface Metric {
  readonly label: string;
  readonly value: number;
  /** What a dense but possible text might reach, given how long its sentences are. */
  readonly max?: number;
}

const FUNCTION_WORDS = new Set(["la", "o", "e", "li", "pi", "kepeken", "lon", "poka", "sama", "tan", "tawa"]);

/** Averages for each sentence. Lower is easier to read. */
export function readability(text: string): Metric[] {
  const words = text.match(/[\p{L}\p{N}'-]+/gu) ?? [];
  const sentences = text.split(/[.?!:]/).filter((s) => /[\p{L}\p{N}]/u.test(s)).length;
  const average = (count: (w: string) => boolean): number => words.filter(count).length / Math.max(1, sentences);
  const length = average(() => true);
  return [
    { label: "Sentences", value: sentences },
    { label: "Words", value: words.length },
    { label: "Words per sentence", value: length },
    { label: "Complex noun phrases (pi) per sentence", value: average((w) => w === "pi"), max: length / 4 },
    { label: "Proper modifiers per sentence", value: average((w) => /^\p{Lu}/u.test(w)), max: length / 3 },
    { label: "Function words per sentence", value: average((w) => FUNCTION_WORDS.has(w)), max: length / 2 },
    { label: "Words that point elsewhere (ni, ona) per sentence", value: average((w) => w === "ni" || w === "ona"), max: length / 3 },
  ];
}

const show = (n: number): string => (Number.isInteger(n) ? String(n) : n.toFixed(2));

export const readabilityHtml = (text: string): string =>
  `<div class="scroll"><table>
<tr><th>Measure</th><th>This text</th><th>Max expectable</th></tr>
${readability(text).map((m) => `<tr><td>${m.label}</td><td>${show(m.value)}</td><td>${m.max === undefined ? "" : show(m.max)}</td></tr>`).join("\n")}
</table></div>`;
