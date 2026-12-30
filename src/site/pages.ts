import {
  COMPOUNDS, type Dialect, escapeHtml as esc, firstMeaning, gloss, looseyGoosey, parse, PREPOSITIONS, render, strict, WORDS,
} from "../parser/index.ts";
import { renderViews, VIEWS } from "./results.ts";
import { SAMPLE } from "./sample.ts";
import { noveltySections, TOOL_PAGES } from "./tool-pages.ts";

/**
 * Where search engines should send people. The github.io address is the one that
 * can't expire, so it would stay canonical even if there were a copy elsewhere.
 */
export const CANONICAL = "https://matthewdeanmartin.github.io/tokipona/";
const REPO = "https://github.com/matthewdeanmartin/tokipona";
const ORIGINAL = "https://github.com/matthewdeanmartin/tokipona.parser";

export interface Page {
  /** Directory, with a trailing slash. Empty for the home page. */
  readonly path: string;
  readonly nav: string;
  readonly title: string;
  readonly description: string;
  readonly body: string;
  /** The module in js/site/ that brings the page to life. */
  readonly script?: string;
  /** The page that lists this one. Without it, the page is in the menu. */
  readonly parent?: string;
}

/** An example is parsed while the page is built, so what the documentation claims is what the parser does. */
function example(text: string, dialect: Dialect = strict): string {
  const s = parse(text, dialect);
  return `<div class="example">
<p class="tok" lang="tok">${render(s, "html", dialect)}</p>
<p class="diagram">${esc(render(s, "brackets", dialect))}</p>
<p class="en">${esc(gloss(s, { dialect, pick: firstMeaning }))}</p>
</div>`;
}

function refusal(text: string, dialect: Dialect = strict): string {
  try {
    parse(text, dialect);
  } catch (e) {
    return `<div class="example"><p class="tok refused" lang="tok">${esc(text)}</p><p class="en">${esc((e as Error).message)}</p></div>`;
  }
  throw new Error(`The documentation says this is an error, but it parses: ${text}`);
}

const sampleDialect: Dialect = { ...looseyGoosey, numberType: "Stupid" };

function home(): string {
  const views = renderViews(SAMPLE, sampleDialect, firstMeaning);
  const tabs = VIEWS.map(
    (v) => `<button type="button" role="tab" id="tab-${v.id}" aria-controls="view-${v.id}">${esc(v.label)}</button>`,
  ).join("\n");
  const panels = VIEWS.map((v) => {
    const notes: Partial<Record<string, string>> = {
      gloss: "Yeah, I know, it ain't google translate. Meanings are picked at random from the dictionary, so parse it again for another one.",
      readability: "How hard is this to read? Ordinary formulas count long words, but toki pona has almost none. What gets in the way is <code>pi</code>, names, long strings of function words, and <code>ni</code> and <code>ona</code> pointing at other sentences. Lower is easier. The maximum is a rough guess at the most you could expect in sentences this long.",
      normalized: "This is what the parser reads after it has guessed what you meant. If a guess is wrong, write the marker yourself.",
    };
    return `<section class="view" role="tabpanel" id="view-${v.id}" aria-labelledby="tab-${v.id}">
<h3>${esc(v.label)}</h3>${notes[v.id] ? `\n<p class="note">${notes[v.id]}</p>` : ""}
<div class="out" id="out-${v.id}">${views[v.id]}</div>
</section>`;
  }).join("\n");
  return `<h1>toki pona parser</h1>
<p class="lead">Type some toki pona. Get the structure back.</p>
<label for="source" lang="tok">ilo nimi ni li pona e nimi sina.</label>
<textarea id="source" lang="tok" spellcheck="false" autocapitalize="off">${esc(SAMPLE)}</textarea>
<div class="controls">
<label>Mode <select id="mode"><option value="loose">Loosey Goosey</option><option value="strict">Strict</option></select></label>
<label>Numbers <select id="numbers"><option>Stupid</option><option>Half Stupid</option><option>Body</option><option>Poman</option></select></label>
<button type="button" id="reroll">Parse again</button>
<button type="button" id="share">Copy link</button>
<span id="status" role="status"></span>
</div>
<noscript><p class="note">The parser runs in your browser and needs JavaScript. Below is what it makes of the text above.</p></noscript>
<div role="tablist" aria-label="Results">
${tabs}
</div>
${panels}

<h2>What does a toki pona parser do?</h2>
<p>Toki pona has about 125 words and one sentence template, which makes it small enough to take apart by hand. The parser splits a text into sentences, repairs the irregular bits, and builds a tree of subjects, predicates, modifiers, direct objects and prepositional phrases. Everything else is a way of looking at that tree: a <a href="diagrams/">sentence diagram</a>, colors by part of speech, a word for word English gloss, or JSON.</p>
<p>It is also a fussy proofreader. It catches <code>li</code> after a bare <code>mi</code> or <code>sina</code>, a <code>pi</code> with only one word after it, and long strings of modifiers where a particle went missing.</p>

<h2>Loosey Goosey or Strict?</h2>
<p>In Loosey Goosey mode you write whatever and I try to figure out what you meant. I'm often wrong. In <a href="strict-mode/">Strict mode</a> you annotate the text, and the parser stops guessing. The annotation that matters most is the <a href="prepositions/">explicit preposition marker</a>:</p>
${example("mi tawa, tawa tomo.")}

<h2>Where does my text go?</h2>
<p>Nowhere. The parser runs in your browser. A copied link holds the text after the <code>#</code>, a part of the address that browsers don't send to the server.</p>`;
}

