import { capitalize } from "./recode.ts";

export interface Options {
  /** What the r sounds like: English, French or German, trilled or tapped. */
  readonly r: "w" | "k" | "l";
  readonly th: "t" | "s";
  readonly splitVowels: boolean;
  readonly splitConsonants: boolean;
}
export const DEFAULTS: Options = { r: "w", th: "t", splitVowels: false, splitConsonants: false };

/** Stricter than the parser, which tolerates two vowels in a row. */
export const isLegal = (name: string): boolean =>
  /^[j-npstw]?[aeiou]n?([j-npstw][aeiou]n?)*$/i.test(name) && !/ji|wu|wo|ti|nm|nn/i.test(name);

const VOWELS = "aeiou";
const isVowel = (c: string | undefined): boolean => c !== undefined && c !== "" && VOWELS.includes(c);
const isConsonant = (c: string | undefined): boolean => c !== undefined && c !== "" && !VOWELS.includes(c);

/** A list of replacements, in order. The order is most of the algorithm. */
const replaceAll = (s: string, pairs: string): string =>
  pairs.split(" ").reduce((t, p) => {
    const [from, to] = p.split(">") as [string, string];
    return t.replaceAll(from, to);
  }, s);
const singleVowels = (s: string): string => replaceAll(s, "aa>a ee>e ii>i oo>o uu>u");

function dropClusters(s: string): string {
  const survivor = (a: string, b: string): string => (a === "n" ? a + b : "fslzc".includes(a) ? b : a);
  for (let round = 0; round < 3; round++) {
    const end = s.length - 3;
    for (let i = 0; i <= end; i++) {
      const [a, b] = [s[i], s[i + 1]];
      if (isConsonant(a) && isConsonant(b)) s = s.replaceAll(a! + b!, survivor(a!, b!));
    }
  }
  return s;
}

function dropDoubles(s: string): string {
  for (let i = 0; i < s.length - 1; i++) {
    if (s[i] === s[i + 1] && isConsonant(s[i])) s = s.replaceAll(s[i]! + s[i]!, s[i]!);
  }
  return s;
}

/** The algorithm of 2007 and 2010, one name at a time, exactly as it was. It works on spelling, not on sound. */
export function classic(name: string, how: Options = DEFAULTS): string {
  if (name.length === 1 && isVowel(name)) return name;
  let s = replaceAll(name.toLowerCase().replace(/[ -]/g, ""), "oire>wa qu>k new>nu bw>buw rw>ruw oo>u");
  if (s.startsWith("kl")) s = s.replaceAll("kl", "s");
  s = replaceAll(s, "str>s b>p d>t x>k ks>k cs>k zh>j ch>s");
  if (s.endsWith("e")) s = s.slice(0, -1);
  s = replaceAll(s, `v>w f>p ng>n ige>ise g>k r>${how.r}`);
  if (s.endsWith("sh")) s = `${s.slice(0, -2)}si`;
  if (s.endsWith("m")) s = `${s.slice(0, -1)}n`;
  s = replaceAll(s, "amb>anp mb>nb mp>np mn>m nm>n ye>je yi>ji ya>ja yo>jo yu>ju y>i");
  if (s.length > 3) while (isConsonant(s.at(-1)) && !s.endsWith("n")) s = s.slice(0, -1);
  if (s.length >= 1 && s.length <= 3) s += "e";
  s = replaceAll(s, "ti>si wo>o wu>u");
  s = s.endsWith("ja") ? s.replaceAll("ja", "ya") : s.replaceAll("j", "s");
  if (how.splitVowels) {
    for (const [from, to] of [["ya", "ija"], ["ia", "ija"], ["ea", "eja"]] as const) {
      if (s.endsWith(from)) s = s.replaceAll(from, to);
    }
    s = replaceAll(s, "ie>ije eo>ijo ee>eje io>ijo ua>uwa oa>owa iu>iju");
  }
  s = singleVowels(s);
  s = replaceAll(s, "ia>i ou>e ui>i ea>e oo>o");
  s = s.replaceAll("au", s.startsWith("au") ? "o" : "u");
  s = replaceAll(s, `iu>i th>${how.th}`);
  s = singleVowels(dropDoubles(s).replaceAll("ts", "s"));
  s = replaceAll(s, "c>k z>s y>j");
  if (s.startsWith("h")) s = s.replaceAll("h", "");
  s = replaceAll(s, "ji>i wu>u wo>o ti>si");
  const endsInCluster = (): boolean => isConsonant(s.at(-1)) && isConsonant(s.at(-2));
  if (how.splitConsonants) {
    s = s.replace(/[^aeiou](?=[^aeiou])/g, "$&i");
  } else {
    s = dropClusters(s);
    if (endsInCluster()) s = s.endsWith("n") ? s.slice(0, -1) : `${s.slice(0, -1)}i${s.at(-1)}`;
  }
  return capitalize(s);
}

