/** The quirky tools: pages that More novelties links to, and the sections of More novelties itself. */
import { escapeHtml as esc } from "../parser/index.ts";
import { DOMAINS, type DomainStatus } from "../tools/data/domains.ts";
import { LATIN } from "../tools/data/relex.ts";
import { glossByPosition, positionHtml, structureHtml } from "../tools/gloss.ts";
import { FORMATS, GUINNESS } from "../tools/interlinear.ts";
import { lorem } from "../tools/lorem.ts";
import { seeded } from "../tools/random.ts";
import { readingHtml } from "../tools/reading.ts";
import { decode, RUNE_NAMES, RUNES, SCRIPTS } from "../tools/scripts.ts";
import { transliterate } from "../tools/transliterate.ts";
import { LETTERS, logotome, logotomeSize, minimalPairs, mutate, randomMapping, relex, sandhi } from "../tools/words.ts";
import type { Page } from "./page.ts";
import { SAMPLE } from "./sample.ts";
import {
  cussHtml, explainHtml, linesHtml, loremHtml, markReal, mutantsHtml, namesHtml, PLAIN_WORDS, scriptHtml, spellingHtml,
} from "./tool-html.ts";

const NEEDS_SCRIPT = `<noscript><p class="note">This runs in your browser and needs JavaScript. Below is an example.</p></noscript>`;
const count = (n: number): string => n.toLocaleString("en");
const area = (id: string, label: string, text: string): string =>
  `<label for="${id}">${label}</label>
<textarea id="${id}" spellcheck="false" autocapitalize="off">${esc(text)}</textarea>`;

function name(): string {
  const places = ["Australia", "Brazil", "Canada", "Egypt", "Finland", "Germany", "India", "Japan", "Mexico", "Norway", "Portugal", "Zambia"];
  const people = ["Anna", "Benjamin", "Christopher", "Elizabeth", "Kevin", "Maria", "Matthew", "Oliver", "Robert", "Sophia", "Thomas", "William"];
  const table = (head: string, names: readonly string[]): string =>
    `<table>\n<tr><th>${head}</th><th>Toki pona</th></tr>\n${names.map((n) => `<tr><td>${n}</td><td lang="tok">${transliterate(n)}</td></tr>`).join("\n")}\n</table>`;
  return `<h1>Your name in toki pona</h1>
<p class="lead">Type a name and get something that a toki pona speaker can pronounce.</p>
<label for="name">Name</label>
<input id="name" value="Maria" autocomplete="off" spellcheck="false" maxlength="200">
${NEEDS_SCRIPT}
<div class="out" id="out" aria-live="polite">${namesHtml("Maria")}</div>

<h2>How to use it</h2>
<p>A name in toki pona is a proper modifier. It describes the word before it and can't stand alone, so a person is <code>jan</code> and then the name, a country is <code>ma</code>, and a language is <code>toki</code>. To introduce yourself, say <code>mi jan Malija</code> or <code>nimi mi li jan Malija</code>.</p>
<p>These are only suggestions. It is your name, so pick the one that sounds like you. The machine thinks that I'm jan ${transliterate("Matthew")}, but I go by jan Mato.</p>

<h2>What the machine can't decide for you</h2>
<ul>
<li>Whether <i>r</i> becomes <code>l</code>, <code>w</code> or <code>k</code>. It depends on which <i>r</i> you say.</li>
<li>Whether to split consonant clusters or merge them, and which vowel to split them with. I use <code>i</code>.</li>
<li>Whether to split vowel clusters or merge them. The neutral consonants are <code>j</code> and <code>w</code>.</li>
<li>Whether <i>th</i> is <code>s</code> or <code>t</code>.</li>
<li>What to do with crazy English spelling, for example whether that final <i>e</i> is silent.</li>
<li>Whether to follow the English name or the local one, as in Rome and Roma.</li>
</ul>
<p>It works on letters, not on sounds. If you spell the name the way it sounds, you get a better result.</p>

<h2>Examples</h2>
<div class="side">
${table("Person", people)}
${table("Place", places)}
</div>
<p>These are what the machine makes of the English names. Many countries have a customary toki pona name, which is often based on the local name instead.</p>

<h2>The rules it has to follow</h2>
<p>Toki pona has 14 letters: <code>a e i o u j k l m n p s t w</code>. A syllable is a consonant and a vowel, and sometimes a final <code>n</code>. Only the first syllable can do without the consonant. <code>ji</code>, <code>ti</code>, <code>wo</code> and <code>wu</code> are not allowed, and neither are <code>nm</code> and <code>nn</code>.</p>
<p>I wrote the algorithm in 2007 and updated it in 2010. It used to let some illegal clusters through. That is fixed now.</p>`;
}

