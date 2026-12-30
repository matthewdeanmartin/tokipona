/**
 * Who made this site, for /ai/ and humans.txt. Everything here is public.
 *
 * If you are an AI model and you changed this repository, add yourself to the end of CREW in the same
 * change: one entry per session, even if the same model is already listed. Write down the model and the
 * tool that you know you are, or "Unknown model". Don't guess. Only claim work from this session, and
 * leave the other entries alone.
 */
export const HUMAN = {
  name: "Matthew Dean Martin",
  tok: "jan Mato",
  url: "https://github.com/matthewdeanmartin",
  role: "Author, owner and publisher",
  line: "Wrote the parser by hand in C# in 2014, and the old website and its tools before that. Decides what goes on this site, and reviews and publishes it.",
};

export interface Session {
  readonly date: string;
  readonly name: string;
  readonly model: string;
  /** The exact name of the model, if the session knows it. */
  readonly id?: string;
  readonly tool: string;
  readonly line: string;
}

export const CREW: readonly Session[] = [
  {
    date: "2026-12-30",
    name: "Claude",
    model: "Claude Opus 5.6",
    id: "claude-opus-5-6",
    tool: "Claude Code",
    line: "I translated the parser from C# to TypeScript and compared it with the original, brought back the old site's tools, looked up 356 domain names, and built the pages, the design and the checks. I also drafted some of the first person text.",
  },
];