function prepositions(): string {
  return `<h1>Explicit preposition markers for toki pona</h1>
<p class="lead">Put a comma or a tilde in front of a preposition, and the hardest problem in parsing toki pona goes away.</p>

<h2>The problem</h2>
<p>Toki pona has six prepositions: ${PREPOSITIONS.map((p) => `<code>${p}</code>`).join(", ")}. All six can also be nouns, verbs or modifiers, and nothing in the spelling says which one you meant. The other function words don't have this problem. <code>li</code>, <code>e</code>, <code>la</code> and <code>pi</code> are never content words.</p>
<p>So <code>mi tawa tomo</code> has two readings. With <code>tawa</code> as the verb and <code>tomo</code> as its modifier:</p>
${example("mi tawa tomo.")}
<p>With <code>tawa</code> as a preposition, and no verb at all:</p>
${example("mi, tawa tomo.")}
<p>People choose between them without noticing. A program has to guess, and every guess it gets wrong spoils the rest of the sentence.</p>

<h2>The marker</h2>
<p>Write a comma before the preposition, or a tilde stuck to the front of it. They mean the same thing.</p>
<ul>
<li><code>mi moku, lon tomo.</code></li>
<li><code>mi moku ~lon tomo.</code></li>
</ul>
<p>The comma looks like ordinary punctuation, so marked text is still pleasant to read. The tilde is easier to see and can't be confused with any other comma.</p>
${example("jan li pana e kili, tawa mi, lon tomo.")}
<p>The marker also separates two words that look the same. Here the first <code>tawa</code> is the verb and the second is the preposition:</p>
${example("ona li tawa, tawa ma ante.")}

<h2>What the parser does with it</h2>
<ul>
<li>In <a href="../strict-mode/">Strict mode</a> only a marked word is a preposition. No marker, no prepositional phrase.</li>
<li>In Loosey Goosey mode, a sentence without markers gets them by guesswork. If you mark one, the parser assumes you marked them all and leaves the rest alone.</li>
<li>A marked word with a direct object, as in <code>li ~tawa e kiwen</code>, was a verb after all. So was one with nothing after it, as in <code>ni li ~lon</code>.</li>
<li>Marked words are bold and red in the colorized view, and always start a new phrase in the <a href="../diagrams/">diagram</a>.</li>
</ul>

<h2>Guesses that are easy to get wrong</h2>
<p>These are some of the patterns where the parser takes back a guess, found by reading a lot of toki pona:</p>
<div class="scroll"><table>
<tr><th>Pattern</th><th>What it is</th></tr>
<tr><td><code>li tawa e …</code></td><td>a verb, because of the direct object</td></tr>
<tr><td><code>pi tawa …</code></td><td>a modifier, because it follows <code>pi</code></td></tr>
<tr><td><code>e poka …</code></td><td>a noun, because it is the direct object</td></tr>
<tr><td><code>lon poka …</code></td><td>one preposition and one noun, not two prepositions</td></tr>
<tr><td><code>poka li …</code></td><td>a noun, because it is a subject</td></tr>
</table></div>

<h2>Isn't that cheating?</h2>
<p>This parser has used explicit markers since 2014. It felt like a private quirk then. Other people working on parsing toki pona have since arrived at the same conclusion: if you want reliable structure, mark the prepositions. It costs the writer one character, and it is the difference between a parse and a guess.</p>`;
}

