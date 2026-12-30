# Changelog

## 1.0.0 (2026-12-30)

First release in TypeScript, translated from the
[C# parser of 2014](https://github.com/matthewdeanmartin/tokipona.parser). It is a static site now, with
no server.

### Fixed

Bugs in the original. Setting `bugCompatible: true` in the dialect brings the parser's old behavior back.

Parsing and normalizing:

- `tenpo ni la ona li kama la mi moku` no longer loses `tenpo ni la`.
- Loosey Goosey mode no longer mistakes its own placeholder for `li pi` for foreign text.
- Strict mode refuses `li pi`. It was always meant to, but the check never saw it.
- `nena ma` is a mountain again, not the "number" `#nena-ma`.
- `ilo lukin li` no longer becomes `ilo-lukinli`.
- `16:` no longer becomes `16:""`.
- https links are recognized, not just some http ones.

Writing sentences back out:

- Two conditions in one sentence keep their order, and the `la` between them.
- Some sentences with a condition crashed. They don't now.
- Input is escaped in the colorized view. It used to be copied into the page as is, which allowed script injection.

Glossing:

- `jan en meli` is "person and woman", not "person of woman".
- `li pi mi` is included in the gloss.
- `o` is glossed as "please, you must", as intended.
- Body numbers are decimal: `#nena-oko-kute` is 123. The original calculated `10 ^ i`, which is exclusive or in C#.
- In Poman and Half Stupid numbers, `mute` is 20 and `ale` is 100, as documented. Poman `M` was 100, and `ale` was 5.
- `#tu-wan` is a number, not an unknown compound word.
- `kala la` and other words that end in "la" no longer crash the gloss.
- Plurals work in Gloss + POS, and `mi mute` is no longer "many Is".

### Added

- A JSON tab, instead of a separate page for serializations.
- Links that hold the text itself, instead of saved snippets in a database.
- Pages about preposition markers, strict mode, diagrams, normalization and numbers, and the dictionary.
- Dark mode.

### Removed

- Esperanto and Lojban, accounts, saved snippets, the web API and its client, Xamarin, the text generator
  and the transliterator.
