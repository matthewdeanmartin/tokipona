/** Just enough Markdown to turn CHANGELOG.md into a page and a feed. */
import { escapeHtml as esc } from "../parser/index.ts";

export interface Release {
  readonly version: string;
  readonly date: string;
  readonly html: string;
}

const inline = (text: string): string =>
  text
    .split(/(`[^`]+`|\[[^\]]+\]\(https?:[^)\s]+\))/)
    .map((part) => {
      if (part.startsWith("`") && part.endsWith("`")) return `<code>${esc(part.slice(1, -1))}</code>`;
      const link = /^\[([^\]]+)\]\((https?:[^)\s]+)\)$/.exec(part);
      return link ? `<a href="${esc(link[2]!)}">${esc(link[1]!)}</a>` : esc(part);
    })
    .join("");

const blocks = (markdown: string): string =>
  markdown
    .trim()
    .split(/^### /m)
    .slice(1)
    .map((section) => {
      const [kind, ...items] = section.trim().split("\n");
      return `<h3>${kind}</h3>\n<ul>\n${items.map((item) => `<li>${inline(item.replace(/^- /, ""))}</li>`).join("\n")}\n</ul>`;
    })
    .join("\n");

/** Releases, newest first. What is still unreleased isn't one. */
export function releases(markdown: string): Release[] {
  return markdown
    .replaceAll("\r\n", "\n")
    .split(/^## /m)
    .slice(1)
    .flatMap((section) => {
      const head = /^\[(\d[^\]]*)\] - (\d{4}-\d\d-\d\d)\n/.exec(section);
      return head ? [{ version: head[1]!, date: head[2]!, html: blocks(section.slice(head[0].length)) }] : [];
    });
}
