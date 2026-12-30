export type NumberType = "Body" | "Half Stupid" | "Stupid" | "Poman";

/**
 * "Every decision that has never been completely made."
 * Only the switches that the 2014 parser actually consulted made it across.
 */
export interface Dialect {
  readonly name: string;
  /** Guess at compounds, prepositions and foreign text. Off means the writer marks them. */
  readonly inferMarkers: boolean;
  /** Guess at numbers. Off means the writer uses #. */
  readonly inferNumbers: boolean;
  readonly numberType: NumberType;
  /** `jan li pi ma Tosi`: something many people consider an error, and this parser does not. */
  readonly liPiIsValid: boolean;
  /**
   * Reproduce the known defects of the 2014 release exactly. Used by the parity
   * tests, which compare this port with the original. See docs/quirks.md.
   */
  readonly bugCompatible: boolean;
}

/** For reading toki pona, which potentially is a mess. */
export const looseyGoosey: Dialect = {
  name: "Loosey Goosey",
  inferMarkers: true,
  inferNumbers: true,
  numberType: "Body",
  liPiIsValid: true,
  bugCompatible: false,
};

/** For somebody trying to write good, explicitly marked toki pona. */
export const strict: Dialect = {
  name: "Strict",
  inferMarkers: false,
  inferNumbers: false,
  numberType: "Body",
  liPiIsValid: false,
  bugCompatible: false,
};
