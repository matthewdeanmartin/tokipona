import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { CANONICAL, numberWords, site } from "../src/site/pages.ts";

const files = site();
const pages = [...files].filter(([path]) => path.endsWith("index.html"));
const one = (html: string, re: RegExp): string => {
  const found = [...html.matchAll(re)];
  assert.equal(found.length, 1, `expected exactly one ${re}`);
  return found[0]![1]!;
};

test("every page has what a search engine looks for", () => {
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  for (const [path, html] of pages) {
    const title = one(html, /<title>(.*?)<\/title>/g);
    const description = one(html, /<meta name="description" content="(.*?)">/g);
    one(html, /<h1>(.*?)<\/h1>/g);
    const url = CANONICAL + path.replace("index.html", "");
    assert.equal(one(html, /<link rel="canonical" href="(.*?)">/g), url);
    assert.ok(title.length <= 65, `${path} title is ${title.length} long`);
    assert.ok(description.length >= 100 && description.length <= 165, `${path} description is ${description.length} long`);
    assert.ok(files.get("sitemap.xml")!.includes(`<loc>${url}</loc>`));
    JSON.parse(one(html, /<script type="application\/ld\+json">(.*?)<\/script>/g));
    titles.add(title);
    descriptions.add(description);
  }
  assert.equal(titles.size, pages.length);
  assert.equal(descriptions.size, pages.length);
});

test("the Christmas tree counts right", () => {
  const values: Record<string, number> = { ala: 0, wan: 1, tu: 2, luka: 5, mute: 20, ale: 100 };
  assert.deepEqual(numberWords(243), ["ale", "ale", "mute", "mute", "tu", "wan"]);
  for (let n = 0; n <= 350; n++) assert.equal(numberWords(n).reduce((sum, w) => sum + values[w]!, 0), n);
});

test("internal links and anchors resolve, and are relative", () => {
  for (const [path, html] of pages) {
    const base = new URL(path, "http://site/tokipona/");
    for (const [, href] of html.matchAll(/(?:href|src)="(?!https?:)(.*?)"/g)) {
      assert.ok(!href!.startsWith("/"), `${path}: ${href} breaks when the site moves`);
      const target = new URL(href!, base);
      let file = target.pathname.replace("/tokipona/", "");
      if (file === "" || file.endsWith("/")) file += "index.html";
      if (file.startsWith("js/")) file = `src/${file.slice(3).replace(/js$/, "ts")}`;
      else if (!files.has(file)) file = `src/site/static/${file}`;
      assert.ok(files.has(file) || existsSync(new URL(`../${file}`, import.meta.url)), `${path}: ${href}`);
      if (target.hash) assert.ok(files.get(file)!.includes(`id="${target.hash.slice(1)}"`), `${path}: ${href}`);
    }
  }
});

test("no guesswork leaks into the pages", () => {
  for (const [path, html] of pages) assert.doesNotMatch(html, /undefined|XXXX|\[object|\[missing|\[Error/, path);
});