function strictMode(): string {
  return `<h1>How to write toki pona for strict mode</h1>
<p class="lead">In strict mode you annotate your text enough for the parser to see numbers, new words, foreign words, prepositions and so on.</p>

<h2>The markers</h2>
<div class="scroll"><table>
<tr><th>Mark</th><th>Meaning</th><th>Example</th></tr>
<tr><td><code>,</code> or <code>~</code></td><td><a href="../prepositions/">Preposition</a></td><td><code>mi, lon ma Mewika.</code> <code>mi ~lon ma Mewika.</code></td></tr>
<tr><td><code>-</code></td><td>Compound word</td><td><code>jan-pona</code></td></tr>
<tr><td><code>#</code></td><td><a href="../numbers/">Number</a>, with dashes instead of spaces</td><td><code>#luka-tu</code> <code>#7</code></td></tr>
<tr><td><code>+</code></td><td>Neologism</td><td><code>+nupa li nimi sin.</code></td></tr>
<tr><td><code>"…"</code></td><td>Foreign words</td><td><code>"Cromulent"</code></td></tr>
<tr><td><code>'…'</code></td><td>Direct quote</td><td><code>'ale li pona.'</code></td></tr>
<tr><td><code>///</code></td><td>Comment, up to the end of the sentence</td><td><code>/// mi sona ala</code></td></tr>
</table></div>
${example("jan-pona mi li jo e soweli #tu, lon tomo.")}
${example("+nupa li nimi sin.")}

<h2>What counts as an error</h2>
<p>Often bad grammar is a missing particle, which looks like a long string of modifiers.</p>
${refusal("jan suli pona lili sewi li moku.")}
<p><code>pi</code> regroups modifiers, so there must be at least two words after it.</p>
${refusal("tomo pi suli li pona.")}
<p>When the whole subject is <code>mi</code> or <code>sina</code>, there is no <code>li</code>.</p>
${refusal("mi li moku e kili.")}
<p>Strict mode also refuses <code>li pi</code>, which many people consider an error. Loosey Goosey mode has always allowed it, because people do write it, and it is perfectly clear.</p>
${refusal("ni li pi mi mute.")}
${example("ni li pi mi mute.", looseyGoosey)}

<h2>Punctuation</h2>
<p>End every sentence with a full stop, colon, question mark or exclamation mark. I can't easily guess that a sentence has ended just because of white space or a new line. The problem is especially acute with titles, scraps of conversation and poetry. An ellipsis looks like the end of a sentence too.</p>
<p>If a prepositional phrase modifies a noun, especially in the subject, join it with dashes: <code>jan lon-ma-mi li jo e mani suli.</code></p>

<h2>Edgy toki pona</h2>
<p>I like to write edgy toki pona, but the parser can't deal with it. Compound prepositions, noun phrases inside the verb phrase, and subordinate clauses, intentional or accidental, will come out wrong or not at all.</p>`;
}

