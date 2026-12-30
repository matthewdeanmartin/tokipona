/**
 * Compare this port with answers recorded from the original C# parser.
 *   node scripts/parity.ts answers.json [how many differences to show]
 * See docs/parity.md for how to record answers.
 */
import { readFileSync } from "node:fs";
import { type Dialect, firstMeaning, gloss, looseyGoosey, normalize, type NumberType, parseNormalized, render, splitSentences, strict, TpError } from "../src/parser/index.ts";

interface Answer { s: string; n: string; p?: string; g?: string; b?: string; h?: string; e?: string; ep?: string }
export interface Case { id: string; text: string; dialect: "loose" | "strict"; numbers: NumberType; sentences: Answer[] }
export interface Difference { id: string; field: string; source: string; normalized: string; expected: string; actual: string }

/** Errors match when both sides refuse; the exact .NET exception type isn't worth chasing. */
const attempt = (f: () => string): string => {
  try {
    return f();
  } catch (e) {
    if (e instanceof TpError) return "!";
    throw e;
  }
};
const recorded = (s: string): string => (/^!\w+$/.test(s) ? "!" : s);
/** Some 2014 dictionary entries start with a space. */
const oneSpace = (s: string): string => s.replace(/ +/g, " ");
const unescape = (s: string): string =>
  s.replace(/&(amp|lt|gt|quot);/g, (_, e: string) => ({ amp: "&", lt: "<", gt: ">", quot: '"' })[e]!);

export function compare(c: Case): { checks: number; differences: Difference[] } {
  const dialect: Dialect = { ...(c.dialect === "strict" ? strict : looseyGoosey), numberType: c.numbers, bugCompatible: true };
  const differences: Difference[] = [];
  let checks = 0;
  const check = (field: string, a: Answer, expected: string, actual: string): boolean => {
    checks++;
    if (expected === actual) return true;
    differences.push({ id: c.id, field, source: a.s, normalized: a.n, expected, actual });
    return false;
  };
  const split = splitSentences(c.text);
  const whole = { s: c.text.slice(0, 80), n: "" };
  check("split", whole, c.sentences.map((x) => x.s).join("|"), split.join("|"));

  for (const a of c.sentences) {
    if (!check("normalize", a, recorded(a.n), attempt(() => normalize(a.s, dialect))) || a.n.startsWith("!")) continue;
    let parsed;
    try {
      parsed = parseNormalized(a.n, a.s, dialect);
    } catch (e) {
      if (!(e instanceof TpError)) throw e;
      check("parse", a, a.p ? "refused" : "ok", `refused`) || (differences.at(-1)!.actual += `: ${e.message}`);
      continue;
    }
    if (!check("parse", a, a.p ? "refused" : "ok", "ok") || a.p) continue;
    const s = parsed;
    check("text", a, recorded(a.g!), attempt(() => render(s, "text", dialect)));
    check("brackets", a, recorded(a.b!), attempt(() => render(s, "brackets", dialect)));
    check("html", a, recorded(a.h!), attempt(() => unescape(render(s, "html", dialect))));
    check("gloss", a, oneSpace(recorded(a.e!)), attempt(() => oneSpace(gloss(s, { dialect, pick: firstMeaning }))));
    check("gloss+pos", a, oneSpace(recorded(a.ep!)), attempt(() => oneSpace(gloss(s, { dialect, pick: firstMeaning, partsOfSpeech: true }))));
  }
  return { checks, differences };
}

if (import.meta.main) {
  const cases = JSON.parse(readFileSync(process.argv[2]!, "utf8")) as Case[];
  const show = Number(process.argv[3] ?? 5);
  const byField = new Map<string, Difference[]>();
  let checks = 0;
  let sentences = 0;
  for (const c of cases) {
    const r = compare(c);
    checks += r.checks;
    sentences += c.sentences.length;
    for (const d of r.differences) byField.set(d.field, [...(byField.get(d.field) ?? []), d]);
  }
  let total = 0;
  for (const [field, ds] of byField) {
    total += ds.length;
    console.log(`\n== ${field}: ${ds.length}`);
    for (const d of ds.slice(0, show)) {
      let i = 0;
      while (d.expected[i] === d.actual[i]) i++;
      const from = Math.max(0, i - 40);
      console.log(`  [${d.id}] ${JSON.stringify(d.source.slice(0, 120))}\n    n  ${d.normalized.slice(0, 160)}\n    C# ${JSON.stringify(d.expected.slice(from, i + 80))}\n    TS ${JSON.stringify(d.actual.slice(from, i + 80))}`);
    }
  }
  console.log(`\n${sentences} sentences, ${checks} checks, ${total} differences`);
  process.exitCode = total > 0 ? 1 : 0;
}
