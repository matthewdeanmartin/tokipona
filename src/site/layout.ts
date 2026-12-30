/** Everything around the text of a page. The look is USWDS: banner, header, in-page navigation, footer, identifier. */
import { escapeHtml as esc, parse, render, strict } from "../parser/index.ts";
import { AUTHOR, type Build, CANONICAL, type Page, REPO } from "./page.ts";

export interface Sections {
  readonly menu: readonly Page[];
  readonly tools: readonly Page[];
  readonly about: readonly Page[];
}

const longDate = (iso: string): string =>
  new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

/** The tilde that marks a preposition. */
const LOGO = `<svg class="logo" viewBox="0 0 48 24" aria-hidden="true"><path d="M4 17C10 5 17 5 24 12s14 7 20-5"/></svg>`;

const jsonLd = (page: Page, menu: readonly Page[]): object =>
  page.kind === "h-app"
    ? {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: "toki pona parser",
        url: CANONICAL,
        description: page.description,
        applicationCategory: "EducationalApplication",
        operatingSystem: "Any",
        browserRequirements: "Requires JavaScript",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        author: { "@type": "Person", name: AUTHOR.name, url: AUTHOR.url },
        license: "https://opensource.org/license/mit",
      }
    : {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { name: "toki pona parser", path: "" },
          ...menu.filter((p) => p.path === page.parent),
          page,
        ].map((p, i) => ({ "@type": "ListItem", position: i + 1, name: "nav" in p ? p.nav : p.name, item: CANONICAL + p.path })),
      };

/** The page header: a title, what it is about, and a sentence that has been through the parser. */
function hero(page: Page, root: string, menu: readonly Page[], h1: string, lead: string): string {
  const parent = menu.find((p) => p.path === page.parent);
  const [tok, en] = page.motto;
  const sentence = parse(tok, strict);
  return `<div class="hero"><div class="wrap">
<div>${parent ? `
<nav class="breadcrumb" aria-label="Breadcrumbs"><ol><li><a href="${root}">Parser</a></li><li><a href="${root}${parent.path}">${parent.nav}</a></li><li aria-current="page">${page.nav}</li></ol></nav>` : ""}
<h1 class="p-name">${h1}</h1>
<p class="lead p-summary">${lead}</p>
</div>
<div class="motto">
<p class="tok" lang="tok">${render(sentence, "html", strict)}</p>
<p class="diagram">${esc(render(sentence, "brackets", strict))}</p>
<p class="en">${esc(en)}</p>
</div>
</div></div>`;
}

const slug = (html: string): string =>
  html.replace(/<[^>]+>/g, "").toLowerCase().replace(/&\w+;|'/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Gives every section an address, and lists them. */
function sections(body: string): { readonly html: string; readonly list: readonly (readonly [id: string, title: string])[] } {
  const list: [string, string][] = [];
  const html = body.replace(/<h2(?: id="([^"]*)")?>(.*?)<\/h2>/g, (_, id: string | undefined, title: string) => {
    const anchor = id ?? slug(title);
    list.push([anchor, title.replace(/<[^>]+>/g, "")]);
    return `<h2 id="${anchor}">${title}</h2>`;
  });
  return { html, list };
}

function buildLine(build: Build): string {
  const time = `<time datetime="${build.date}">${longDate(build.date)}</time>`;
  if (!build.commit) return `Built on somebody's own computer, ${time}.`;
  const commit = `<a href="${REPO}/commit/${build.commit}"><code>${build.commit.slice(0, 7)}</code></a>`;
  return `Built from commit ${commit}${build.run ? ` by <a href="${REPO}/actions/runs/${build.run}">run ${build.run}</a>` : ""}, ${time}.`;
}

function footer(page: Page, root: string, { menu, tools, about }: Sections, build: Build): string {
  const links = (pages: readonly Page[]): string =>
    pages.map((p) => `<li><a href="${root}${p.path}"${p === page ? ' aria-current="page"' : ""}>${p.nav}</a></li>`).join("\n");
  return `<footer>
<nav class="wrap columns" aria-label="Footer">
<section><h2>The parser</h2><ul>
${links(menu.filter((p) => !["novelties/", "community/", "about/"].includes(p.path)))}
</ul></section>
<section><h2>Novelties</h2><ul>
${links([...menu.filter((p) => p.path === "novelties/"), ...tools])}
</ul></section>
<section><h2>This site</h2><ul>
${links([...menu.filter((p) => ["community/", "about/"].includes(p.path)), ...about])}
<li><a href="${REPO}">Source code</a></li>
</ul></section>
</nav>
<div class="identifier"><div class="wrap">
${LOGO}
<div>
<p class="domain">matthewdeanmartin.github.io/tokipona</p>
<p>Made by <a class="h-card" rel="me author" href="${AUTHOR.url}">${AUTHOR.name}</a>. Toki pona was created by Sonja Lang; this site is unofficial. Free software, <a rel="license" href="${REPO}/blob/main/LICENSE">MIT license</a>.</p>
<p class="build">${buildLine(build)}</p>
</div>
</div></div>
</footer>`;
}

