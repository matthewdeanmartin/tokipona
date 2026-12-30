/** What went wrong, named after the exception types in the 2014 C# parser. */
export type TpErrorKind =
  | "TpSyntax"
  | "DoubleParticle"
  | "TpParse"
  | "Normalization"
  | "Argument"
  | "ArgumentNull"
  | "InvalidLetterSet"
  | "InvalidOperation"
  | "ArgumentOutOfRange"
  | "IndexOutOfRange"
  | "KeyNotFound"
  | "NullReference";

export class TpError extends Error {
  readonly kind: TpErrorKind;
  constructor(kind: TpErrorKind, message: string) {
    super(message);
    this.name = "TpError";
    this.kind = kind;
  }
  /** TpSyntaxException and its subclass; the only thing tag lookahead is allowed to swallow. */
  get isSyntax(): boolean {
    return this.kind === "TpSyntax" || this.kind === "DoubleParticle";
  }
}

export const fail = (kind: TpErrorKind, message: string): never => {
  throw new TpError(kind, message);
};
