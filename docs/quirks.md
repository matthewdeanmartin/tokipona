# Quirks, fixes and leftovers

## Kept on purpose

* `, tawa` and `~tawa` mark a preposition. Without markers, Loosey Goosey mode guesses and Strict mode doesn't.
* The missing `li` after `mi` and `sina` is put back before parsing, and left out again on output.
  Writing it yourself is an error.
* `li pi` is valid in Loosey Goosey mode.
* `jan Sanwan` is the implied subject of an order that follows `la`.
* `ala`, `kin` and `X ala X` are tags on one word. `taso` and `anu seme` are tags on a sentence.
* `ken awen wile open pini seme` are modals. `kama` and `tawa` are not.
* The last `pi` needs at least two words after it. More than three modifiers is suspicious.
* Compounds (`jan-pona`), numbers (`#luka-tu`), neologisms (`+nupa`) and foreign text (`"New*York"`) are single tokens.
* Four number systems, including Body numbers, which nobody else uses.
* Glosses pick a random meaning.
* The order of the normalizer's rewrites, and its list of one-off exceptions.

## Fixed

`bugCompatible: true` in the dialect brings all of these back. The parity tests need that.

| Original | Now |
| --- | --- |
| `tenpo ni la ona li kama la mi moku` lost `tenpo ni la` | kept |
| Two conditions came back in the wrong order, without the first `la` | right order |
| Some sentences with a condition crashed when written back | work |
| `jan en meli` was glossed as "person of woman" | "person and woman" |
| `li pi mi` was missing from the gloss | included |
| Loosey Goosey mode took its own placeholder for `li pi` as foreign text | parsed |
| Strict mode was meant to refuse `li pi`, but didn't | refuses |
| "please, you must" for `o` never appeared in the gloss | appears |
| Body numbers were calculated with `10 ^ i`, which is exclusive or in C# | `#nena-oko-kute` is 123 |
| Poman `M` was 100, `ale` was 5 | 20 and 100, as the documentation said |
| `#tu-wan` was glossed as an unknown compound | glossed as a number |
| `nena ma` became the "number" `#nena-ma` | mountain |
| `kala la ...` crashed the gloss, because kala ends in "la" | works |
| `ilo lukin li` became `ilo-lukinli` | `ilo-lukin li` |
| `16:` became `16:""` | left alone |
| Text was copied into the HTML as is, which allowed script injection | escaped |
| Only some http links were recognized | http and https |

## Left behind

Everything from the last weeks of the original, when its scope got out of hand: Esperanto, Lojban,
accounts, saved snippets and their database, the web API and its client, Xamarin, and the merge with
an older site. Also the lorem ipsum generator, the transliterator and the Esperanto glosses.

Saved snippets are replaced by links that hold the text itself.
