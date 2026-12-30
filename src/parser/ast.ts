/** Plain data, safe to JSON.stringify. Every node says what it is with `type`. */

export interface Word {
  readonly type: "word";
  readonly text: string;
  /** Present on tagged words: `pona kin`, `moku ala`, `moku ala moku`. */
  readonly head?: string;
  readonly tags?: readonly string[];
}

export interface HeadedPhrase {
  readonly type: "phrase";
  readonly head: Word;
  readonly modifiers: readonly Word[];
  readonly prepositional: readonly PrepositionalPhrase[];
}

/** Headed phrases joined by one particle. In practice, pi. */
export interface Chain {
  readonly type: "chain";
  readonly particle: "pi";
  readonly phrases: readonly HeadedPhrase[];
}

/** Chains joined by one particle: `(jan pi ma suli) en (soweli lili)`. */
export interface ComplexChain {
  readonly type: "complexChain";
  readonly particle: "pi" | "en" | "e";
  readonly chains: readonly (Chain | ComplexChain)[];
}

export interface PrepositionalPhrase {
  readonly type: "prepositionalPhrase";
  /** Always carries its marker, e.g. ~tawa. */
  readonly preposition: Word;
  readonly complement: ComplexChain;
}

export interface VerbPhrase {
  readonly type: "verbPhrase";
  readonly modals: readonly Word[];
  readonly head: Word;
  readonly adverbs: readonly Word[];
}

export interface Predicate {
  readonly type: "predicate";
  readonly particle: "li" | "o";
  /** At most one of verb, nominal and possessive is present. */
  readonly verb?: VerbPhrase;
  /** `ona li jan pi pona mute` */
  readonly nominal?: ComplexChain;
  /** `ni li pi mi mute` */
  readonly possessive?: ComplexChain;
  readonly directs?: ComplexChain;
  readonly prepositional?: readonly PrepositionalPhrase[];
}

/** What comes before la, when it isn't a whole sentence. */
export type Fragment = ComplexChain | readonly PrepositionalPhrase[];

export type Punctuation = ":" | "." | "?" | "!";
export type Conjunction = "taso" | "anu" | "en" | "ante";

interface Base {
  /** What the writer wrote. */
  readonly original: string;
  readonly punctuation?: Punctuation;
  /**
   * The `x la` parts in front of this. Nearest the sentence first, i.e. in
   * reverse of reading order.
   */
  readonly fragments: Fragment[];
}

export interface SimpleSentence extends Base {
  readonly type: "sentence";
  readonly conjunction?: Conjunction;
  readonly headVocatives: readonly ComplexChain[];
  readonly hortative: boolean;
  readonly subjects?: ComplexChain;
  readonly predicates: readonly Predicate[];
  /** Ends with `anu seme`. */
  readonly tagQuestion: boolean;
}

/** `S la S la S`. */
export interface ConditionalSentence extends Base {
  readonly type: "conditional";
  readonly preconditions: readonly Sentence[];
  readonly conclusion: Sentence;
}

/** Degenerate sentences: real utterances with hardly any structure. */
export interface VocativeSentence extends Base { readonly type: "vocative"; readonly nominal: ComplexChain }
export interface FragmentSentence extends Base { readonly type: "fragment"; readonly nominal: ComplexChain }
export interface ExclamationSentence extends Base { readonly type: "exclamation"; readonly phrase: HeadedPhrase }
export interface Comment extends Base { readonly type: "comment"; readonly text: string }
/** Crap that appears between legitimate sentences. */
export interface Symbols extends Base { readonly type: "symbols"; readonly text: string }

export type Sentence =
  | SimpleSentence
  | ConditionalSentence
  | VocativeSentence
  | FragmentSentence
  | ExclamationSentence
  | Comment
  | Symbols;