function diagrams(): string {
  const swatches: [string, string, string][] = [
    ["function", "li e la pi en o", "Particles"],
    ["prep", ", tawa", "Marked prepositions"],
    ["compound", "jan-pona", "Compound words"],
    ["proper", "Sonja", "Proper modifiers, that is, names"],
    ["anaphora", "mi sina ona", "Pronouns"],
    ["number", "#tu-wan", "Numbers"],
    ["conjunction", "taso, anu seme, ala, kin", "Conjunctions and tags"],
    ["neologism", "nupa", "Words that aren't in the dictionary"],
    ["foreign", "&quot;New*York&quot;", "Foreign text"],
  ];
  return `<h1>Toki pona sentence diagrams</h1>
<p class="lead">How to read the brackets and the colors.</p>
${example("tenpo ni la jan pi ma suli li wile pana e kili, tawa mi.")}

<h2>Brackets</h2>
<div class="scroll"><table>
<tr><th>Bracket</th><th>Holds</th></tr>
<tr><td><code>[subject]</code></td><td>Everything left of the first <code>li</code>. Imperatives have none.</td></tr>
<tr><td><code>&lt;predicate&gt;</code></td><td>Everything from <code>li</code> or <code>o</code> on</td></tr>
<tr><td><code>\\modal/</code></td><td>Before the verb: <code>ken</code>, <code>wile</code>, <code>awen</code>, <code>open</code>, <code>pini</code></td></tr>
<tr><td><code>%verb</code></td><td>The head verb</td></tr>
<tr><td><code>\\adverb/</code></td><td>What follows the head verb</td></tr>
<tr><td><code>(modifier modifier)</code></td><td>Words after the head of a phrase</td></tr>
<tr><td><code>(- simple chain -)</code></td><td>Phrases joined by one kind of particle, for instance just <code>pi</code></td></tr>
<tr><td><code>{ complex chain }</code></td><td>Simple chains joined by another particle, for instance <code>pi</code> inside <code>en</code></td></tr>
<tr><td><code>{… la}</code></td><td>A fragment that sets the scene</td></tr>
<tr><td><code>|tag|</code></td><td>Tags: <code>kin</code>, <code>ala</code>, <code>moku ala moku</code>, <code>anu seme</code>, <code>taso</code></td></tr>
</table></div>
${example("sina en jan pi toki pona li pona.")}

<h2>What are tags?</h2>
<p>Tags aren't set off from their neighbors by a particle, and they only say something about the one word they are attached to. A tagged word can pop up anywhere that a word can. Without them, every phrase would need a slot between each pair of words, just in case there is an <code>ala</code> in it.</p>
${example("sina wile ala wile moku?")}
${example("sina moku anu seme?")}

<h2>Colors</h2>
<div class="scroll"><table>
<tr><th>Looks like</th><th>Means</th></tr>
${swatches.map(([cls, text, means]) => `<tr><td><span class="${cls}">${text}</span></td><td>${means}</td></tr>`).join("\n")}
</table></div>`;
}

function normalization(): string {
  return `<h1>Normalizing toki pona text</h1>
<p class="lead">Turning what people write into something without surprises.</p>
<p>Parsing perfectly clean text is hard. It is harder to make every part of a program deal with irregularities, so the parser deals with all of them first, and writes down each guess as a marker that you can see in the Normalized tab.</p>

<h2>Two design mistakes</h2>
<p>For a parser, toki pona has two. First, there is a lot of overlap between content words and function words. The six prepositions can also be nouns and verbs, so normalization makes a best guess and <a href="../prepositions/">marks the prepositions</a>.</p>
<p>The other mistake was dropping <code>li</code> after <code>mi</code> and <code>sina</code>. It makes parsing harder, and the language isn't any more concise for it. So normalization puts the missing <code>li</code> back, and the parser takes it out again when it repeats a sentence to you. If you put it there yourself, that's an error.</p>

<h2>What changes</h2>
<div class="scroll"><table>
<tr><th>You write</th><th>The parser reads</th></tr>
${[
  "mi moku   e kili.", "mi mute li tawa ma tomo.", "ona li pana e kili tawa mi.", "jan pona mi li kama.",
  "mi lukin e New York.", "tenpo ni la o moku!", "SINA WILE E NI?",
].map((t) => `<tr><td><code>${esc(t)}</code></td><td><code>${esc(renderViews(t, sampleDialect, firstMeaning).normalized.replace(/<\/?p>/g, "").replace(/&quot;/g, '"'))}</code></td></tr>`).join("\n")}
</table></div>
<p>Meet <code lang="tok">jan Sanwan</code>, the invisible subject. An order after <code>la</code> has no subject, and the parser wants one, so it makes one up. You will never see them in the diagram.</p>

<h2>When it goes wrong</h2>
<p>Write the marker yourself, or switch to <a href="../strict-mode/">Strict mode</a>, where nothing is inferred except the missing <code>li</code>.</p>`;
}

