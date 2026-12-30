/** Serve dist/ under /tokipona/, as GitHub Pages does. For local use only. */
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist", import.meta.url));
const PORT = Number(process.env.PORT ?? 4680);
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml",
  ".png": "image/png", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8",
  ".atom": "application/atom+xml", ".woff2": "font/woff2",
};
createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? "/", "http://localhost");
  const relative = decodeURIComponent(pathname).replace(/^\/tokipona\//, "/");
  const file = normalize(join(dist, relative.endsWith("/") ? `${relative}index.html` : relative));
  try {
    if (!file.startsWith(dist + sep)) throw new Error("Outside dist");
    const body = await readFile(file);
    response.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(body);
  } catch {
    response.writeHead(404, { "content-type": "text/html; charset=utf-8" }).end(await readFile(join(dist, "404.html")));
  }
}).listen(PORT, "127.0.0.1", () => console.log(`http://localhost:${PORT}/tokipona/`));
