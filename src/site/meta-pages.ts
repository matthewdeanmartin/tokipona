/** The pages about the site itself, and the plain text files that say the same thing to other readers. */
import { readFileSync } from "node:fs";
import { escapeHtml as esc } from "../parser/index.ts";
import { releases } from "./changelog.ts";
import { CREW, HUMAN } from "./credits.ts";
import { AUTHOR, type Build, CANONICAL, type Page, REPO } from "./page.ts";

const read = (file: string): string => readFileSync(new URL(`../../${file}`, import.meta.url), "utf8");
const RELEASES = releases(read("CHANGELOG.md"));
const PACKAGE = JSON.parse(read("package.json")) as { version: string; devDependencies: Record<string, string> };
const TYPESCRIPT = PACKAGE.devDependencies["typescript"]!.replace("^", "");

const facts = (rows: readonly (readonly [string, string])[]): string =>
  `<dl class="facts">\n${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("\n")}\n</dl>`;

const colophon = (): string => `<h1>Colophon</h1>
<p class="lead">What this site is made of, and how it gets here.</p>

<h2>Typography and design</h2>
${facts([
  ["Design system", `<a href="https://designsystem.digital.gov">U.S. Web Design System</a>. The colors, type scale and components are theirs. The CSS is written by hand, and there is one file of it.`],
  ["Headings", "Merriweather, by Sorkin Type"],
  ["Text", "Source Sans Pro, by Paul D. Hunt for Adobe"],
  ["Code and diagrams", "Roboto Mono, by Christian Robertson for Google"],
  ["Logo", `A tilde, the <a href="../prepositions/">explicit preposition marker</a>`],
  ["Colors of the words", `From the <a href="../diagrams/#colors">2014 parser</a>, brightened for dark mode`],
])}
<p>The sentence at the top of each page is parsed while the site is built, so the diagram next to it is real. No page hides anything behind a little triangle that you have to click.</p>

<h2>Build and hosting</h2>
${facts([
  ["Version", `<a href="../changelog/">${PACKAGE.version}</a>`],
  ["Language", `TypeScript ${TYPESCRIPT}, translated from C#`],
  ["Frameworks", "None. No dependencies at run time either."],
  ["Hosting", "GitHub Pages, static HTML"],
  ["Tests", `Node's test runner, with the output of the original C# parser as the answer key`],
  ["Workflow checks", "actions.lock, zizmor, actionlint and kaclm"],
  ["Source", `<a href="${REPO}">matthewdeanmartin/tokipona</a>`],
])}
<p>The footer of every page links to the commit it was made from, and to the build that made it.</p>

<h2>Privacy</h2>
<p>No cookies, no analytics, nothing loaded from other sites. What you type stays in your browser. GitHub, as the host, sees which pages are requested.</p>

<h2>IndieWeb and other formats</h2>
${facts([
  ["Microformats", "h-app on the home page, h-entry on the others, h-feed for the changelog, h-card for people and h-cite for books"],
  ["Link relations", "me, author, license, canonical, alternate"],
  ["Feed", `<a href="../changelog/feed.atom">Changes to this site</a>, Atom`],
  ["Search engines", `JSON-LD, Open Graph and a <a href="../sitemap.xml">sitemap</a>`],
  ["Plain text", `<a href="../humans.txt">humans.txt</a> and <a href="../llms.txt">llms.txt</a>`],
])}
<p>Everything but the tools themselves works without JavaScript, and the tools show an example.</p>`;

const ai = (): string => `<h1>AI credits</h1>
<p class="lead">Who and what made this site.</p>

<h2>Is there AI in the parser?</h2>
<p>No. The parser is a pile of handwritten rules from 2014. It runs in your browser and doesn't ask a model anything. AI was used to build the site, not to run it.</p>

<h2>The human</h2>
<section class="credit h-card">
<h3><a class="p-name u-url" rel="author" href="${HUMAN.url}">${HUMAN.name}</a>, <span class="p-nickname" lang="tok">${HUMAN.tok}</span></h3>
<p class="note p-role">${HUMAN.role}</p>
<p class="p-note">${HUMAN.line}</p>
</section>

<h2>The build crew</h2>
<p>One entry for each working session, in the model's own words.</p>
<ol class="crew">
${CREW.map((s) => `<li class="credit">
<h3>${esc(s.name)}</h3>
<p class="note">${esc(s.model)}${s.id ? ` <code>${esc(s.id)}</code>` : ""} · ${esc(s.tool)} · <time datetime="${s.date}">${s.date}</time></p>
<p>${esc(s.line)}</p>
</li>`).join("\n")}
</ol>