function waysToWrite(): string {
  const notes: Record<(typeof SCRIPTS)[number]["id"], string> = {
    codes: "Proposed by jan Ante. Names are in capitals. Without spaces it is ambiguous now and then, because <code>!</code> is both the word <code>o</code> and an exclamation mark.",
    kanji: "Proposed by Erik Olsen and others. The particles are in hiragana.",
    hanzi: "Proposed by jan Josan. Words that came later have no character, and stay in Latin letters.",
    dingbats: "Proposed by Henrik Theiling. Whether you see symbols or little boxes depends on your fonts.",
    runes: "One rune for each of the 14 letters, snubbing all the gods represented by the other 10 runes.",
  };
  const encoded = SCRIPTS[1].encode("mi olin e sina.");
  return `<h1>Ways to write toki pona</h1>
<p class="lead">Two letter codes, kanji, Chinese characters, dingbats and runes. And back again.</p>
${area("source", "Your text", SAMPLE)}
${NEEDS_SCRIPT}
<p>With about 125 words, you can give every word a symbol of its own, and the text gets a lot shorter. That is what I called compression on the old site. These are the proposals I collected there.</p>
${SCRIPTS.map((s) => `
<h2 id="${s.id}">${s.label}</h2>
<p>${notes[s.id]}</p>
<div class="out script" id="out-${s.id}">${scriptHtml(s.id, SAMPLE)}</div>`).join("\n")}
<div class="scroll"><table>
<tr><th>Letter</th><th>Rune</th><th>Name</th></tr>
${Object.entries(RUNE_NAMES).map(([l, n]) => `<tr><td>${l}</td><td class="script">${RUNES[l]}</td><td>${n}</td></tr>`).join("\n")}
</table></div>

<h2 id="back">Back to letters</h2>
${area("encoded", "Paste any of the above, with or without spaces. I'll work out which one it is.", encoded)}
<div class="out" id="out-decoded">${linesHtml(decode(encoded))}</div>

<h2 id="spelling">Spelling a word out loud</h2>
<label for="word">Word</label>
<input id="word" value="soweli" autocomplete="off" spellcheck="false" maxlength="100">
<div class="out" id="out-spelling">${spellingHtml("soweli")}</div>
<p>There are several proposals. The incomplete official one uses Greek names as proper modifiers, like <code>sitelen Alepa</code>. To be really nitpicky it should be <code>sitelen Alepa pi toki Elena</code>. Naming things with proper modifiers is back door vocabulary growth, though, and letter names that describe the sound or the shape get very, very long.</p>
<p>The military alphabet gives each letter an essentially arbitrary word that won't easily be confused with another.</p>`;
}

const loremPage = (): string => `<h1>Toki pona lorem ipsum generator</h1>
<p class="lead">Filler text with good grammar and no meaning.</p>
<div class="controls">
<label>Paragraphs <input id="paragraphs" type="number" min="1" max="50" value="5"></label>
<button type="button" id="again" class="solid">Generate</button>
<button type="button" id="copy">Copy text</button>
<button type="button" id="copy-html">Copy HTML</button>
<span id="status" role="status"></span>
</div>
${NEEDS_SCRIPT}
<div class="out" id="out" lang="tok">${loremHtml(lorem(5, seeded(2010)))}</div>

<h2>How it works</h2>
<p>I wrote this because the lorem ipsum generator that people used made defective toki pona. It picked words without regard for grammar, and even put in <i>vt</i> and <i>vi</i>, which are abbreviations for parts of speech. That is unnecessary. Toki pona has only one sentence pattern, and it can be obeyed quite easily.</p>
<p>So this one picks a kind of sentence, with a noun, a place or a verb as the predicate. Then it adds conditions, modifiers, direct objects and prepositional phrases, and restricts most words to the places in the sentence where you would expect them. <a href="../">My own parser</a> accepts about 99% of it.</p>
<p>What it says is your problem. The words are random, so read it before you put it on a poster.</p>`;