function numbersPage(): string {
  const table = (rows: [string, string][]) =>
    `<div class="scroll"><table><tr><th>Value</th><th>Word</th></tr>${rows.map(([v, w]) => `<tr><td>${v}</td><td>${w}</td></tr>`).join("")}</table></div>`;
  return `<h1>Toki pona numbers, four ways</h1>
<p class="lead">There are lots and lots of community proposals for numbers. This parser supports four: Stupid, Half Stupid, Poman and Body.</p>
<p>The parser works best with explicit numbers: a <code>#</code> in front and dashes instead of spaces, as in <code>#luka-wan</code>. Digits work too, as in <code>#123</code>. If you don't mark them, tell the parser which system you use.</p>
${example("ona li jo e waso #luka-tu.", { ...strict, numberType: "Half Stupid" })}

<h2>Stupid</h2>
<p>Pick numbers from the list until they add up. <code>mute</code> isn't really a number, it just means many.</p>
${table([["0", "ala"], ["1", "wan"], ["2", "tu"], ["3", "tu wan"], ["4", "tu tu"]])}

<h2>Half Stupid</h2>
<p>The same idea with bigger building blocks.</p>
${table([["1", "wan"], ["2", "tu"], ["5", "luka"], ["7", "luka tu"], ["10", "luka luka"], ["20", "mute"], ["100", "ali or ale"]])}

<h2>Poman</h2>
<p>Half Stupid numbers written like Roman numerals. Capitalize, and use only the first letter: <code>#AAMMTW</code> is 100 + 100 + 20 + 20 + 2 + 1 = 243.</p>
${example("ona li jo e waso #AAMMTW.", { ...strict, numberType: "Poman" })}

<h2>Body</h2>
<p>A decimal system in which body parts are digits. It has no particular blessing, and as of 2014 no evidence of use by anyone but me. It was easier than pretending that numbers don't show up in real life translation exercises.</p>
${table([
  ["0", "ala"], ["1", "nena or wan"], ["2", "oko or tu"], ["3", "kute"], ["4", "uta"], ["5", "luka"],
  ["6", "insa"], ["7", "monsi"], ["8", "palisa or lupa"], ["9", "noka"],
])}
<p>The digits go in order, so <code>#nena-oko-kute</code> is 123. Body numbers just about have to be marked, because there is no easy way to tell three digits from an ear, an eye and a nose.</p>
${example("ona li jo e waso #nena-oko-kute.")}`;
}

const POS_NAMES: Record<string, string> = {
  noun: "n", vi: "vi", vt: "vt", adj: "adj", adv: "adv", interj: "interj", prep: "prep", pronoun: "pron", conj: "conj",
  conditional: "cond", kama: "kama",
};
const meaningsOf = (ms: readonly string[]): string => esc(ms.map((m) => m.trim()).filter((m) => m !== "").join(", "));

function dictionary(): string {
  const words = Object.entries(WORDS);
  const compounds = Object.entries(COMPOUNDS)
    .filter(([key]) => /^[a-z]+(-[a-zA-Z]+)+$/.test(key))
    .sort(([a], [b]) => a.localeCompare(b));
  const sections = Map.groupBy(compounds, ([key]) => key[0]!);
  return `<h1>Toki pona dictionary and compound words</h1>
<p class="lead">The ${words.length} words and ${compounds.length.toLocaleString("en")} compounds that the parser uses for its English glosses.</p>
<p>The words started out as jan Sonja's classic word list and were extended by hand in 2014, so newer usage is missing. Any word can be used as any part of speech, but only a few combinations are listed. When one is missing, the parser borrows a meaning from another part of speech.</p>
<p>The compounds are phrases that must be glossed as a unit to make sense. Toki pona has no official compounds, so treat them as things people have said, not as rules.</p>
<p>Jump to compounds: ${[...sections.keys()].map((l) => `<a href="#compounds-${l}">${l}</a>`).join(" ")}</p>

<h2 id="words">Words</h2>
<ul class="entries">
${words.map(([w, entry]) => `<li id="${w}"><b lang="tok">${w}</b> ${Object.entries(entry).map(([pos, ms]) => `<i>${POS_NAMES[pos] ?? pos}</i> ${meaningsOf(ms!)}`).join("; ")}</li>`).join("\n")}
</ul>
${[...sections].map(([letter, entries]) => `<h2 id="compounds-${letter}">Compounds: ${letter}</h2>
<ul class="entries">
${entries.map(([k, ms]) => `<li><b lang="tok">${esc(k.replaceAll("-", " "))}</b> ${meaningsOf(ms)}</li>`).join("\n")}
</ul>`).join("\n")}`;
}

/** Largest first, so that a number uses as few words as possible: 243 is ale ale mute mute tu wan. */
export function numberWords(n: number): string[] {
  const words: string[] = [];
  for (const [value, word] of [[100, "ale"], [20, "mute"], [5, "luka"], [2, "tu"], [1, "wan"]] as const) {
    for (; n >= value; n -= value) words.push(word);
  }
  return words.length > 0 ? words : ["ala"];
}

