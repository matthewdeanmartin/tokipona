import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { looseyGoosey, parse } from "../src/parser/index.ts";
import { DOMAINS } from "../src/tools/data/domains.ts";
import { LATIN } from "../src/tools/data/relex.ts";
import { glossByPosition, glossByStructure } from "../src/tools/gloss.ts";
import { asText, blankDictionary, FORMATS, GUINNESS, parseDictionary } from "../src/tools/interlinear.ts";
import { lorem } from "../src/tools/lorem.ts";
import { seeded } from "../src/tools/random.ts";
import { readability } from "../src/tools/readability.ts";
import { phrases, readingHtml } from "../src/tools/reading.ts";
import { decode, SCRIPTS, squeeze } from "../src/tools/scripts.ts";
import { classic, isLegal, oneName, transliterate, variants } from "../src/tools/transliterate.ts";
import { commonWords, logotome, logotomeSize, minimalPairs, mutate, randomMapping, relex, sandhi } from "../src/tools/words.ts";

/** What the C# tools of the old site made of these names and texts. */
const golden = JSON.parse(readFileSync(new URL("golden/tools.json", import.meta.url), "utf8")) as {
  names: Record<string, (string | { error: string })[]>;
  texts: { text: string; codes: string; japanese: string; chinese: string; dingbats: string; latin: string; metrics: number[]; gloss: string[] }[];
};
const RS = ["w", "k", "l"] as const;

test("the classic name algorithm is the original's", () => {
  let checked = 0;
  for (const [name, results] of Object.entries(golden.names)) {
    let i = 0;
    for (const r of RS) {
      for (const splitVowels of [false, true]) {
        for (const splitConsonants of [false, true]) {
          const expected = results[i++]!;
          if (typeof expected !== "string") continue; // It crashed on Björk.
          assert.equal(name.split(" ").map((n) => classic(n, { r, th: "t", splitVowels, splitConsonants })).join(" "), expected, name);
          checked++;
        }
      }
    }
  }
  assert.ok(checked > 600);
});

test("a name is always legal", () => {
  const rng = seeded(1);
  for (let i = 0; i < 20000; i++) {
    const letters = Array.from({ length: 1 + Math.floor(rng() * 10) }, () => "abcdefghijklmnopqrstuvwxyz"[Math.floor(rng() * 26)]).join("");
    const name = oneName(letters, { r: RS[i % 3]!, th: "s", splitVowels: i % 2 === 0, splitConsonants: i % 5 < 2 });
    assert.ok(isLegal(name), `${letters} became ${name}`);
  }
  assert.equal(transliterate("Björk"), "Po");
  assert.equal(transliterate(" 42 ! "), "");
  assert.deepEqual(variants("Maria").map((v) => v.name).slice(0, 3), ["Mawi", "Maki", "Mali"]);
});

test("scripts match the original, and can be read back", () => {
  const originals = { codes: "codes", kanji: "japanese", hanzi: "chinese", dingbats: "dingbats" } as const;
  for (const t of golden.texts) {
    for (const s of SCRIPTS) {
      const encoded = s.encode(t.text.trim());
      if (s.id !== "runes") {
        // The original forgot the colon, and didn't know ali in codes or pan in dingbats.
        const expected = t[originals[s.id]].trim().replaceAll("ALI", "al").replaceAll("Pan", "pan");
        assert.equal(s.id === "codes" ? encoded : encoded.replaceAll("：", ":"), expected);
        if (s.id !== "codes") assert.equal(decode(squeeze(encoded)), t.text.trim().replace(/\bali\b/g, s.id === "kanji" ? "ali" : "ale"));
      }
      const back = decode(encoded);
      if (s.id === "runes") assert.equal(back, t.text.trim().toLowerCase());
      else assert.equal(back.replace(/\bale\b/g, "ali"), t.text.trim());
    }
  }
});

test("relex and mutate change words and leave names alone", () => {
  for (const t of golden.texts) assert.equal(relex(t.text.trim(), LATIN), t.latin.trim().replaceAll("??", "dare"));
  const swap = { ...randomMapping(seeded(2)), a: "o", o: "a", n: "n", p: "p" };
  assert.equal(mutate("pona Pona!", swap), "pano Pona!");
  assert.equal(new Set(Object.values(randomMapping(seeded(3)))).size, 14);
});

test("the first glosser glosses as it did", () => {
  const rows = (html: string): string[] => [...html.split("</tr><tr>")[1]!.matchAll(/<td>(.*?)<\/td>/g)].map((m) => m[1]!);
  // Without the sentences where the original glossed "!" as part of a word.
  const texts = golden.texts.filter((t) => !t.text.includes("!"));
  for (const t of texts) {
    assert.deepEqual(
      glossByPosition(t.text).map((s) => s.map((c) => c.gloss)),
      t.gloss.map((g) => rows(g).map((w) => (w === "Li(IMP)" ? "(VERB)" : w))),
    );
  }
  assert.equal(glossByPosition("ona li lukin e mi.")[0]!.at(-1)!.gloss, "me");
});