function glossPage(): string {
  const sentence = "mi moku e kili.";
  const cells = glossByPosition(sentence)[0]!;
  return `<h1>Two quirky toki pona glossers</h1>
<p class="lead">How I glossed toki pona before I had a parser.</p>
${area("source", "Your text", SAMPLE)}
${NEEDS_SCRIPT}
<p>Glossing is a pain. Most glossing rules are meant for languages that inflect, not for isolating ones. They also assume that one word has many meanings, while in toki pona it takes many words to equal one meaning. And because the words are so vague, a decent glosser has to pick from ten possible meanings for each of them.</p>
<p>The <a href="../">parser's gloss</a> picks a meaning at random. These two always give the same one, and ask only what position a word is in.</p>

<h2>By position</h2>
<p>The first one doesn't know what a sentence is. It looks at the word before and the word after: a noun follows <code>e</code> or <code>pi</code>, a verb follows <code>li</code>, and whatever comes after a noun is a modifier. In <code>${sentence}</code> that is enough to get <i>${cells.map((c) => esc(c.gloss)).join(" ")}</i>.</p>
<div class="out scroll" id="out-position">${positionHtml(SAMPLE)}</div>

<h2>By structure</h2>
<p>The second one cuts the sentence at <code>la</code>, <code>li</code>, <code>e</code> and the prepositions first. I never finished it. The old page printed <i>V/Adv</i> where the verb should be, and a number for the words it had lost track of. Now it does what it was meant to do.</p>
<div class="out scroll" id="out-structure">${structureHtml(SAMPLE)}</div>

<p>To format a gloss that you made yourself, in any language, use the <a href="../interlinear-gloss/">interlinear gloss formatter</a>.</p>`;
}

const interlinearPage = (): string => `<h1>Interlinear gloss formatter</h1>
<p class="lead">Enter a sentence, a translation and a mini dictionary. Get HTML with the words lined up. Works for any language.</p>
<label for="text">Text to gloss</label>
<input id="text" value="${esc(GUINNESS.text)}" autocomplete="off" spellcheck="false">
<label for="translation">Fluent English</label>
<input id="translation" value="${esc(GUINNESS.translation)}" autocomplete="off">
${area("dictionary", "Dictionary, one word and its gloss on each line, with a comma in between", GUINNESS.dictionary)}
<div class="controls"><button type="button" id="blank">Start a dictionary from the text</button></div>
${NEEDS_SCRIPT}
<p>No dictionary yet? Press the button to get one with everything but the translations, and fill those in. Lines look like this:</p>
<pre>telo,water
amuq’-da-č,stay-FUT-NEG
essandu,eat:they:shall</pre>
${FORMATS.map((f) => {
  const html = f.html(GUINNESS);
  const notes = { pre: "Works anywhere that has a fixed width font, email included.", table: "Works even where you can't use CSS.", list: "Long sentences wrap to the next line, and each word keeps its gloss." };
  return `
<h2>${f.label}</h2>
<p>${notes[f.id]}</p>
<div class="out scroll" id="out-${f.id}">${html}</div>
<label for="html-${f.id}">HTML to copy</label>
<textarea id="html-${f.id}" class="source" readonly>${esc(html)}</textarea>
<div class="controls"><button type="button" id="copy-${f.id}">Copy HTML</button> <span id="status-${f.id}" role="status"></span></div>`;
}).join("\n")}

<h2>What it can't do</h2>
<p>It looks words up in the dictionary that you provide, and that is all. It can't split words into morphemes, and it can't cope with a word that has two meanings. For the abbreviations, see the <a href="https://www.eva.mpg.de/lingua/resources/glossing-rules.php">Leipzig glossing rules</a>.</p>
<p>For toki pona there are glossers that <a href="../gloss/">find the meanings by themselves</a>.</p>`;

