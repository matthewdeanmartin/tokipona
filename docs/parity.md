# Comparing the port with the original

The original still builds. The [`oracle` branch](https://github.com/matthewdeanmartin/tokipona.parser/tree/oracle/tools/oracle)
of its repository has a small program that records what it does with a list of texts.

`test/golden/original.json` holds its answers for the sentences in its own unit tests, in both modes and
three number systems. `npm test` checks that the port gives the same answers with `bugCompatible` on:
456 sentences, 3,264 checks, no differences.

```
node scripts/parity.ts answers.json 20
```

compares any other recording. The port was also run against the 2014 test corpus: 116,334 sentences and
734,623 checks, with 670 differences (0.09%). Those are:

* 640 glosses of foreign text with only one quote mark. The original refuses them, the port doesn't.
* 6 glosses that differ by a space between a word and its part of speech.
* 24 texts with unusual web addresses, because link detection was rewritten.

The corpus isn't in this repository, since it has other people's writing in it.

Two things are deliberately not compared: which exception was thrown, as long as both sides refuse, and
runs of spaces in the gloss.
