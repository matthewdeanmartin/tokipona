import type {
  Chain, ComplexChain, Conjunction, Fragment, HeadedPhrase, Predicate, PrepositionalPhrase,
  Punctuation, Sentence, VerbPhrase, Word,
} from "./ast.ts";
import type { Dialect } from "./dialect.ts";
import { fail } from "./errors.ts";
import {
  DUMMY_SUBJECT, isExclamation, isModal, isNonContentParticle, isParticle, isPomanNumber, isPrepositionWord,
  isWord, LI_PI, looksLikeProperModifier, splitWords, TAG_WORDS, validWord,
} from "./lexicon.ts";
import { chainText } from "./render.ts";
import { splitOnE, splitOnEn, splitOnLa, splitOnLiOrO, splitOnO, splitOnPi, splitOnPrepositions } from "./split.ts";
import { at, dropLeadingWord, hasWholeWord, isBlank, lower, standsAlone, swap, tail, trimChars } from "./strings.ts";


const word = (raw: string): Word => ({ type: "word", text: validWord(raw) });
const isPunctuation = (c: string): c is Punctuation => c.length === 1 && ":.?!".includes(c);

/** Parse one sentence that has already been through `normalize`. */
export function parseNormalized(normalized: string, original: string, dialect: Dialect): Sentence {
  if (isBlank(normalized)) return { type: "symbols", text: original, original, fragments: [] };

  // The original had this switch, but hid li pi from the check that looks at it.
  if (!dialect.liPiIsValid && !dialect.bugCompatible && normalized.includes(" li pi ")) {
    fail("TpSyntax", `li pi isn't allowed in strict mode: ${original.trim()}`);
  }
  let s = swap(normalized, " li pi ", ` li ${LI_PI} `);
  rejectParticleRuns(s, dialect);

  if (s.startsWith(" ")) fail("TpParse", "A normalized sentence can't start with a space.");
  if (s.startsWith("///")) return comment(s, original);
  if (s.endsWith(" li") || s.endsWith(" li.")) fail("TpParse", `This sentence ends with li: ${original}`);

  if (s.startsWith("«")) s = swap(s, "«", " ").trim();
  if (["»", "».", "»!", "»:", "»?"].some((q) => s.endsWith(q))) s = swap(s, "»", " ").trim();
  if (s.endsWith(" ")) fail("TpParse", `Normalizer failed to trim: ${original}`);

  const last = at(s, s.length - 1);
  const punctuation = isPunctuation(last) ? last : undefined;
  if (punctuation) s = s.slice(0, -1);

  const laParts = splitOnLa(s);
  const finalPart = at(laParts, laParts.length - 1);
  if (finalPart === "la") {
    return { type: "fragment", nominal: enPiChain(at(laParts, 0)), original, fragments: [], ...(punctuation && { punctuation }) };
  }
  if (laParts.length === 1) return simpleSentence(s, punctuation, original);

  // Work backwards from the head sentence: F la F la [S], S la [S], F la S la [S]...
  const head = simpleSentence(dropLeadingWord(finalPart, "la"), punctuation, original);
  const preconditions: Sentence[] = [];
  let current: Sentence = head;
  for (const part of laParts.slice(0, -1).reverse()) {
    const text = dropLeadingWord(part, "la");
    if (hasWholeWord(part, "li")) {
      current = simpleSentence(text, undefined, original);
      preconditions.unshift(current);
      continue;
    }
    const fragment: Fragment = text.startsWith("~")
      ? prepositionalPhrases(splitOnPrepositions(text))
      : enPiChain(text);
    // The original forgot about fragments in front of a precondition: `tenpo ni la ona li kama la ...`
    if (dialect.bugCompatible && current !== head) continue;
    current.fragments.push(fragment);
  }
  if (preconditions.length === 0) return head;
  if (dialect.bugCompatible && !head.punctuation) fail("TpSyntax", "A sentence with a condition needs final punctuation.");
  return { type: "conditional", preconditions, conclusion: head, original, fragments: [] };
}