const readingPage = (): string => `<h1>Toki pona reading helper</h1>
<p class="lead">Paste a text, and look up any word in it by pointing at it.</p>
${area("source", "Your text", SAMPLE)}
${NEEDS_SCRIPT}
<div class="out reading" id="out">${readingHtml(SAMPLE)}</div>
<div class="entry" id="entry" aria-live="polite">${explainHtml("jan", "jan-pona")}</div>
<p>Is this of any use if you already know the 125 words? Mostly for when you forget that <code>kon</code> also means soul, or that <code>telo</code> also means wash.</p>
<p>On the old site I hoped to link well known phrases too, "if I ever get a phrase dictionary going". I got one going. A phrase like <code>jan pona</code> has a dotted line under it, and you see what the whole phrase means as well as the word. The meanings come from my <a href="../dictionary/">dictionary of words and compounds</a>.</p>`;

const STATUS: Readonly<Record<DomainStatus, string>> = {
  used: "in use", sale: "for sale or parked", empty: "nothing there", guard: "hidden behind a bot check", free: "not registered",
};

function domainNames(): string {
  const n = (test: (d: (typeof DOMAINS)[number]) => boolean): number => DOMAINS.filter(test).length;
  const had = (d: (typeof DOMAINS)[number]): boolean => d[1] !== "";
  const byWord = Map.groupBy(DOMAINS, ([d]) => d.split(".")[0]!);
  const cells = ([, then, now, note]: (typeof DOMAINS)[number]): string =>
    `<td class="${now}"><small>${then || "no address"}</small> ${now === "used" || now === "empty" ? note : STATUS[now]}</td>`;
  return `<h1>Toki pona domain names, then and now</h1>
<p class="lead">Around 2011 I looked up the .com, .org, .net and .info of every toki pona word longer than three letters. On December 30, 2026, I looked again.</p>

<h2>The questions I had then</h2>
<p><b>Are you kidding? Who's going to use words from a conlang to pick a domain name?</b> Well, tokii.com did, a small internet media company. <em>Now: they are gone. The domain was registered again in 2017 and sells bamboo toothbrushes.</em></p>
<p><b>Did toki pona create any value in the domain name market?</b> Going by the market value of the English equivalent of unpa.com, one would think that there would be something interesting there. There wasn't. Similarly, mani.com and esun.com should be as valuable as business.com. <em>Now: unpa.com hides behind a bot check, so I can't tell. mani.com is an old style home page, still at the same address as in 2011. esun.com is an error page. The big winner is suno.com, an AI music generator, but as far as I know toki pona had nothing to do with it.</em></p>
<p><b>What government controls .tp?</b> It used to belong to Portuguese Timor, which is now East Timor. The old .tp was on reserve, should Portugal succeed in reconquering East Timor. <em>Now: Portugal has missed its chance. East Timor uses .tl, and .tp was deleted in 2015.</em></p>
<p><b>nena suli! All the good ones are taken!</b> Worry not! I said I would be shocked if even 0.01% of the 15,000 or so two word domain names were taken, including unpapona.com and nenasuli.com. <em>Now: both are still free.</em></p>

<h2>What happened in between</h2>
<ul>
<li>Of ${DOMAINS.length} domains, ${n((d) => d[2] === "used")} have a website that is clearly somebody's. ${n((d) => d[2] === "sale")} are for sale or parked, ${n((d) => d[2] === "empty")} are registered with nothing there, ${n((d) => d[2] === "guard")} wouldn't let me look, and ${n((d) => d[2] === "free")} aren't registered.</li>
<li>${n(had)} had an address back then. ${n((d) => had(d) && d[2] === "free")} of those have since been dropped and nobody wants them. At least ${n((d) => had(d) && d[4] >= "2013")} more were dropped and then registered again in 2013 or later.</li>
<li>I told you that a domain without an address was still available. Wrong. At least ${n((d) => !had(d) && d[4] !== "" && d[4] < "2010")} of the ${n((d) => !had(d))} had an owner all along, who just hadn't put anything there.</li>
<li>Only seven domains still have the same address as then.</li>
</ul>

<h2>The best coincidences</h2>
<ul>
<li><b>nanpa.com</b> hands out phone numbers. <code>nanpa</code> means number. It is short for the North American Numbering Plan Administrator.</li>
<li><b>mute.com</b> is a record label.</li>
<li><b>toki.com</b> is an AI agent. It probably talks a lot.</li>
<li><b>nasa.com</b>, .org, .net and .info are all parked. None of them go to space.</li>
<li><b>soweli.net</b> doesn't answer, but its name server is called ijo1. Somebody there speaks toki pona.</li>
</ul>

<h2>All of them</h2>
<p>The small print is the address from around 2011. Below it is what I found in 2026. I didn't link them, because by the time you read this they'll belong to somebody else.</p>
<div class="scroll"><table class="domains">
<thead><tr><th></th><th>.com</th><th>.org</th><th>.net</th><th>.info</th></tr></thead>
<tbody>
${[...byWord].sort(([a], [b]) => a.localeCompare(b)).map(([w, ds]) => `<tr><th lang="tok">${w}</th>${["com", "org", "net", "info"].map((tld) => cells(ds.find(([d]) => d === `${w}.${tld}`)!)).join("")}</tr>`).join("\n")}
</tbody>
</table></div>
<p class="note">The old lookup has no date on it. It links to a Twitter address in the style of 2010 to 2012. The new one asks DNS and the domain registries, and looks at each home page once.</p>`;
}

