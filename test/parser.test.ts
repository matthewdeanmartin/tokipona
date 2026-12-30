import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  type Dialect, firstMeaning, gloss, looseyGoosey as loose, normalize, numberValue, parse, parseText, render,
  splitParagraphs, splitSentences, strict, TpError,
} from "../src/parser/index.ts";

const echo = (s: string, d: Dialect = loose) => render(parse(s, d), "text", d);
const diagram = (s: string, d: Dialect = loose) => render(parse(s, d), "brackets", d);
const english = (s: string, d: Dialect = loose) => gloss(parse(s, d), { dialect: d, pick: firstMeaning });
const refuses = (s: string, message: RegExp, d: Dialect = loose) =>
  assert.throws(() => parse(s, d), (e) => e instanceof TpError && message.test(e.message));
const poman: Dialect = { ...loose, numberType: "Poman" };
const halfStupid: Dialect = { ...loose, numberType: "Half Stupid" };

describe("quirks that are the whole point", () => {
  test("a preposition is marked with a tilde or a comma", () => {
    const marked = "[{(- mi -)}] <%tawa, tawa {(- tomo -)}>.";
    assert.equal(diagram("mi tawa, tawa tomo.", strict), marked);
    assert.equal(diagram("mi tawa ~tawa tomo.", strict), marked);
    assert.equal(diagram("mi tawa tomo.", strict), "[{(- mi -)}] <%tawa \\tomo/>.");
  });
  test("loosey goosey mode guesses the markers", () => {
    assert.equal(normalize("mi moku e kili lon tomo sina.", loose), "mi li moku e kili ~lon tomo sina.");
  });
  test("strict mode doesn't guess", () => {
    assert.equal(normalize("jan li moku e kili lon tomo sina.", strict), "jan li moku e kili lon tomo sina.");
  });
  test("a preposition with a direct object is a verb", () => {
    assert.equal(diagram("ona li tawa e kiwen."), "[{(- ona -)}] <li %tawa (- e kiwen -)>.");
  });
  test("li goes back in after mi and sina, and out again on the way back", () => {
    assert.equal(normalize("mi moku.", loose), "mi li moku.");
    assert.equal(echo("mi moku."), "mi moku.");
    assert.equal(echo("mi mute li moku."), "mi mute li moku.");
  });
  test("mi li is an error", () => refuses("mi li moku.", /li must be skipped/));
  test("jan Sanwan is the invisible subject", () => {
    assert.equal(normalize("tenpo ni la o moku!", loose), "tenpo-ni la jan Sanwan o moku!");
    assert.equal(echo("tenpo ni la o moku!"), "tenpo-ni la o moku!");
  });
  test("li pi is valid when loose", () => {
    assert.equal(diagram("ni li pi mi mute."), "[{(- ni -)}] <li pi {(- mi (mute) -)}>.");
  });
  test("li pi is an error when strict", () => refuses("ni li pi mi mute.", /li pi isn't allowed/, strict));
  test("pi needs two words after it", () => {
    refuses("jan pi suli li moku.", /at least 2 words/);
    assert.equal(echo("jan pi ma mute li moku."), "jan pi ma mute li moku.");
  });
  test("tags belong to a word, not to the phrase", () => {
    assert.equal(diagram("sina moku ala moku?"), "[{(- sina -)}] <%moku |ala moku|>?");
    assert.equal(diagram("sina moku anu seme?"), "[{(- sina -)}] <%moku> |anu seme|?");
  });
  test("a long run of modifiers means a particle is missing", () => {
    refuses("jan suli pona lili sewi li moku.", /Suspiciously long/, strict);
  });
  test("foreign text, neologisms and comments", () => {
    assert.equal(normalize("mi lukin e New York.", loose), 'mi li lukin e "New*York".');
    assert.match(render(parse("+nupa li nimi sin.", strict), "html"), /class="neologism"/);
    assert.equal(parse("/// mi pakala", loose).type, "comment");
  });
  test("one bad sentence doesn't spoil the rest", () => {
    assert.deepEqual(parseText("mi moku. mi li moku. sina pona.").map((r) => r.ok), [true, false, true]);
  });
});

describe("numbers", () => {
  test("four systems", () => {
    assert.equal(numberValue("#tu-wan", { ...loose, numberType: "Stupid" }), "3");
    assert.equal(numberValue("#luka-tu-wan", halfStupid), "8");
    assert.equal(numberValue("#mute-mute", halfStupid), "40");
    assert.equal(numberValue("#nena-oko-kute", loose), "123");
    assert.equal(numberValue("#AAMMTW", poman), "243");
    assert.equal(numberValue("#W", poman), "1");
  });
  test("numbers show up in the gloss", () => {
    assert.match(english("ona li jo e waso #AAMMTW.", poman), /243/);
    assert.match(english("ona li jo e waso #luka-tu.", halfStupid), /7/);
  });
});

/** Each of these is a defect in the original, reproduced only with bugCompatible. */
describe("bugs fixed since 2014", () => {
  test("fragments in front of a condition survive", () => {
    assert.equal(echo("tenpo ni la ona li kama la mi moku."), "tenpo-ni la ona li kama la mi moku.");
  });
  test("two conditions keep their order and their la", () => {
    assert.equal(echo("sina kama la ona li moku la mi pona."), "sina kama la ona li moku la mi pona.");
  });
  test("en is and, pi is of", () => {
    assert.match(english("jan en meli li musi."), /^person and woman/);
    assert.match(english("tomo pi ma mute li suli."), / of /);
  });
  test("li pi makes it into the gloss", () => assert.match(english("ni li pi mi mute."), /is of/));
  test("sloppy li pi isn't mistaken for foreign text", () => {
    assert.equal(normalize("len ni li pi mi ala.", loose), "len ni li pi mi ala.");
  });
  test("a word that ends in la isn't la", () => assert.match(english("kala la mi moku."), /^fish/));
  test("ilo lukin li keeps its space", () => {
    assert.equal(normalize("ilo lukin li suli.", loose), "ilo-lukin li suli.");
  });
  test("16: isn't foreign", () => assert.equal(normalize("lipu Matejo 16:", loose), "lipu Matejo 16:"));
  test("nena ma is a mountain, not a number", () => assert.equal(normalize("nena ma li suli.", halfStupid), "nena-ma li suli."));
  test("HTML in the input is text in the output", () => {
    const html = render(parse('jan li lukin e "<img/src=x>".', strict), "html");
    assert.doesNotMatch(html, /<img/);
    assert.match(html, /&lt;img/);
  });
  test("we aren't many Is", () => {
    const dialect = loose;
    assert.match(gloss(parse("mi mute li moku."), { dialect, pick: firstMeaning, partsOfSpeech: true }), /^many\(adj\) I\(noun\)/);
  });
  test("https links are recognised too", () => {
    const [sentence, ...rest] = splitSentences("o lukin e https://example.com/a.b?c=d.");
    assert.equal(rest.length, 0);
    assert.equal(normalize(sentence!, loose), 'o lukin e "URLSNOTSUPPORTED".');
  });
});

test("paragraphs", () => {
  assert.deepEqual(splitParagraphs("mi moku.\r\n\r\nsina moku."), ["mi moku.", "sina moku."]);
  assert.deepEqual(splitParagraphs("mi moku.\nsina moku."), ["mi moku.", "sina moku."]);
});