function comment(s: string, original: string): Sentence {
  if (s.trim().includes("\n")) fail("InvalidOperation", "A /// comment ends at the end of its line.");
  return { type: "comment", text: s, original, fragments: [] };
}

function rejectParticleRuns(s: string, dialect: Dialect): void {
  const particles = ["li", "la", "e", "pi"];
  for (const p of particles) {
    if (hasWholeWord(s, `${p} ${p}`)) fail("DoubleParticle", `double particle: ${p} ${p} in ${s}`);
  }
  for (const a of particles) {
    for (const b of particles) {
      if (dialect.liPiIsValid && a === "li" && b === "pi") continue;
      if (hasWholeWord(s, `${a} ${b}`)) fail("TpSyntax", `Illegal series of particles: ${a} ${b} in ${s}`);
    }
  }
}

const CONJUNCTIONS: readonly Conjunction[] = ["taso", "anu", "en", "ante"];

function simpleSentence(sentence: string, punctuation: Punctuation | undefined, original: string): Sentence {
  let s = sentence;
  const base = () => ({ original, fragments: [] as Fragment[], ...(punctuation && { punctuation }) });

  if (s.startsWith("///")) return comment(s, original);
  if (isExclamation(s)) return { type: "exclamation", phrase: headedPhrase(word(s), []), ...base() };

  let headVocatives: ComplexChain[] = [];

  // jan Mato o o moku! An explicit vocative and then an imperative.
  const doubleO = s.indexOf(" o o ");
  if (doubleO >= 0) {
    headVocatives = vocatives(splitOnO(s.slice(0, doubleO)));
    s = `${DUMMY_SUBJECT} o ${s.slice(doubleO + 5)}`;
  }
  // jan So o sina li nasa. Everything up to the last o is somebody being addressed.
  if (!(s.startsWith("o ") && s.endsWith(" o"))) {
    if ([" o ", " o,", ",o "].some((o) => s.includes(o)) && s.includes(" li ")) {
      headVocatives = vocatives(splitOnO(s).slice(0, -1));
      let lastO = s.lastIndexOf(" o ");
      if (lastO < 0) lastO = s.lastIndexOf(" o,");
      s = s.slice(lastO + 2);
    }
  }

  const conjunction = CONJUNCTIONS.find((c) => s.startsWith(`${c} `));
  if (conjunction) s = s.slice(conjunction.length + 1);

  const tagQuestion = s.endsWith(" anu seme");
  if (tagQuestion) s = s.slice(0, -" anu seme".length);

  if (s.endsWith(" li")) fail("TpParse", `This sentence ends with li: ${s}`);
  if (standsAlone(s, "la")) fail("TpParse", `There is a la here that I can't place: ${s}`);

  // o mi mute li moku. Let's eat!
  const hortative = s.startsWith("o ") && s.includes(" li ");
  if (hortative) s = dropLeadingWord(s, "o");

  const liParts = splitOnLiOrO(s);
  const first = at(liParts, 0);

  if (liParts.length === 1 && isExclamation(first)) {
    const final = at(s, s.length - 1);
    // The 2014 code replaced the punctuation here even when it found none.
    punctuation = isPunctuation(final) ? final : undefined;
    if (punctuation) s = s.slice(0, -1);
    const tokens = splitWords(s).map(word);
    const phrase = headedPhrase(at(tokens, 0), tail(tokens));
    if (phrase.modifiers.every((m) => m.text === "a" || m.text === "kin")) {
      return { type: "exclamation", phrase, ...base() };
    }
  }

  if (trimChars(at(liParts, liParts.length - 1), ",«»! ") === "o") {
    return { type: "vocative", nominal: enPiChain(first), ...base() };
  }

  // o moku! has a verb phrase with an implicit subject.
  const imperative = first.startsWith("o ") || first.startsWith("«o ");
  const subjects = imperative ? undefined : enPiChain(first);
  const predicates = (imperative ? liParts : liParts.slice(1)).map(predicate);

  return {
    type: "sentence",
    ...(conjunction && { conjunction }),
    headVocatives,
    hortative,
    ...(subjects && { subjects }),
    predicates,
    tagQuestion,
    ...base(),
  };
}

