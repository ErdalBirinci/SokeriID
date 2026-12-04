/**
 * GitHub Pages serves /repo/studio from studio.html in the deployed output, and
 * answers every path it cannot resolve with 404.html. Both files hold the same
 * app shell — the difference is the status code, and a 404 on a page that is
 * really there is a lie a link checker and a crawler both repeat.
 *
 * Writing one copy per route is the whole fix: no server, no redirect page, no
 * hash routing. A route added later needs its name added here.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const outDir = process.argv[2] ?? "dist-pages";
const shell = readFileSync(resolve(outDir, "index.html"), "utf8");

for (const file of ["studio.html", "legal.html", "404.html"]) {
  writeFileSync(resolve(outDir, file), shell);
  console.log(`${outDir}/${file}`);
}