/** Whatever is still illegal after all that gets hammered until it fits. */
function hammer(s: string, how: Options): string {
  s = s.toLowerCase().replace(/([aeiou])h(?=[aeou])/g, "$1j").replace(/([aeiou])h(?=i)/g, "$1w").replace(/[^aeiouj-npstw]/g, "");
  if (!/[aeiou]/.test(s)) s = `${s.charAt(0)}e${s.slice(1)}`;
  for (let i = 0; i < 20 && !isLegal(s); i++) {
    s = s
      .replace(/([aeiou])w(?=[ou])/g, "$1j")
      .replace(/([aeiou])ji/g, "$1wi")
      .replace(/ji/g, "i").replace(/w(?=[ou])/g, "").replace(/ti/g, "si")
      .replace(/n(?=[mn])/g, "")
      .replace(/([aeiou])([aeiou])/g, (_, a: string, b: string) => (!how.splitVowels || a === b ? a : `${a}${b === "i" ? "w" : "j"}${b}`))
      .replace(/([^aeioun])(?=[^aeiou])/g, how.splitConsonants ? "$1i" : "")
      .replace(/([aeiou]n)(?=n)/g, "$1i")
      .replace(/^n(?=[^aeiou])/, how.splitConsonants ? "ni" : "")
      .replace(/[^aeioun]$/, how.splitConsonants ? "$&i" : "")
      .replace(/([^aeiou])n$/, "$1");
  }
  return isLegal(s) ? s : "";
}

/** The marks that the old site couldn't cope with. */
const plain = (s: string): string =>
  s.toLowerCase().replaceAll("ß", "ss").replaceAll("ø", "o").replaceAll("æ", "e").replaceAll("ł", "l").replaceAll("þ", "th").replaceAll("ð", "d")
    .normalize("NFD").replace(/[^a-z]/g, "");

/** One name. Always legal toki pona, or empty if there was nothing to work with. */
export function oneName(name: string, how: Options = DEFAULTS): string {
  const spelling = plain(name);
  if (spelling === "") return "";
  // Letters with an h that make one sound. A last sh already has a rule.
  let s = classic(spelling.replace(/sh(?=.)/g, "s").replaceAll("ph", "p").replaceAll("chr", "kr"), how);
  if (!isLegal(s)) s = hammer(s, how);
  return capitalize(s);
}

export const transliterate = (names: string, how: Options = DEFAULTS): string =>
  names.trim().split(/\s+/).map((n) => oneName(n, how)).filter((n) => n !== "").join(" ");

/** Every version of a name that is worth showing, best guess first, without repeats. */
export function variants(names: string): { readonly label: string; readonly name: string }[] {
  const rs = [["w", ""], ...(/r/i.test(names) ? [["k", "French or German r"], ["l", "trilled or tapped r"]] : [])] as [Options["r"], string][];
  const ths = [["t", ""], ...(/th/i.test(names) ? [["s", "th as s"]] : [])] as [Options["th"], string][];
  const seen = new Map<string, string>();
  for (const [splitVowels, splitConsonants, clusters] of [[false, false, ""], [true, false, "split vowels"], [false, true, "split consonants"]] as const) {
    for (const [th, thLabel] of ths) {
      for (const [r, rLabel] of rs) {
        const name = transliterate(names, { r, th, splitVowels, splitConsonants });
        const label = [rLabel, thLabel, clusters].filter((l) => l !== "").join(", ") || "default";
        if (name !== "" && !seen.has(name)) seen.set(name, label);
      }
    }
  }
  return [...seen].map(([name, label]) => ({ label, name }));
}