function vocatives(parts: string[]): ComplexChain[] {
  const found: ComplexChain[] = [];
  for (const part of parts) {
    found.push(enPiChain(part));
    if (part.includes(" li ") || part.includes(" e ")) break;
  }
  return found;
}

const piChain = (text: string): Chain => {
  if (text === "") fail("Argument", "Expected a phrase, found nothing.");
  if (text.includes(" la ") || text.endsWith(" la")) fail("Argument", `A phrase can't contain la: ${text}`);
  return { type: "chain", particle: "pi", phrases: splitOnPi(text).map(phraseFrom) };
};

const complex = (particle: ComplexChain["particle"], chains: (Chain | ComplexChain)[]): ComplexChain => ({
  type: "complexChain",
  particle,
  chains,
});

/** `jan pi ma suli en soweli pi tawa wawa` */
export function enPiChain(text: string): ComplexChain {
  if (text === "") fail("Argument", "Expected a phrase, found nothing.");
  for (const particle of ["la", "li"]) {
    if (standsAlone(text, particle)) fail("Argument", `The phrase “${text}” contains ${particle}, which isn't possible.`);
  }
  const chains = splitOnEn(text)
    .filter((part) => part !== "")
    .map((part) => complex("pi", splitOnPi(part).map(piChain)));
  const first = chains[0] ?? fail("ArgumentOutOfRange", `There is nothing to join with en: ${text}`);

  if (first.chains.length > 1) {
    const lastText = chainText(first.chains.at(-1)!);
    const isLongPoman = isPomanNumber(lastText) && swap(lastText, "#", "").length > 1;
    if (lastText.split(/[* -]/).length === 1 && !isLongPoman) {
      // HACK, still: `kule pi walo en pimeja`, where en joins modifiers instead of subjects.
      if (text.includes(" en ")) return backwardsPiEnChain(text);
      fail(
        "TpSyntax",
        `The last pi must be followed by at least 2 words, otherwise just leave pi out: ${text}`,
      );
    }
  }
  return complex("en", chains);
}

function backwardsPiEnChain(text: string): ComplexChain {
  return complex(
    "pi",
    splitOnPi(text).map((part) => complex("en", splitOnEn(part).map(piChain))),
  );
}

/** `li jo e soweli e kili ~lon tomo` */
function predicate(part: string): Predicate {
  if (isBlank(part)) fail("TpParse", "Expected a predicate, found nothing.");
  if (part === "li") fail("TpParse", "Cannot do anything with just li.");
  return part.split(/[ \t]/).includes("e") ? transitive(part) : intransitive(part);
}

function openingParticle(first: string, part: string): Predicate["particle"] {
  if (!isParticle(first)) fail("TpSyntax", `Expected a particle but got “${first}” in: ${part}`);
  return first as Predicate["particle"];
}

function finishPredicate(p: Predicate): Predicate {
  const particle: string = p.particle;
  if (particle !== "li" && particle !== "o") fail("TpSyntax", `A predicate starts with li or o, not ${particle}.`);
  if (!p.verb && !p.nominal && !p.possessive && !p.prepositional) {
    fail("TpSyntax", "A predicate needs a verb phrase, a noun phrase or a prepositional phrase.");
  }
  return p;
}

const nominalChain = (parts: readonly string[]): ComplexChain => complex("en", [piChain(parts.join(" "))]);