function novelties(): string {
  const lines = Array.from({ length: 351 }, (_, n) => {
    const words = numberWords(n);
    const poman = n === 0 ? "" : ` ${words.map((w) => w[0]!.toUpperCase()).join("")}`;
    return `<li><i>${n}</i> ${words.join(" ")}<b>${poman}</b></li>`;
  });
  return `<h1>More toki pona novelties</h1>
<p class="lead">Things that are of little or no use, brought back from my old tokipona.net/tp site.</p>

<h2>Tools with a page of their own</h2>
<ul>
${TOOL_PAGES.map((p) => `<li><a href="../${p.path}">${p.nav}</a>. ${p.teaser}</li>`).join("\n")}
</ul>
${noveltySections()}

<h2>Roman numbers as a Christmas tree</h2>
<p>Count with <code>wan</code>, <code>tu</code>, <code>luka</code>, <code>mute</code> and <code>ale</code>, and add the <a href="../numbers/">Poman numerals</a>, which are the same thing in capital letters. The system breaks down at about 350, but is bearable to write if you use Roman style numerals. All that said, it looks like a Christmas tree if you list them centered.</p>
<div class="scroll"><ol class="tree" lang="tok">
${lines.join("\n")}
</ol></div>`;
}

function community(): string {
  return `<h1>Toki pona community</h1>
<p class="lead">Chat and hang out with the sort of people who thought it cromulent to learn toki pona.</p>
<p>This may be the least stable page of the site. The center of toki pona has moved from a mailing list to forums to Facebook to Discord, and will move again, but who knows when. Links checked in December 2026.</p>

<h2>Where people are now</h2>
<ul>
<li><a href="https://discord.gg/mapona">ma pona pi toki pona</a> on Discord, with about 20,000 members.</li>
<li><a href="https://www.reddit.com/r/tokipona/">r/tokipona</a> on Reddit.</li>
<li><a href="https://www.facebook.com/groups/sitelen/">The Facebook group</a>, the center of activity in 2014 and still there.</li>
<li><a href="https://sona.pona.la/wiki/Communities">The list of communities on sona pona</a>, the toki pona wiki. It is long, sorted by platform and language, and kept up by people who are actually there. If a link on this page is dead, look on that one.</li>
</ul>

<h2>Reading and learning</h2>
<ul>
<li><a href="https://tokipona.org">tokipona.org</a>, the official site of jan Sonja, who created the language.</li>
<li><a href="https://linku.la">lipu Linku</a>, a dictionary that keeps up with how words are used today, unlike <a href="../dictionary/">mine</a>.</li>
<li><a href="https://lipu-sona.pona.la">lipu sona pona</a>, a course.</li>
<li><a href="https://liputenpo.org">lipu tenpo</a>, a magazine written in toki pona.</li>
<li><a href="https://tokipona.net/tp/janpije/">jan Pije's lessons</a>.</li>
<li><a href="https://elzr.com/projects/tokipona/">Toki pona in 76 illustrated lessons</a>, by jan Elisa.</li>
<li><a href="https://en.wikibooks.org/wiki/Toki_Pona">The Wikibooks reference grammar</a>, which I had a hand in.</li>
</ul>

<h2>Why learn it?</h2>
<p>Most people judge a language by its prestige and by how many people speak it. Latin and Sanskrit have prestige but no speakers, and people still study them. Chinese and English have lots of speakers. Toki pona has neither. It is not and will never be a language for substantive communication between people who otherwise couldn't communicate, so get <i>lingua franca</i> thinking out of your mind.</p>
<p>Try it for what it is. It isn't a movie language, it isn't trying to fool a professional field linguist, it isn't trying to unite a fractured Europe, and it isn't trying to be a more logical way to say something. That would be Klingon, Tolkien's Elvish, Esperanto and Lojban respectively. What it is good for:</p>
<ul>
<li><b>A cheap learning exercise.</b> People report reading and writing texts after about 30 hours of study. It is the least expensive language learning experiment I know of. The same 30 hours of something prestigious like French leave you unable to say anything at all.</li>
<li><b>A lab language.</b> Academics often make up a language on the spot for an experiment. Toki pona has served in that role, though most papers only mention it as an example of an artificial language.</li>
<li><b>An exercise in simplicity.</b> The original promotional materials mentioned taoism, yoga, zen, simplicity and positivity. That a language can embody these is a sort of Sapir-Whorf theory, which doesn't have a lot of support in science. Guy Deutscher's <cite>Through the Language Glass</cite> is good on how it might work.</li>
<li><b>Making up a language without making up all of it.</b> The outline has stayed the same since about two years after its release, and people keep inventing scripts, number systems and other peripheral things for it. You get an, admittedly small, audience for your efforts.</li>
<li><b>Whimsy.</b> Symbol boards for people who can't speak, talking to animals, or a first contact language that aliens could decipher. Who knows.</li>
</ul>

<h2>How many people speak it?</h2>
<p>In 2014 I wanted to compile a census, because the number of speakers was a bunch of wild guesses. Other people have since done it properly. <a href="https://tokiponacensus.github.io/results2024">The 2024 census</a> had about 2,000 responses.</p>

<h2>Where people were</h2>
<ul>
<li>LiveJournal used to be very active: <a href="https://tokipona.livejournal.com">in general</a> and <a href="https://ru-tp.livejournal.com">in Russian</a>.</li>
<li>Blogs come and go, mostly go: <a href="http://soweli.blogspot.com">soweli nasa</a> and <a href="http://tpnimi.blogspot.com">tp nimi</a>.</li>
<li>The Yahoo mailing list, forums.tokipona.org, toki lili and the Skype chats are gone.</li>
</ul>`;
}