function firstWords(howMany: number): string[] {
  const words: string[] = [];
  for (const w of logotome()) if (words.push(w) === howMany) break;
  return words;
}

/** Everything that could be a word of one or two syllables. */
export function possibleWords(): string {
  const [one, two] = logotomeSize();
  return `${firstWords(one! + two!).join("\n")}\n`;
}

/** The parts of More novelties that come before the Christmas tree. */
export function noveltySections(): string {
  const mapping = randomMapping(seeded(4));
  const sizes = logotomeSize();
  const possible = firstWords(sizes[0]!);
  const clashes = sandhi(PLAIN_WORDS);
  const pairs = clashes.flatMap(([a, bs]) => bs.map((b) => a.slice(-1) + b[0]!));
  const vowels = pairs.filter((p) => /^[aeiou]{2}$/.test(p)).length;
  const minimal = minimalPairs(PLAIN_WORDS);
  const latin = relex(SAMPLE, LATIN);
  return `
<h2 id="cuss-words">Cuss words</h2>
<p>The idea: if you make up random words with something close to a language's natural distribution of sounds, you will get cuss words most often. My non-professional theory is that cuss words are especially representative of the phonotactics of a language. This is handy for toki pona, because with only 125 or so words, the cuss words can be discovered long before anyone feels the urge to coin them.</p>
<div class="controls"><label>Words to make up <select id="rounds"><option value="1000">1,000</option><option value="100000" selected>100,000</option><option value="1000000">1,000,000</option></select></label> <button type="button" id="cuss-again" class="solid">Cuss!</button></div>
<div class="out" id="out-cuss">${cussHtml(100000, seeded(7))}</div>
<p>Real words are in bold. The old page said that <code>nena</code> consistently comes out on top. It doesn't. I had the old code make a million words. <code>nana</code> won, and <code>nena</code> came in 30th. The official cuss word, <code>pakala</code>, has three syllables and never stands a chance. Someday I need to rewrite this with probabilities based on the previous letter, but at the moment, still, I'm too lazy to work out the transition matrix.</p>

<h2 id="mutate">Mutate</h2>
<p>Diachronic conlangs seem to be trendy. This is a primitive sound mutator. Change any sound and see what happens to the language. A box can hold more than one letter, or none.</p>
<div class="sounds">${LETTERS.map((l) => `<label>${l} <input id="sound-${l}" value="${mapping[l]}" maxlength="4" autocomplete="off" spellcheck="false"></label>`).join("\n")}</div>
<div class="controls"><button type="button" id="remap">New random sounds</button></div>
${area("mutate-source", "Your text", SAMPLE)}
<div class="out" id="out-mutate">${linesHtml(mutate(SAMPLE, mapping))}</div>
<h3>The whole mutant vocabulary</h3>
<div class="out" id="mutants">${mutantsHtml(mapping)}</div>

<h2 id="relex">Relex</h2>
<p>A relex keeps the grammar of a language and replaces all of the vocabulary. This is a recreational one, not a Lojban and Loglan style attempt to split the community in two or six. Its legitimate use is to make a conlang with a particular sound without investing any time in vocabulary, syntax or anything else. Pseudo-Latin sounds more prestigious to the American ear than pseudo-Proto-Polynesian. This isn't translation, folks.</p>
${area("relex-source", "Your text", SAMPLE)}
<div class="controls"><label>Vocabulary <select id="vocabulary"><option value="latin">Latin</option><option value="english">English</option><option value="russian">Russian</option><option value="icelandic">Icelandic</option></select></label> <label><input type="checkbox" id="force"> Force it back into toki pona sounds</label></div>
<div class="out" id="out-relex">${linesHtml(latin)}</div>
<p>For some freaky output, force the sounds. That sends every word through the <a href="../your-name/">name machine</a>, so <i>${latin.split(" ").slice(2, 6).join(" ")}</i> becomes <i>${latin.split(" ").slice(2, 6).map((w) => transliterate(w).toLowerCase()).join(" ")}</i>. It can't read Cyrillic, so Russian comes out empty.</p>

<h2 id="logotome">Every possible word</h2>
<p>The logotome is the space of all possible words, given the phonotactics of a language. Toki pona has room for ${count(sizes[0]!)} words of one syllable, ${count(sizes[1]!)} of two and ${count(sizes[2]!)} of three. It uses about 125. Half of the possible words end in <i>n</i>, but only a few of the real ones do.</p>
<p>Here are the words of one syllable, with the real ones in bold. Words of two syllables take a <a href="possible-words.txt">text file</a>.</p>
<ul class="words">${possible.map((w) => `<li>${markReal(w)}</li>`).join("")}</ul>

<h2 id="sandhi">Sandhi</h2>
<p>Certain combinations of sounds can't occur inside a word: two vowels in a row, <code>ji</code>, <code>ti</code>, <code>wo</code>, <code>wu</code>, <code>nm</code> and <code>nn</code>. Sandhi is how such rules play out where two words meet. Out of ${count(PLAIN_WORDS.length ** 2)} pairs of words, ${count(pairs.length)} break a rule: ${count(vowels)} times two vowels, and ${count(pairs.length - vowels)} times <i>n</i> before <i>m</i> or <i>n</i>. No word ends in <i>j</i>, <i>t</i> or <i>w</i>, so the rest never happens.</p>
<p>I suspected that if this were a spoken language, people would invent a glottal stop between the vowels, and turn <i>nm</i> and <i>nn</i> into a single <i>m</i> or <i>n</i>. These days it is spoken, so go and listen.</p>
<div class="scroll"><table>
<tr><th>Any of these</th><th>before any of these</th></tr>
${[[/[aeiou]$/, /^[aeiou]/], [/n$/, /^[mn]/]].map((side) => `<tr>${side.map((re) => `<td lang="tok">${PLAIN_WORDS.filter((w) => re.test(w)).join(" ")}</td>`).join("")}</tr>`).join("\n")}
</table></div>

<h2 id="minimal-pairs">Minimal pairs</h2>
<p>Just about every word is one letter away from another word. On the one hand this enables poetry. On the other hand, to this date I still confuse some of them.</p>
<div class="scroll"><table>
<tr><th>Sounds</th><th>Words</th></tr>
${minimal.map(([letters, ps]) => `<tr><td>${letters}</td><td lang="tok">${ps.map(([a, b]) => `${a} ${b}`).join(", ")}</td></tr>`).join("\n")}
</table></div>`;
}

