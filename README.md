# toki pona parser

LLM translation of my handwritten [toki pona parser](https://github.com/matthewdeanmartin/tokipona.parser),
from C# to TypeScript 7. It runs in the browser, as a static page:
**https://matthewdeanmartin.github.io/tokipona/**

> Maybe someday I'll convert it all to javascript (ha!) and host it as a static file.
>
> README of the original

What it does with a text:

* Normalizing (removing irregularities, and writing down each guess)
* Parsing to plain JSON data
* Diagramming/bracketing
* Colorizing
* Glossing, with and without parts of speech
* Telling you what is wrong with it

The idea that matters most is the **explicit preposition marker**. `mi tawa, tawa tomo` or
`mi tawa ~tawa tomo` says which `tawa` is the preposition, so the parser doesn't have to guess.

## Compatibility with the original

The original C# still compiles, so the port was checked against the real thing. Both parsers got the same
texts, and their answers were compared at every step: sentence splitting, normalizing, whether it parses,
echoed text, brackets, colorized HTML, gloss, and gloss with parts of speech.

| Texts | Sentences | Checks | Differences |
| --- | ---: | ---: | ---: |
| The original's own unit test sentences | 456 | 3,264 | 0 |
| The 2014 corpus of toki pona from all over the internet | 116,334 | 734,623 | 670 (0.09%) |

Sentences are counted once for each combination of mode and number system they were tried with.

| Remaining differences | Count |
| --- | ---: |
| Foreign text with only one quote mark: the original refuses to gloss it, the port doesn't | 640 |
| Texts with unusual web addresses, because link detection was rewritten | 24 |
| One space between a word and its part of speech | 6 |

What that does and doesn't say:

* It is measured with `bugCompatible: true`, which reproduces the original's bugs. The site runs with the
  bugs fixed, so it gives different answers where the original was wrong. The [changelog](CHANGELOG.md) lists them.
* Glosses were compared using the first meaning of each word, because the original picks one at random.
* When both parsers refuse a sentence, that counts as agreement, whatever the reason they give.
* It measures agreement with the original, not whether either one is right about toki pona. On the corpus,
  the port refuses about one sentence in ten, counting both modes.

`npm test` repeats the first comparison. The corpus has other people's writing in it, so it isn't in this
repository. [docs/parity.md](docs/parity.md) explains how to run your own.

## Use it in code

There are no runtime dependencies.

```ts
import { gloss, looseyGoosey, parse, parseText, render } from "./src/parser/index.ts";

const sentence = parse("mi moku e kili lon tomo sina.");
render(sentence, "brackets"); // [{(- mi -)}] <%moku (- e kili -), lon {(- tomo (sina) -)}>.
render(sentence, "html");     // escaped, with a class for each part of speech
gloss(sentence, { dialect: looseyGoosey });

parseText("mi moku. mi li moku."); // one result per sentence, with an error for the second
```

## Work on it

You need Node 24 or later.

```
npm install
npm run all      # type check, test, build into dist/
npm run serve    # http://localhost:4680/tokipona/
```

* `src/parser` is the parser. It knows nothing about web pages.
* `src/tools` is the quirky tools of the old site, such as names, relexes and scripts. They don't affect the parser.
* `src/site` is the site. `pages.ts` and `layout.ts` write the HTML at build time, and `app.ts` and `browser/` run in the browser.
  Examples in the documentation are parsed while building, so they can't be out of date.
* [docs/quirks.md](docs/quirks.md): what was kept, what was fixed and what was left behind.
* [docs/parity.md](docs/parity.md): how the port is compared with the original.
* [docs/hosting.md](docs/hosting.md): GitHub Pages, and what to do about domains that expire.
* [CHANGELOG.md](CHANGELOG.md), which is also a page and a feed on the site. The newest version must match `package.json`.

The look is the [U.S. Web Design System](https://designsystem.digital.gov), in handwritten CSS. Don't fold
content away in things that people have to click open.

AI models that change this repository credit themselves in [src/site/credits.ts](src/site/credits.ts),
which becomes the site's [/ai/](https://matthewdeanmartin.github.io/tokipona/ai/) page.

After changing a workflow, run these. They run in GitHub Actions too:

```
gh actions-lock --no-interactive      # gh extension install github/gh-actions-lock
actionlint
uvx zizmor==1.33.1 --offline .github/workflows
uvx --from keepachangelog-manager-fork==6.13.0 kaclm validate
```

MIT license. The fonts have [their own](src/site/static/fonts/LICENSE.txt).