function about(): string {
  return `<h1>About this toki pona parser</h1>
<p class="lead">Written by hand in C# in the last months of 2014. Now a static page that costs nothing to keep alive.</p>
<p>The original was a C# library and an ASP.NET site by Matthew Dean Martin. The site closed when hosting it cost too much. Its README said: <q>Maybe someday I'll convert it all to javascript (ha!) and host it as a static file.</q> This is that.</p>
<p>The <a href="${ORIGINAL}">original C# source</a> is still there, untouched. The <a href="${REPO}">TypeScript version</a> is an LLM translation of it, checked against the original's own output.</p>

<h2>Decisions, some of them quirky</h2>
<ul>
<li><a href="../prepositions/">Prepositions are marked</a>, by you or by the parser's best guess.</li>
<li>The missing <code>li</code> after <code>mi</code> and <code>sina</code> is put back before parsing.</li>
<li><code>li pi</code> is fine.</li>
<li><code>ala</code>, <code>kin</code> and <code>moku ala moku</code> are tags on a single word, a sort of phrasal morphology.</li>
<li><code>ken</code>, <code>wile</code>, <code>awen</code>, <code>open</code>, <code>pini</code> and even <code>seme</code> are modals. <code>kama</code> and <code>tawa</code> aren't, they're in a category of their own.</li>
<li>More than three modifiers in a row is suspicious.</li>
<li>Glosses pick a meaning at random. Seeing three different translations of one sentence is the lesson.</li>
</ul>

<h2>Known limits</h2>
<ul>
<li>The diagram draws all the brackets, even around a single word.</li>
<li><code>en</code> and <code>anu</code> can't yet join direct objects or prepositional phrases.</li>
<li>Direct quotes are recognized but not understood.</li>
<li>The vocabulary is from 2014.</li>
</ul>
<p>Found some toki pona that should parse and doesn't? <a href="${REPO}/issues">Open an issue</a> with the sentence in it.</p>`;
}