function shell(page: Page, root: string, all: Sections, build: Build, head: string): string {
  const { menu } = all;
  const parts = /^<h1>(.*?)<\/h1>\n<p class="lead">(.*?)<\/p>\n([^]*)$/.exec(page.body);
  if (!parts) throw new Error(`${page.path} must begin with an h1 and a lead`);
  const { html, list } = sections(parts[3]!);
  const toc = !page.wide && list.length > 2;
  const nav = menu.map((p) => {
    const current = p === page ? ' aria-current="page"' : p.path === page.parent ? ' aria-current="true"' : "";
    return `<li><a href="${root}${p.path}"${current}>${p.nav}</a></li>`;
  }).join("\n");
  const content = page.kind === "h-feed" ? html : `<div class="e-content">\n${html}\n</div>`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${head}
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
<meta name="theme-color" content="#162e51">
<link rel="icon" href="${root}favicon.svg" type="image/svg+xml">
<link rel="preload" href="${root}fonts/merriweather-bold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${root}fonts/source-sans-pro-regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${root}style.css">
</head>
<body>
<a class="skipnav" href="#main">Skip to main content</a>
<p class="banner"><span class="wrap"><span lang="tok">ma ala li pali e lipu ni.</span> Not an official website of any government, or of toki pona.</span></p>
<header>
<div class="wrap masthead"><a class="home" href="${root}">${LOGO}toki pona parser</a></div>
<nav aria-label="Main"><ul class="wrap">
${nav}
</ul></nav>
</header>
<main id="main" class="${page.kind ?? "h-entry"}">
${hero(page, root, menu, parts[1]!, parts[2]!)}
<div class="wrap${toc ? " with-toc" : ""}">
<article>
${content}
<p class="byline"><a class="p-author h-card" rel="author" href="${AUTHOR.url}">${AUTHOR.name}</a> · <a class="u-url u-uid" href="${CANONICAL}${page.path}"><time class="dt-published" datetime="${page.published}">${longDate(page.published)}</time></a> · <a href="${root}ai/">Written with the help of AI</a></p>
</article>${toc ? `
<nav class="toc" aria-label="On this page"><p>On this page</p><ul>
${list.map(([id, title]) => `<li><a href="#${id}">${title}</a></li>`).join("\n")}
</ul></nav>` : ""}
</div>
</main>
${footer(page, root, all, build)}
</body>
</html>
`;
}

export function layout(page: Page, all: Sections, build: Build): string {
  // Relative links, so that the same files work under /tokipona/ and at the root of another domain.
  const root = page.path === "" ? "./" : "../";
  return shell(page, root, all, build, `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'">
<link rel="canonical" href="${CANONICAL}${page.path}">
<link rel="me" href="${AUTHOR.url}">
<link rel="author" href="${root}humans.txt" type="text/plain">
<link rel="code-repository" href="${REPO}">
<link rel="alternate" href="${root}changelog/feed.atom" type="application/atom+xml" title="Changelog">
<link rel="alternate" href="${root}llms.txt" type="text/plain" title="llms.txt">
<meta property="og:type" content="website">
<meta property="og:site_name" content="toki pona parser">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${CANONICAL}${page.path}">
<meta property="og:image" content="${CANONICAL}og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A colorized and diagrammed toki pona sentence">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(jsonLd(page, all.menu)).replaceAll("<", "\\u003c")}</script>${page.script ? `
<script type="module" src="${root}js/site/${page.script}.js"></script>` : ""}`);
}

/** GitHub Pages serves this at any address that doesn't exist, however deep, so its links are absolute. */
export function notFound(all: Sections, build: Build): string {
  const page: Page = {
    path: "404.html", nav: "Not found", title: "lipu ni li lon ala", description: "That page doesn't exist.",
    motto: ["lipu ni li lon ala.", "This page doesn't exist."], published: "2026-12-30", wide: true,
    body: `<h1>That page doesn't exist</h1>
<p class="lead">Maybe it did once. The toki pona internet has a lot of those.</p>
<p>Try the <a href="${CANONICAL}">parser</a>, the <a href="${CANONICAL}dictionary/">dictionary</a> or <a href="${CANONICAL}novelties/">the novelties</a>.</p>`,
  };
  return shell(page, CANONICAL, all, build, '<meta name="robots" content="noindex">');
}