test("the second glosser finds the parts", () => {
  const labels = (s: string): string[] => glossByStructure(s)[0]!.groups.map((g) => `${g.label}: ${g.cells.map((c) => c.word || "(li)").join(" ")}`);
  assert.deepEqual(labels("tenpo ni la mi moku e kili lon tomo."), [
    "Condition: tenpo ni la", "Subject: mi", "Verb phrase: (li) moku", "Object: e kili", "Prepositional phrase: lon tomo",
  ]);
  assert.deepEqual(labels("jan pona o!"), ["Someone to talk to: jan pona", "Address: o"]);
  assert.deepEqual(labels("ona li tawa tawa ma li tawa e kiwen."), [
    "Subject: ona", "Verb phrase: li tawa", "Prepositional phrase: tawa ma", "Verb phrase: li tawa", "Object: e kiwen",
  ]);
  for (const odd of ["", "la", "la la", "li", "o", "e", "mi", "pi pi", "li li e e", "lon", "mi la", "o o!"]) {
    const words = glossByStructure(odd).flatMap((s) => s.groups).flatMap((g) => g.cells).map((c) => c.word);
    assert.deepEqual(words.filter((w) => w !== ""), odd.replace(/[^a-z ]/g, "").split(" ").filter((w) => w !== ""), odd);
    glossByPosition(odd);
  }
});

test("interlinear glosses line up, and are escaped", () => {
  const [top, bottom, translation] = asText(GUINNESS).split("\n");
  assert.equal(top!.indexOf("telo"), bottom!.indexOf("water"));
  assert.equal(translation, "I want to drink Guinness beer.");
  assert.equal(blankDictionary("a b\na"), "a,\nb,");
  assert.equal(parseDictionary("esun , a shop, or a market\nx,\n").get("esun"), "a shop, or a market");
  const nasty = "<img/src=x>";
  for (const f of FORMATS) assert.ok(!f.html({ text: nasty, translation: nasty, dictionary: `${nasty},${nasty}` }).includes("<img"));
});

test("readability matches the original, apart from its bugs", () => {
  const [, short, middle] = golden.texts;
  for (const t of [short!, middle!]) {
    const m = readability(t.text).map((x) => x.value.toFixed(4));
    const [sentences, words, length, names, , pi, , functions] = t.metrics.map((x) => x.toFixed(4));
    assert.deepEqual([m[0], m[1], m[2], m[3], m[4], m[5]], [sentences, words, length, pi, names, functions]);
  }
  assert.ok(readability("").every((m) => Number.isFinite(m.value)));
});

test("reading helper links words, finds phrases and escapes the rest", () => {
  assert.deepEqual(phrases(["jan", "pona", "li", "lape"]), [["jan", "pona"], ["li"], ["lape"]]);
  const html = readingHtml('jan pona li <img src=x onerror="alert(1)"> moku.\n"mi"');
  assert.ok(html.includes('data-phrase="jan-pona"') && html.includes('href="../dictionary/#moku"'));
  assert.ok(!html.includes("<img"));
});

test("possible words, clashes and minimal pairs", () => {
  const sizes = logotomeSize();
  let total = 0;
  for (const w of logotome()) if (w !== "") total++;
  assert.equal(total, sizes[0]! + sizes[1]! + sizes[2]!);
  assert.deepEqual(sizes.slice(0, 1), [92]);
  assert.deepEqual(sandhi(["jan", "mi", "ona"]), [["jan", ["mi"]], ["mi", ["ona"]], ["ona", ["ona"]]]);
  assert.deepEqual(minimalPairs(["mi", "ma", "mu", "jan"]), [["a i", [["ma", "mi"]]], ["a u", [["ma", "mu"]]], ["i u", [["mi", "mu"]]]]);
  assert.equal(commonWords(200000, seeded(1))[0]![0], "nana");
});

test("the parser accepts the lorem ipsum", () => {
  const sentences = lorem(500, seeded(5)).flatMap((p) => p.match(/[^.]+\./g)!);
  const refused = sentences.filter((s) => {
    try {
      parse(s.trim(), { ...looseyGoosey, numberType: "Stupid" });
      return false;
    } catch {
      return true;
    }
  });
  assert.ok(refused.length / sentences.length < 0.015, `${refused.length} of ${sentences.length} refused`);
});

test("the domain table is complete", () => {
  assert.equal(DOMAINS.length, 356);
  assert.equal(new Set(DOMAINS.map(([d]) => d)).size, 356);
  for (const [name, , status, note, since] of DOMAINS) {
    assert.equal(status === "free", since === "", name);
    assert.equal(status === "used" || status === "empty", note !== "", name);
  }
});
