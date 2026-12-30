/** What the pages have in common. */

/**
 * Where search engines should send people. The github.io address is the one that
 * can't expire, so it would stay canonical even if there were a copy elsewhere.
 */
export const CANONICAL = "https://matthewdeanmartin.github.io/tokipona/";
export const REPO = "https://github.com/matthewdeanmartin/tokipona";
export const ORIGINAL = "https://github.com/matthewdeanmartin/tokipona.parser";
export const AUTHOR = { name: "Matthew Dean Martin", url: "https://github.com/matthewdeanmartin" };

export interface Page {
  /** Directory, with a trailing slash. Empty for the home page. */
  readonly path: string;
  readonly nav: string;
  readonly title: string;
  readonly description: string;
  /** Begins with the h1 and the lead, which the layout moves into the page header. */
  readonly body: string;
  /** A sentence for the page header, which the parser takes apart, and what it means. */
  readonly motto: readonly [tok: string, en: string];
  /** The module in js/site/ that brings the page to life. */
  readonly script?: string;
  /** The page that lists this one. */
  readonly parent?: string;
  /** The day it first went online here. */
  readonly published: string;
  /** The microformat of the page. An ordinary page is an h-entry. */
  readonly kind?: "h-app" | "h-feed";
  /** Leave out the list of sections next to the text. */
  readonly wide?: boolean;
}

/** Which build made these files. A build on somebody's own machine has no commit or run to link to. */
export interface Build {
  readonly date: string;
  readonly commit?: string;
  readonly run?: string;
}