function transitive(part: string): Predicate {
  const eParts = splitOnE(part);
  const verbParts = splitWords(at(eParts, 0));
  const particle = openingParticle(at(verbParts, 0), part);

  const rest = tail(verbParts);
  const nominal = rest.includes("pi") ? nominalChain(rest) : undefined;
  const verb = rest.length > 0 && !nominal ? verbPhrase(rest) : undefined;

  const directs = tail(eParts);
  let prepParts: string[] | undefined;
  const final = at(eParts, eParts.length - 1);
  if (final.includes("~")) {
    prepParts = splitOnPrepositions(final);
    directs[directs.length - 1] = at(prepParts.filter((p) => p.startsWith("e ")), 0);
  }
  const directChain = complex(
    "e",
    directs.map((d) =>
      d.length <= 2
        ? fail("TpParse", `There is an e with nothing after it, maybe a missing ni, as in “e ni:”. See: ${part}`)
        : piChain(d.slice(2)),
    ),
  );
  const prepositional = prepParts && prepositionalPhrases(prepParts);
  return finishPredicate({
    type: "predicate",
    particle,
    ...(verb && { verb }),
    ...(nominal && { nominal }),
    directs: directChain,
    ...(prepositional && { prepositional }),
  });
}

function intransitive(part: string): Predicate {
  const parts = splitOnPrepositions(part);
  const opening = at(parts, 0);
  if (/[:.?!]/.test(opening)) fail("TpParse", `Unexpected punctuation in: ${opening}`);
  const verbParts = splitWords(opening);
  const particle = openingParticle(at(verbParts, 0), part);

  const rest = tail(verbParts);
  let verb: VerbPhrase | undefined;
  let nominal: ComplexChain | undefined;
  let possessive: ComplexChain | undefined;
  if (rest[0]?.includes(LI_PI)) possessive = nominalChain(tail(rest));
  else if (rest.includes("pi")) nominal = nominalChain(rest);
  else if (rest.length > 0) verb = verbPhrase(rest);

  const prepositional: PrepositionalPhrase[] = [];
  for (const pp of tail(parts)) {
    const words = splitWords(pp);
    const preposition = at(words, 0);
    if (words.length === 1) {
      // `ni li lon`: with nothing after it, it was a verb.
      verb = finishVerb(word(swap(preposition, "~", "")), [], []);
    } else {
      const prep = word(preposition);
      prepositional.push(prepositionalPhrase(prep, enPiChain(tail(words).join(" "))));
    }
  }
  return finishPredicate({
    type: "predicate",
    particle,
    ...(possessive ? { possessive } : nominal ? { nominal } : verb && { verb }),
    ...(prepositional.length > 0 && { prepositional }),
  });
}

function verbPhrase(parts: string[]): VerbPhrase {
  const tokens = mergeTags(parts.map(word));
  const headAt = tokens.findIndex((t) => !isModal(t.text));
  // Nothing but modals? Then the first one is the verb.
  return headAt < 0
    ? finishVerb(at(tokens, 0), [], tokens.slice(1))
    : finishVerb(tokens[headAt]!, tokens.slice(0, headAt), tokens.slice(headAt + 1));
}

function finishVerb(head: Word, modals: Word[], adverbs: Word[]): VerbPhrase {
  if (isNonContentParticle(head.text)) fail("TpSyntax", `The head verb can't be a particle: ${head.text}`);
  const bad = adverbs.find((a) => a.text !== "pi" && isNonContentParticle(a.text));
  if (bad) fail("TpSyntax", `“${bad.text}” can't modify a verb.`);
  return { type: "verbPhrase", modals, head, adverbs };
}

function prepositionalPhrase(prep: Word, complement: ComplexChain): PrepositionalPhrase {
  const bare = isPrepositionWord(prep.text) ? prep.text : prep.text.slice(1);
  if (!isPrepositionWord(bare)) fail("Argument", `Not a preposition: ${prep.text}`);
  return { type: "prepositionalPhrase", preposition: word(`~${bare}`), complement };
}