const MENU: readonly Page[] = [
  {
    path: "", nav: "Parser", script: "app",
    title: "Toki pona parser: diagram, colorize and gloss sentences",
    description: "Free online toki pona parser. Paste a text to get sentence diagrams, colors by part of speech, an English gloss and grammar errors. Runs in your browser.",
    body: home(),
  },
  {
    path: "prepositions/", nav: "Prepositions",
    title: "Explicit preposition markers for toki pona",
    description: "Toki pona's six prepositions are also nouns and verbs. Marking them with a comma or a tilde makes sentences parse reliably. Rules and examples.",
    body: prepositions(),
  },
  {
    path: "strict-mode/", nav: "Strict mode",
    title: "How to write machine readable toki pona: strict mode",
    description: "How to annotate toki pona so a parser can read it: markers for prepositions, compounds, numbers, new words and foreign text, plus common grammar errors.",
    body: strictMode(),
  },
  {
    path: "diagrams/", nav: "Diagrams",
    title: "Toki pona sentence diagrams: brackets and colors explained",
    description: "How to read bracketed toki pona sentence diagrams: subjects, predicates, pi and en chains, la fragments, modals and tags, with parsed examples.",
    body: diagrams(),
  },
  {
    path: "normalization/", nav: "Normalization",
    title: "Normalizing toki pona text before parsing",
    description: "How a parser cleans up toki pona: restoring li after mi and sina, marking prepositions, joining compound words and quoting foreign text.",
    body: normalization(),
  },
  {
    path: "numbers/", nav: "Numbers",
    title: "Toki pona numbers: four number systems compared",
    description: "Four ways to count in toki pona: Stupid, Half Stupid, Poman and Body numbers, with tables, examples and how to write them for the parser.",
    body: numbersPage(),
  },
  {
    path: "dictionary/", nav: "Dictionary",
    title: "Toki pona dictionary with over 1,600 compound words",
    description: "Toki pona to English word list by part of speech, and more than 1,600 compound words and phrases such as jan pona, tomo tawa and telo nasa.",
    body: dictionary(),
  },
  {
    path: "novelties/", nav: "More novelties", script: "browser/novelties",
    title: "Toki pona novelties: cuss words, relexes and a Christmas tree",
    description: "Toki pona toys: generate cuss words, mutate the sounds, relex it into Latin, list every possible word and minimal pair, and see numbers as a Christmas tree.",
    body: novelties(),
  },
  {
    path: "community/", nav: "Community",
    title: "Toki pona community: where to chat, read and learn",
    description: "Where toki pona speakers gather today: Discord, Reddit, Facebook, the sona pona wiki, courses, a magazine and the census, plus the places that went quiet.",
    body: community(),
  },
  {
    path: "about/", nav: "About",
    title: "About the toki pona parser",
    description: "The story and design decisions of a handwritten toki pona parser from 2014, now translated to TypeScript and running as a static page.",
    body: about(),
  },
];
const PAGES: readonly Page[] = [...MENU, ...TOOL_PAGES];

const jsonLd = (page: Page): object =>
  page.path === ""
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
        author: { "@type": "Person", name: "Matthew Dean Martin", url: "https://github.com/matthewdeanmartin" },
        license: "https://opensource.org/license/mit",
      }
    : {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { name: "toki pona parser", path: "" },
          ...MENU.filter((p) => p.path === page.parent),
          page,
        ].map((p, i) => ({ "@type": "ListItem", position: i + 1, name: "nav" in p ? p.nav : p.name, item: CANONICAL + p.path })),
      };

function layout(page: Page): string {
  // Relative links, so that the same files work under /tokipona/ and at the root of another domain.
  const root = page.path === "" ? "./" : "../";
  const nav = MENU.map(
    (p) => `<a href="${root}${p.path}"${p === page ? ' aria-current="page"' : p.path === page.parent ? ' aria-current="true"' : ""}>${p.nav}</a>`,
  ).join("\n");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
<link rel="canonical" href="${CANONICAL}${page.path}">
<link rel="icon" href="${root}favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${root}style.css">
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
<script type="application/ld+json">${JSON.stringify(jsonLd(page)).replaceAll("<", "\\u003c")}</script>
${page.script ? `<script type="module" src="${root}js/site/${page.script}.js"></script>` : ""}
</head>
<body>
<header>
<a class="home" href="${root}">toki pona parser</a>
<nav aria-label="Main">
${nav}
</nav>
</header>
<main>
${page.body}
</main>
<footer><p>Free software, MIT license. <a href="${REPO}">Source on GitHub</a>. Toki pona was created by Sonja Lang; this site is unofficial.</p></footer>
</body>
</html>
`;
}

/** Every generated file, by path relative to the root of the site. */
export function site(): Map<string, string> {
  const files = new Map(PAGES.map((p) => [`${p.path}index.html`, layout(p)]));
  files.set(
    "sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${PAGES.map((p) => `<url><loc>${CANONICAL}${p.path}</loc></url>`).join("\n")}
</urlset>
`,
  );
  files.set("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${CANONICAL}sitemap.xml\n`);
  files.set(
    "404.html",
    `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>lipu li lon ala</title></head>
<body style="font:1.2rem/1.6 system-ui,sans-serif;max-width:36rem;margin:4rem auto;padding:0 1rem">
<h1 lang="tok">lipu ni li lon ala.</h1>
<p>That page doesn't exist. <a href="${CANONICAL}">The toki pona parser does.</a></p>
</body>
</html>
`,
  );
  return files;
}
