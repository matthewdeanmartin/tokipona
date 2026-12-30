/** Build the whole site into dist/: plain files, no server, nothing to keep running. */
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { site } from "../src/site/pages.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const dist = join(root, "dist");
rmSync(dist, { recursive: true, force: true });

for (const [path, content] of site()) {
  mkdirSync(dirname(join(dist, path)), { recursive: true });
  writeFileSync(join(dist, path), content);
}
cpSync(join(root, "src/site/static"), dist, { recursive: true });
// GitHub Pages would otherwise run everything through Jekyll.
writeFileSync(join(dist, ".nojekyll"), "");

const tsc = join(root, "node_modules/typescript/bin/tsc");
execFileSync(process.execPath, [tsc, "-p", join(root, "tsconfig.site.json")], { stdio: "inherit", cwd: root });
console.log(`Built ${dist}`);