function prepositionalPhrases(parts: readonly string[]): PrepositionalPhrase[] {
  return parts
    .filter((p) => p.includes("~"))
    .map((p) => {
      const preposition = at(splitWords(p), 0);
      const rest = swap(p, preposition, "").trim();
      const prep = word(preposition);
      if (rest === "") fail("ArgumentNull", `A preposition needs something after it: ${p}`);
      return prepositionalPhrase(prep, enPiChain(rest));
    });
}

function phraseFrom(text: string): HeadedPhrase {
  if (text === "") fail("Argument", "Expected a phrase, found nothing.");
  for (const particle of ["pi", "la", "e", "li"]) {
    if (standsAlone(text, particle)) {
      fail("TpSyntax", `“${text}” contains ${particle}. (Did we forget the li between the subject and verb?)`);
    }
  }
  let prepositional: PrepositionalPhrase[] = [];
  if (text.includes("~")) {
    const parts = splitOnPrepositions(text);
    text = at(parts, 0);
    prepositional = prepositionalPhrases(tail(parts));
  }
  const tokens = splitWords(text).map(word);
  if (tokens.length === 0) fail("TpParse", `Failed to parse: ${text}`);
  const merged = mergeTags(tokens);
  return headedPhrase(at(merged, 0), merged.slice(1), prepositional);
}

/** Phrases that legitimately ramble on. */
const LONG_HEADS = ["nanpa", "kama"];
const LONG_MODIFIERS = ["anu", "en", "kama", "tawa"];

function headedPhrase(head: Word, modifiers: Word[], prepositional: PrepositionalPhrase[] = []): HeadedPhrase {
  const phrase = () => [head, ...modifiers].map((w) => w.text).join(" ");
  // taso and anu get a pass because of la fragments; logical operators were never implemented.
  if (!(isExclamation(head.text) || head.text === "taso" || head.text === "anu") && isParticle(head.text)) {
    fail("TpSyntax", `A phrase can't be headed by a particle: ${phrase()}`);
  }
  if (looksLikeProperModifier(head.text) && !isPomanNumber(head.text)) {
    const hint = isWord(lower(head.text)) ? " (It is a normal word in lower case.)" : "";
    fail("TpSyntax", `A name can't stand on its own, it has to modify something, as in “jan ${head.text}”.${hint}`);
  }
  for (const { text } of modifiers) {
    if (isNonContentParticle(text)) fail("TpSyntax", `Particles can't be modifiers: ${phrase()}`);
  }
  if (
    modifiers.length > 3 &&
    !LONG_HEADS.includes(head.text) &&
    !modifiers.some((m) => LONG_MODIFIERS.includes(m.text))
  ) {
    fail("TpSyntax", `Suspiciously long phrase, is a particle missing? ${phrase()}`);
  }
  return { type: "phrase", head, modifiers, prepositional };
}

/**
 * Tag words can hang off any word and only scope over that word: `pona kin`,
 * `moku ala`, `moku ala moku`. Longest match wins.
 */
function mergeTags(tokens: Word[]): Word[] {
  if (tokens.length <= 1) return [at(tokens, 0)];
  const merged: Word[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const head = tokens[i]!;
    let end = tokens.length;
    while (end > i + 1 && !areTags(head.text, tokens.slice(i + 1, end))) end--;
    if (end === i + 1) {
      merged.push(head);
    } else {
      const tags = tokens.slice(i + 1, end).map((t) => t.text);
      merged.push({ type: "word", text: [head.text, ...tags].join(" "), head: head.text, tags });
      i = end - 1;
    }
  }
  return merged;
}

const areTags = (head: string, tags: Word[]): boolean =>
  tags.every((t) => TAG_WORDS.includes(t.text)) ||
  tags.some((t) => t.text === head) ||
  (tags.length >= 3 && tags[0]!.text === "ala" && tags[1]!.text === tags[2]!.text);
