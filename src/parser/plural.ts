/** English plurals. Last matching rule wins, as in the Humanizer library that the original used. */
const RULES: readonly (readonly [RegExp, string])[] = [
  [/$/i, "s"],
  [/s$/i, "s"],
  [/(ax|test)is$/i, "$1es"],
  [/(octop|vir|alumn|fung)us$/i, "$1i"],
  [/(alias|status)$/i, "$1es"],
  [/(bu)s$/i, "$1ses"],
  [/(buffal|tomat|volcan)o$/i, "$1oes"],
  [/([ti])um$/i, "$1a"],
  [/sis$/i, "ses"],
  [/(?:([^f])fe|([lr])f)$/i, "$1$2ves"],
  [/(hive)$/i, "$1s"],
  [/([^aeiouy]|qu)y$/i, "$1ies"],
  [/(x|ch|ss|sh)$/i, "$1es"],
  [/(matr|vert|ind)ix|ex$/i, "$1ices"],
  [/([m|l])ouse$/i, "$1ice"],
  [/^(ox)$/i, "$1en"],
  [/(quiz)$/i, "$1zes"],
  [/(p)erson$/i, "$1eople"],
  [/(m)an$/i, "$1en"],
  [/(c)hild$/i, "$1hildren"],
  [/(s)ex$/i, "$1exes"],
  [/(m)ove$/i, "$1oves"],
  [/(g)oose$/i, "$1eese"],
  [/(a)lumna$/i, "$1lumnae"],
];
const UNCOUNTABLE = new Set([
  "equipment", "information", "rice", "money", "species", "series", "fish", "sheep", "deer", "aircraft",
]);

export function pluralize(word: string): string {
  if (UNCOUNTABLE.has(word.toLowerCase())) return word;
  const [pattern, replacement] = RULES.findLast(([p]) => p.test(word))!;
  return word.replace(pattern, replacement);
}