<h2>Who is "I"?</h2>
<p>Matthew. Much of the first person text comes from the old site and the README of the C# parser, some of it shortened. Claude drafted the rest in the same voice, and Matthew reviewed and published it. There is most of that on the <a href="../domain-names/">domain names</a> and <a href="../gloss/">glosser</a> pages.</p>

<h2>What was written by hand</h2>
<ul>
<li>The <a href="https://github.com/matthewdeanmartin/tokipona.parser">original parser</a>, its rules and its dictionary of compound words.</li>
<li>The ideas and algorithms of the <a href="../novelties/">novelties</a>, from the old website.</li>
</ul>
<p>The TypeScript is a translation of that code. How closely it matches is measured in the <a href="${REPO}#compatibility-with-the-original">compatibility report</a>.</p>`;

const changelog = (): string => `<h1>Changelog</h1>
<p class="lead">What is new, what is fixed and what is gone. There is a <a href="feed.atom">feed</a>.</p>
${RELEASES.map((r) => `<section class="h-entry">
<h2 id="v${r.version}">Version ${r.version}</h2>
<p class="note"><span class="p-name">toki pona parser ${r.version}</span>, <a class="u-url" href="#v${r.version}"><time class="dt-published" datetime="${r.date}">${r.date}</time></a></p>
<div class="e-content">
${r.html}
</div>
</section>`).join("\n")}`;

export const ABOUT_SITE: readonly Page[] = [
  {
    path: "changelog/", nav: "Changelog", kind: "h-feed",
    motto: ["lipu ni li ante, lon tenpo ni.", "This page is different now."], published: "2026-12-30",
    title: "Toki pona parser changelog",
    description: "What changed in each version of the toki pona parser and its site: new tools, new pages, and which bugs of the original C# parser from 2014 are fixed.",
    body: changelog(),
  },
  {
    path: "colophon/", nav: "Colophon",
    motto: ["mi pali e lipu ni, kepeken ilo mute.", "I made this page with many tools."], published: "2026-12-30",
    title: "Colophon of the toki pona parser",
    description: "How the toki pona parser site is made: the U.S. Web Design System, its typefaces, TypeScript, GitHub Pages, privacy, microformats and feeds.",
    body: colophon(),
  },
  {
    path: "ai/", nav: "AI credits",
    motto: ["ilo sona li pali, lon poka mi.", "The thinking machine works at my side."], published: "2026-12-30",
    title: "AI credits of the toki pona parser",
    description: "Which parts of the toki pona parser and its site were written by hand in 2014, and which by AI in 2026, with a credit for every model that worked on it.",
    body: ai(),
  },
];

export const humansTxt = (build: Build): string => `/* TEAM */

${HUMAN.role}: ${HUMAN.name}
Toki pona name: ${HUMAN.tok}
Site: ${HUMAN.url}

/* BUILD CREW */

${CREW.map((s) => `${s.name}: ${s.model} (${s.tool}, ${s.date})`).join("\n")}

/* SITE */

Last update: ${build.date.slice(0, 10).replaceAll("-", "/")}
Language: English, toki pona
Standards: HTML, CSS, JavaScript, microformats2
Software: TypeScript
Credits: ${CANONICAL}ai/
Colophon: ${CANONICAL}colophon/
`;

export function llmsTxt(menu: readonly Page[], tools: readonly Page[]): string {
  const list = (pages: readonly Page[]): string => pages.map((p) => `- [${p.nav}](${CANONICAL}${p.path}): ${p.description}`).join("\n");
  return `# toki pona parser

> A parser for toki pona, a constructed language of about 125 words. It was written by hand in C# in 2014, and now runs in the browser as a static page. The pages are plain HTML, and the examples in them were made by the parser.

## Pages

${list(menu)}

## Novelties

${list(tools)}

## This site

${list(ABOUT_SITE)}
- [Source code](${REPO}): TypeScript, MIT license. The parser is in src/parser and has no dependencies.
`;
}

export const atomFeed = (): string => `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
<title>toki pona parser changelog</title>
<id>${CANONICAL}changelog/</id>
<link rel="alternate" type="text/html" href="${CANONICAL}changelog/"/>
<link rel="self" type="application/atom+xml" href="${CANONICAL}changelog/feed.atom"/>
<updated>${RELEASES[0]!.date}T00:00:00Z</updated>
<author><name>${AUTHOR.name}</name><uri>${AUTHOR.url}</uri></author>
${RELEASES.map((r) => `<entry>
<title>toki pona parser ${r.version}</title>
<id>${CANONICAL}changelog/#v${r.version}</id>
<link rel="alternate" type="text/html" href="${CANONICAL}changelog/#v${r.version}"/>
<updated>${r.date}T00:00:00Z</updated>
<content type="html">${esc(r.html)}</content>
</entry>`).join("\n")}
</feed>
`;