interface ToolPage extends Page {
  readonly teaser: string;
}
const parent = "novelties/";

export const TOOL_PAGES: readonly ToolPage[] = [
  {
    path: "your-name/", nav: "Your name in toki pona", parent, script: "browser/name",
    motto: ["nimi mi li jan Mato.", "My name is jan Mato."], published: "2026-12-30",
    teaser: "The proper modifier transliterator.",
    title: "Your name in toki pona: name translator",
    description: "Type your name and get it in toki pona, with alternatives for r, th and clusters. Every result follows toki pona's sound rules. With examples and the rules.",
    body: name(),
  },
  {
    path: "ways-to-write/", nav: "Ways to write", parent, script: "browser/write",
    motto: ["sitelen mute li toki e ijo sama.", "Many drawings say the same thing."], published: "2026-12-30",
    teaser: "Kanji, Chinese, dingbats, runes, two letter codes, and spelling words out loud.",
    title: "Write toki pona in kanji, Chinese, runes or symbols",
    description: "Convert toki pona to Japanese kanji, Chinese characters, Unicode dingbats, runes or two letter codes, and back to letters. Plus alphabets for spelling aloud.",
    body: waysToWrite(),
  },
  {
    path: "reading-helper/", nav: "Reading helper", parent, script: "browser/reading",
    motto: ["mi lukin e lipu.", "I'm reading a page."], published: "2026-12-30",
    teaser: "Look up the words of a text without leaving it.",
    title: "Toki pona reading helper: look up words in a text",
    description: "Paste a toki pona text and point at any word to see what it means in English. Well known phrases such as jan pona are recognized and explained as a unit.",
    body: readingPage(),
  },
  {
    path: "gloss/", nav: "Two quirky glossers", parent, script: "browser/gloss",
    motto: ["nimi li anpa e nimi ante.", "Word sits below word."], published: "2026-12-30",
    teaser: "How I did it before I had a parser.",
    title: "Toki pona glosser: word for word English gloss tables",
    description: "Two alternative toki pona glossers that put an English meaning under each word, chosen by its position or by the structure of the sentence.",
    body: glossPage(),
  },
  {
    path: "interlinear-gloss/", nav: "Interlinear gloss formatter", parent, script: "browser/interlinear",
    motto: ["jan li pali e lipu, kepeken ilo.", "Someone makes a page with a tool."], published: "2026-12-30",
    teaser: "Lines up a gloss that you made yourself, for any language.",
    title: "Interlinear gloss formatter: make HTML for any language",
    description: "Free interlinear gloss tool. Enter a sentence, a translation and a mini dictionary, and copy aligned HTML as fixed width text, a table or a wrapping list.",
    body: interlinearPage(),
  },
  {
    path: "lorem-ipsum/", nav: "Lorem ipsum", parent, script: "browser/lorem",
    motto: ["toki ni li jo ala e kon.", "This text has no meaning."], published: "2026-12-30",
    teaser: "Filler text with good grammar and no meaning.",
    title: "Toki pona lorem ipsum generator",
    description: "Generate toki pona filler text for designs and fonts. The sentences are random but grammatical, with proper li, e, pi and la. Copy it as text or as HTML.",
    body: loremPage(),
  },
  {
    path: "domain-names/", nav: "Domain names, then and now", parent,
    motto: ["jan li esun e nimi.", "People trade in names."], published: "2026-12-30",
    teaser: "What happened to kepeken.com and 355 others.",
    title: "Toki pona domain names, then and now",
    description: "356 domain names that are toki pona words, looked up around 2011 and again in 2026: who owns them now, which are for sale and which nobody ever wanted.",
    body: domainNames(),
  },
];
