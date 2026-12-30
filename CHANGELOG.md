# Changelog
All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.0] - 2026-12-30
### Added
- [Colophon](https://matthewdeanmartin.github.io/tokipona/colophon/), [AI credits](https://matthewdeanmartin.github.io/tokipona/ai/), and this changelog as a page with an Atom feed.
- The footer of every page links to the commit it was made from and the build that made it.
- Microformats: h-app, h-entry, h-feed, h-card and h-cite, with rel=me and rel=author links. Also humans.txt and llms.txt.
- A header on each page with a sentence that fits it, colored and diagrammed by the parser.
- A list of the sections next to long pages, and links to every page in the footer.
- A content security policy: pages load nothing from other sites.

### Changed
- New look, after the U.S. Web Design System.
- Nothing is folded away anymore. The interlinear gloss formatter shows its HTML, and More novelties shows the mutant vocabulary. The 3,823 sandhi pairs became a table with two rows that says the same thing.
- More novelties lists the possible words of one syllable, and links to a text file with those of one and two.

## [1.1.0] - 2026-12-30
### Added
- More novelties, starting with the Roman numbers as a Christmas tree from the old tokipona.net site. The original was off by one and said `ala` where it meant `ale`.
- Also on More novelties: the cuss word generator, the sound mutator, relexes, every possible word, sandhi and minimal pairs.
- Community, rewritten from the old tour with links that still work, and with the reasons to learn toki pona.
- Your name in toki pona.
- Ways to write: two letter codes, kanji, Chinese characters, dingbats and runes, in both directions, and spelling words out loud.
- Reading helper, which now knows phrases as well as words.
- The two glossers from before there was a parser, and the interlinear gloss formatter.
- Lorem ipsum.
- Domain names, looked up around 2011 and again on 2026-12-30.
- A Readability tab for the parser. The parser itself hasn't changed.

### Fixed
- Names always follow the sound rules. Leftover vowel and consonant clusters and stray letters used to get through, and Björk crashed it.
- The structure glosser is finished. It used to print `V/Adv` and a count of the words it had lost.
- The position glosser says "me", not "meI", for `e mi`, and no longer glosses punctuation.
- Readability counts words across line breaks, and no longer counts digits as names.
- Symbols convert colons too, and `ali` has a two letter code like `ale`.
- The Latin relex has words for `laso` and `pana`, which were `??`.
- Some typos and wrong meanings in the gloss lists. `lete` was "the sleep".
- The page about cuss words claimed that `nena` is generated most often. It is `nana`.

## [1.0.0] - 2026-12-30
### Fixed
- `tenpo ni la ona li kama la mi moku` no longer loses `tenpo ni la`.
- Loosey Goosey mode no longer mistakes its own placeholder for `li pi` for foreign text.
- Strict mode refuses `li pi`. It was always meant to, but the check never saw it.
- `nena ma` is a mountain again, not the "number" `#nena-ma`.
- `ilo lukin li` no longer becomes `ilo-lukinli`.
- `16:` no longer becomes `16:""`.
- https links are recognized, not just some http ones.
- Two conditions in one sentence keep their order, and the `la` between them.
- Some sentences with a condition crashed. They don't now.
- Input is escaped in the colorized view. It used to be copied into the page as is, which allowed script injection.
- `jan en meli` is "person and woman", not "person of woman".
- `li pi mi` is included in the gloss.
- `o` is glossed as "please, you must", as intended.
- Body numbers are decimal: `#nena-oko-kute` is 123. The original calculated `10 ^ i`, which is exclusive or in C#.
- In Poman and Half Stupid numbers, `mute` is 20 and `ale` is 100, as documented. Poman `M` was 100, and `ale` was 5.
- `#tu-wan` is a number, not an unknown compound word.
- `kala la` and other words that end in "la" no longer crash the gloss.
- Plurals work in Gloss + POS, and `mi mute` is no longer "many Is".

### Added
- First release in TypeScript, translated from the [C# parser of 2014](https://github.com/matthewdeanmartin/tokipona.parser). It is a static site now, with no server.
- Setting `bugCompatible: true` in the dialect brings back the bugs of the original that are listed under Fixed.
- A JSON tab, instead of a separate page for serializations.
- Links that hold the text itself, instead of saved snippets in a database.
- Pages about preposition markers, strict mode, diagrams, normalization and numbers, and the dictionary.
- Dark mode.

### Removed
- Esperanto and Lojban, accounts, saved snippets, the web API and its client, Xamarin, the text generator and the transliterator.
